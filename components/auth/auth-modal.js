// <auth-modal>: modal con pestañas Log in / Sign up.
// Se abre con: document.dispatchEvent(new CustomEvent("auth:open", { detail: { mode: "login" | "register", message } }))
// Después de entrar, si hay tareas de invitado, ofrece importarlas a la cuenta.
// Al cerrarse sin sesión emite "auth:closed".

import { authService } from "../../js/services/auth.service.js";
import { tasksService } from "../../js/services/tasks.service.js";
import { localTasksService } from "../../js/services/local-tasks.service.js";
import { session } from "../../js/services/session.service.js";
import { taskManager } from "../task-manager.js";
import { showToast } from "../toast.js";

const FEEDBACK = {
  name: "Name is required (max 100 characters)",
  email: "Enter a valid email",
  password: "Password must be at least 6 characters",
};

const syncFeedback = (form) => {
  for (const input of form.querySelectorAll("input[name]")) {
    const feedback = input.parentElement.querySelector(".invalid-feedback");
    if (!feedback) continue;
    feedback.textContent = input.validity.customError
      ? input.validationMessage
      : FEEDBACK[input.name] ?? "";
  }
};

const setLoading = (button, loading) => {
  button.disabled = loading;
  button.querySelector(".spinner-border")?.classList.toggle("d-none", !loading);
};

class AuthModal extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="modal fade" id="authModal" tabindex="-1" aria-labelledby="authModalTitle" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
          <div class="modal-content">
            <div class="modal-header border-0 pb-0">
              <h2 class="modal-title fs-5" id="authModalTitle">Welcome to Task Planner</h2>
              <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>

            <div class="modal-body">
              <div class="auth-message alert d-none" role="alert"></div>

              <section data-step="forms">
                <ul class="nav nav-pills nav-fill mb-3" role="tablist">
                  <li class="nav-item" role="presentation">
                    <button type="button" class="nav-link" data-mode="login" role="tab">Log in</button>
                  </li>
                  <li class="nav-item" role="presentation">
                    <button type="button" class="nav-link" data-mode="register" role="tab">Sign up</button>
                  </li>
                </ul>

                <form id="loginForm" class="vstack gap-3" novalidate>
                  <div>
                    <label for="loginEmail" class="form-label">Email</label>
                    <input type="email" class="form-control" id="loginEmail" name="email" autocomplete="email" required />
                    <div class="invalid-feedback"></div>
                  </div>
                  <div>
                    <label for="loginPassword" class="form-label">Password</label>
                    <input type="password" class="form-control" id="loginPassword" name="password" autocomplete="current-password" required minlength="6" />
                    <div class="invalid-feedback"></div>
                  </div>
                  <button type="submit" class="btn btn-primary w-100">
                    <span class="spinner-border spinner-border-sm d-none" aria-hidden="true"></span>
                    Log in
                  </button>
                </form>

                <form id="registerForm" class="vstack gap-3 d-none" novalidate>
                  <div>
                    <label for="registerName" class="form-label">Name</label>
                    <input type="text" class="form-control" id="registerName" name="name" autocomplete="name" required maxlength="100" />
                    <div class="invalid-feedback"></div>
                  </div>
                  <div>
                    <label for="registerEmail" class="form-label">Email</label>
                    <input type="email" class="form-control" id="registerEmail" name="email" autocomplete="email" required />
                    <div class="invalid-feedback"></div>
                  </div>
                  <div>
                    <label for="registerPassword" class="form-label">Password</label>
                    <input type="password" class="form-control" id="registerPassword" name="password" autocomplete="new-password" required minlength="6" />
                    <div class="form-text">At least 6 characters.</div>
                    <div class="invalid-feedback"></div>
                  </div>
                  <button type="submit" class="btn btn-primary w-100">
                    <span class="spinner-border spinner-border-sm d-none" aria-hidden="true"></span>
                    Create account
                  </button>
                </form>
              </section>

              <section data-step="import" class="d-none">
                <p class="mb-2">
                  You have <strong class="import-count"></strong> saved as a guest in this browser.
                  Do you want to import them into your account?
                </p>
                <div class="progress mb-3 d-none" role="progressbar" aria-label="Import progress">
                  <div class="progress-bar" style="width: 0%"></div>
                </div>
                <div class="d-flex gap-2 justify-content-end">
                  <button type="button" class="btn btn-outline-secondary" data-action="skip-import">Not now</button>
                  <button type="button" class="btn btn-primary" data-action="import">
                    <span class="spinner-border spinner-border-sm d-none" aria-hidden="true"></span>
                    Import tasks
                  </button>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>`;

    this.modalEl = this.querySelector("#authModal");
    this.loginForm = this.querySelector("#loginForm");
    this.registerForm = this.querySelector("#registerForm");
    this.message = this.querySelector(".auth-message");
    this.importing = false;

    document.addEventListener("auth:open", ({ detail = {} }) => this.open(detail));

    this.querySelectorAll("[data-mode]").forEach((tab) =>
      tab.addEventListener("click", () => {
        this.hideMessage();
        this.setMode(tab.dataset.mode);
      }),
    );

    for (const form of [this.loginForm, this.registerForm]) {
      form.addEventListener("input", (e) => {
        e.target.setCustomValidity?.("");
        syncFeedback(form);
      });
    }

    this.loginForm.addEventListener("submit", (e) => this.handleSubmit(e, "login"));
    this.registerForm.addEventListener("submit", (e) => this.handleSubmit(e, "register"));

    this.querySelector("[data-action=import]").addEventListener("click", () => this.importGuestTasks());
    this.querySelector("[data-action=skip-import]").addEventListener("click", () => {
      showToast("Your guest tasks are still saved in this browser.", "info");
      this.hide();
    });

    this.modalEl.addEventListener("hide.bs.modal", (e) => {
      if (this.importing) e.preventDefault(); // no se cierra a mitad de la importación
    });

    this.modalEl.addEventListener("hidden.bs.modal", () => {
      if (!session.isLoggedIn()) document.dispatchEvent(new CustomEvent("auth:closed"));
    });
  }

  get modal() {
    return bootstrap.Modal.getOrCreateInstance(this.modalEl);
  }

  open({ mode = "login", message } = {}) {
    this.resetForms();
    this.showStep("forms");
    this.setMode(mode);
    if (message) this.showMessage(message, "warning");
    else this.hideMessage();
    this.modal.show();
  }

  hide() {
    this.modal.hide();
  }

  setMode(mode) {
    const isLogin = mode !== "register";
    this.loginForm.classList.toggle("d-none", !isLogin);
    this.registerForm.classList.toggle("d-none", isLogin);
    this.querySelectorAll("[data-mode]").forEach((tab) => {
      const active = tab.dataset.mode === (isLogin ? "login" : "register");
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
    });
    this.querySelector("#authModalTitle").textContent = isLogin ? "Welcome back" : "Create your account";
  }

  showStep(step) {
    this.querySelectorAll("[data-step]").forEach((section) =>
      section.classList.toggle("d-none", section.dataset.step !== step),
    );
  }

  showMessage(text, variant = "danger") {
    this.message.className = `auth-message alert alert-${variant}`;
    this.message.textContent = text;
  }

  hideMessage() {
    this.message.className = "auth-message alert d-none";
  }

  resetForms() {
    for (const form of [this.loginForm, this.registerForm]) {
      form.reset();
      form.querySelectorAll("input").forEach((input) => input.setCustomValidity(""));
      form.classList.remove("was-validated");
    }
  }

  async handleSubmit(event, mode) {
    event.preventDefault();
    const form = event.target;
    const button = form.querySelector("button[type=submit]");

    form.querySelectorAll("input").forEach((input) => input.setCustomValidity(""));
    form.classList.add("was-validated");
    syncFeedback(form);
    if (!form.checkValidity()) return;

    const data = Object.fromEntries(new FormData(form));
    data.email = data.email.trim();
    if (data.name !== undefined) data.name = data.name.trim();

    this.hideMessage();
    setLoading(button, true);
    try {
      const response = mode === "login"
        ? await authService.login(data)
        : await authService.register(data);

      session.start(response);
      this.afterAuth(response);
    } catch (error) {
      this.handleAuthError(form, error);
      setLoading(button, false);
      // Devuelve el foco (al deshabilitar el botón se pierde y Escape deja de funcionar)
      (form.querySelector("input:invalid") ?? button).focus();
      return;
    }
    setLoading(button, false);
  }

  handleAuthError(form, error) {
    if (error.fieldErrors) {
      for (const [name, message] of Object.entries(error.fieldErrors)) {
        form.elements[name]?.setCustomValidity(message);
      }
      syncFeedback(form);
      return;
    }

    if (error.status === 409) {
      // El email ya está registrado
      form.elements.email.setCustomValidity(error.message);
      syncFeedback(form);
      return;
    }

    if (error.status === 401) {
      this.showMessage("Invalid email or password");
      return;
    }

    this.showMessage(error.message);
  }

  afterAuth(user) {
    const guestTasks = localTasksService.count();
    if (guestTasks > 0) {
      this.hideMessage();
      this.querySelector("#authModalTitle").textContent = `Hi, ${user.name}!`;
      this.querySelector(".import-count").textContent =
        `${guestTasks} ${guestTasks === 1 ? "task" : "tasks"}`;
      this.querySelector(".progress").classList.add("d-none");
      this.showStep("import");
      return;
    }

    this.hide();
    showToast(`Welcome, ${user.name}!`, "success");
  }

  // Sube una por una las tareas de invitado y las borra de localStorage cuando se guardan
  async importGuestTasks() {
    const button = this.querySelector("[data-action=import]");
    const skipButton = this.querySelector("[data-action=skip-import]");
    const progress = this.querySelector(".progress");
    const bar = progress.querySelector(".progress-bar");

    const tasks = await localTasksService.getAll();
    let imported = 0;
    let failed = 0;

    this.importing = true;
    this.hideMessage();
    setLoading(button, true);
    skipButton.disabled = true;
    progress.classList.remove("d-none");

    for (const task of tasks) {
      try {
        await tasksService.create({ ...task, position: null });
        localTasksService.removeSync(task.id);
        imported++;
      } catch (error) {
        failed++;
        console.warn(`[import] Task #${task.id} was not imported:`, error.message);
        if (error.status === 401) break; // sesión vencida: no tiene sentido seguir
      }
      bar.style.width = `${Math.round(((imported + failed) / tasks.length) * 100)}%`;
    }

    this.importing = false;
    setLoading(button, false);
    skipButton.disabled = false;

    if (localTasksService.count() === 0) localTasksService.clear();
    if (session.isLoggedIn()) taskManager.load();

    if (failed === 0) {
      this.hide();
      showToast(`${imported} ${imported === 1 ? "task" : "tasks"} imported to your account.`, "success");
    } else {
      this.showMessage(
        `${imported} imported, ${failed} could not be imported and are still saved in this browser.`,
        "warning",
      );
    }
  }
}

customElements.define("auth-modal", AuthModal);
