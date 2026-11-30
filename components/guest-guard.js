// Recordatorios para quien usa la app sin cuenta (modo invitado):
// 1. Banner debajo del header mientras tenga tareas.
// 2. Modal una sola vez, al crear su primera tarea.
// 3. Aviso del navegador al cerrar la pestaña (el texto lo decide el navegador).

import { taskManager, MODE } from "./task-manager.js";

const LATER_KEY = "tp_guest_reminder_later"; // sessionStorage: se oculta hasta la próxima sesión
const SEEN_KEY = "tp_guest_reminder_seen"; // localStorage: el modal se muestra una sola vez

const REMINDER_TITLE = "You're using Task Planner as a guest.";
const REMINDER_TEXT =
  "Your tasks are only saved in this browser — if you clear your cache or browsing data, you'll lose them all. Create an account to keep them safe.";

const state = { mode: null, count: 0 };

const isGuestWithTasks = () => state.mode === MODE.GUEST && state.count > 0;

const openRegister = () =>
  document.dispatchEvent(new CustomEvent("auth:open", { detail: { mode: "register" } }));

// ---------- 1. Banner ----------

const renderBanner = () => {
  const container = document.getElementById("guestBanner");
  if (!container) return;

  const visible = isGuestWithTasks() && !sessionStorage.getItem(LATER_KEY);
  if (!visible) {
    container.replaceChildren();
    return;
  }
  if (container.childElementCount) return; // ya visible

  container.innerHTML = `
    <div class="alert alert-warning guest-banner shadow-sm d-flex flex-column flex-md-row align-items-md-center gap-2 gap-md-3 mb-0" role="status">
      <i class="bi bi-exclamation-triangle-fill fs-5 d-none d-md-inline"></i>
      <div class="flex-grow-1">
        <strong>${REMINDER_TITLE}</strong> ${REMINDER_TEXT}
      </div>
      <div class="d-flex gap-2 flex-shrink-0">
        <button type="button" class="btn btn-sm btn-dark" data-action="register">Create account</button>
        <button type="button" class="btn btn-sm btn-outline-dark" data-action="later">Remind me later</button>
      </div>
    </div>`;

  container.querySelector("[data-action=register]").addEventListener("click", openRegister);
  container.querySelector("[data-action=later]").addEventListener("click", () => {
    sessionStorage.setItem(LATER_KEY, "1");
    renderBanner();
  });
};

// ---------- 2. Modal al crear la primera tarea ----------

const getReminderModal = () => {
  let modalEl = document.getElementById("guestReminderModal");
  if (modalEl) return modalEl;

  modalEl = document.createElement("div");
  modalEl.className = "modal fade";
  modalEl.id = "guestReminderModal";
  modalEl.tabIndex = -1;
  modalEl.setAttribute("aria-labelledby", "guestReminderTitle");
  modalEl.setAttribute("aria-hidden", "true");
  modalEl.innerHTML = `
    <div class="modal-dialog modal-dialog-centered">
      <div class="modal-content">
        <div class="modal-header border-0 pb-0">
          <h2 class="modal-title fs-5" id="guestReminderTitle">
            <i class="bi bi-exclamation-triangle-fill text-warning"></i> ${REMINDER_TITLE}
          </h2>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div class="modal-body">${REMINDER_TEXT}</div>
        <div class="modal-footer border-0 pt-0">
          <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Remind me later</button>
          <button type="button" class="btn btn-primary" data-action="register">Create account</button>
        </div>
      </div>
    </div>`;
  document.body.append(modalEl);

  modalEl.querySelector("[data-action=register]").addEventListener("click", () => {
    // Se abre el registro cuando este modal termina de cerrarse
    modalEl.addEventListener("hidden.bs.modal", openRegister, { once: true });
    bootstrap.Modal.getOrCreateInstance(modalEl).hide();
  });
  return modalEl;
};

const showFirstTaskReminder = () => {
  if (state.mode !== MODE.GUEST || localStorage.getItem(SEEN_KEY)) return;
  localStorage.setItem(SEEN_KEY, "1");

  const show = () => bootstrap.Modal.getOrCreateInstance(getReminderModal()).show();

  // Espera a que se cierre el modal de "New Task" para no encimar dos modales
  const taskModal = document.getElementById("createTask");
  if (taskModal?.classList.contains("show")) {
    taskModal.addEventListener("hidden.bs.modal", show, { once: true });
  } else {
    show();
  }
};

// ---------- 3. Aviso al cerrar la pestaña ----------

window.addEventListener("beforeunload", (event) => {
  if (!isGuestWithTasks()) return;
  event.preventDefault();
  event.returnValue = ""; // necesario en algunos navegadores
});

// ---------- Eventos ----------

document.addEventListener("tasks:changed", ({ detail }) => {
  state.mode = detail.mode;
  state.count = detail.count;
  renderBanner();
});

document.addEventListener("task:created", () => {
  state.mode = taskManager.mode;
  showFirstTaskReminder();
});
