// <app-header>: barra superior responsive.
// - Invitado: etiqueta "Guest" + botones Log in / Sign up
// - Con sesión: avatar con dropdown (nombre, correo y Log out)

import { session } from "../js/services/session.service.js";
import { confirmDialog } from "./confirm-dialog.js";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("") || "?";

const openAuth = (mode) =>
  document.dispatchEvent(new CustomEvent("auth:open", { detail: { mode } }));

class AppHeader extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <nav class="navbar navbar-expand-md app-navbar rounded-4 shadow-sm px-3 py-2">
        <span class="navbar-brand fw-bold d-flex align-items-center gap-2 m-0">
          <i class="bi bi-kanban"></i> Task Planner
        </span>

        <div class="d-flex align-items-center gap-2 ms-auto">
          <new-task></new-task>
          <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav"
            aria-controls="mainNav" aria-expanded="false" aria-label="Toggle navigation">
            <span class="navbar-toggler-icon"></span>
          </button>
        </div>

        <div class="collapse navbar-collapse flex-md-grow-0" id="mainNav">
          <div class="user-slot pt-3 pt-md-0 ms-md-2"></div>
        </div>
      </nav>`;

    this.userSlot = this.querySelector(".user-slot");
    this.renderUser();

    document.addEventListener("session:change", () => this.renderUser());

    this.addEventListener("click", async (event) => {
      const authButton = event.target.closest("[data-auth]");
      if (authButton) {
        this.closeMenu();
        openAuth(authButton.dataset.auth);
      }

      if (event.target.closest("[data-action=logout]")) {
        this.closeMenu();
        const user = session.getUser();
        const confirmed = await confirmDialog({
          title: "Log out",
          message: "You'll need to log in again to see your tasks.",
          detail: user?.email ?? "",
          confirmText: "Log out",
          variant: "primary",
          icon: "bi-box-arrow-right",
        });
        if (confirmed) session.logout();
      }
    });
  }

  // En móvil, cierra el menú colapsable después de elegir una opción
  closeMenu() {
    const collapse = this.querySelector("#mainNav");
    if (collapse.classList.contains("show")) {
      bootstrap.Collapse.getOrCreateInstance(collapse).hide();
    }
  }

  renderUser() {
    const user = session.isLoggedIn() ? session.getUser() : null;

    if (!user) {
      this.userSlot.innerHTML = `
        <div class="d-flex flex-column flex-md-row align-items-stretch align-items-md-center gap-2">
          <span class="badge rounded-pill text-bg-light border align-self-start align-self-md-center py-2 px-3">
            <i class="bi bi-person"></i> Guest
          </span>
          <button type="button" class="btn btn-outline-primary text-nowrap" data-auth="login">Log in</button>
          <button type="button" class="btn btn-dark text-nowrap" data-auth="register">Sign up</button>
        </div>`;
      return;
    }

    this.userSlot.innerHTML = `
      <div class="dropdown">
        <button class="btn btn-light border d-flex align-items-center gap-2 w-100 dropdown-toggle" type="button"
          data-bs-toggle="dropdown" aria-expanded="false">
          <span class="avatar" aria-hidden="true"></span>
          <span class="user-first-name text-truncate"></span>
        </button>
        <ul class="dropdown-menu dropdown-menu-end shadow">
          <li class="px-3 py-2">
            <div class="fw-semibold user-name text-break"></div>
            <div class="small text-body-secondary user-email text-break"></div>
          </li>
          <li><hr class="dropdown-divider" /></li>
          <li>
            <button type="button" class="dropdown-item text-danger" data-action="logout">
              <i class="bi bi-box-arrow-right"></i> Log out
            </button>
          </li>
        </ul>
      </div>`;

    // textContent: los datos del usuario nunca se insertan como HTML
    this.userSlot.querySelector(".avatar").textContent = getInitials(user.name);
    this.userSlot.querySelector(".user-first-name").textContent = user.name.split(" ")[0];
    this.userSlot.querySelector(".user-name").textContent = user.name;
    this.userSlot.querySelector(".user-email").textContent = user.email;
  }
}

customElements.define("app-header", AppHeader);
