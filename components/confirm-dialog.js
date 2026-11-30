// Modal de confirmación reutilizable (Bootstrap).
// Uso:
//   const ok = await confirmDialog({ title: "Delete task", message: "...", confirmText: "Delete" });
//   if (ok) { ... }
// Devuelve una Promise<boolean>: true si confirma, false si cancela o cierra.

let modalEl = null;

const createModal = () => {
  modalEl = document.createElement("div");
  modalEl.className = "modal fade";
  modalEl.id = "confirmDialog";
  modalEl.tabIndex = -1;
  modalEl.setAttribute("aria-labelledby", "confirmDialogTitle");
  modalEl.setAttribute("aria-hidden", "true");
  modalEl.innerHTML = `
    <div class="modal-dialog modal-dialog-centered modal-sm">
      <div class="modal-content">
        <div class="modal-header border-0 pb-0">
          <h2 class="modal-title fs-5 d-flex align-items-center gap-2" id="confirmDialogTitle">
            <i class="bi confirm-icon"></i>
            <span class="confirm-title"></span>
          </h2>
          <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
        </div>
        <div class="modal-body">
          <p class="confirm-message mb-2"></p>
          <p class="confirm-detail fw-semibold text-break mb-0"></p>
        </div>
        <div class="modal-footer border-0 pt-0">
          <button type="button" class="btn btn-outline-secondary confirm-cancel" data-bs-dismiss="modal"></button>
          <button type="button" class="btn confirm-accept"></button>
        </div>
      </div>
    </div>`;
  document.body.append(modalEl);

  // Foco en "Cancel": si presiona Enter sin querer, no se ejecuta la acción
  modalEl.addEventListener("shown.bs.modal", () => {
    modalEl.querySelector(".confirm-cancel").focus();
  });
  return modalEl;
};

export const confirmDialog = ({
  title = "Are you sure?",
  message = "",
  detail = "", // texto destacado, por ejemplo el título de la tarea
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "danger", // color del botón de confirmar
  icon = "bi-exclamation-triangle-fill",
} = {}) =>
  new Promise((resolve) => {
    const el = modalEl ?? createModal();

    // textContent: el contenido puede venir del usuario (títulos de tareas)
    el.querySelector(".confirm-title").textContent = title;
    el.querySelector(".confirm-message").textContent = message;
    const detailEl = el.querySelector(".confirm-detail");
    detailEl.textContent = detail;
    detailEl.classList.toggle("d-none", !detail);
    el.querySelector(".confirm-icon").className = `bi ${icon} text-${variant} confirm-icon`;
    el.querySelector(".confirm-cancel").textContent = cancelText;

    const accept = el.querySelector(".confirm-accept");
    accept.textContent = confirmText;
    accept.className = `btn btn-${variant} confirm-accept`;

    let confirmed = false;
    const modal = bootstrap.Modal.getOrCreateInstance(el);

    const onAccept = () => {
      confirmed = true;
      modal.hide();
    };

    accept.addEventListener("click", onAccept);
    el.addEventListener(
      "hidden.bs.modal",
      () => {
        accept.removeEventListener("click", onAccept);
        resolve(confirmed);
      },
      { once: true },
    );

    modal.show();
  });
