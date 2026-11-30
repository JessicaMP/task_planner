// Punto de entrada de la app
import { taskManager } from "../components/task-manager.js";
import { catalogService } from "./services/catalog.service.js";
import { session } from "./services/session.service.js";
import "../components/Task/new-task.js";
import "../components/app-header.js";
import "../components/auth/auth-modal.js";
import "../components/guest-guard.js";

let draggedId = null;
const DONE = 3;
const tasksContainer = document.querySelector("#tasksContainer");

const openAuth = (mode, message) =>
  document.dispatchEvent(new CustomEvent("auth:open", { detail: { mode, message } }));

// ---------- Arranque ----------

const init = async () => {
  await catalogService.load();

  // Sesión guardada pero vencida: se pide iniciar sesión otra vez
  if (session.hasExpiredSession()) {
    taskManager.render();
    session.expire();
    return;
  }
  taskManager.load();
};

// ---------- Sesión ----------

document.addEventListener("session:change", ({ detail }) => {
  if (detail.reason === "expired") {
    // No se cambia solo a modo invitado: primero se ofrece volver a entrar
    openAuth("login", "Your session has expired. Please log in again.");
    return;
  }
  if (detail.reason === "login") taskManager.load(); // siempre: puede ser otra cuenta
  else taskManager.syncWithSession();
});

// Si cierra el modal de login sin entrar, sigue como invitado
document.addEventListener("auth:closed", () => taskManager.syncWithSession());

// ---------- Tablero ----------

tasksContainer.addEventListener("click", (event) => {
  const doneButton = event.target.closest(".done-button");
  if (doneButton) {
    const id = Number(doneButton.closest("[data-task-id]").dataset.taskId);
    taskManager.updateTaskStatus(id, DONE);
    return;
  }

  // Botón "+ Add card" de cada columna
  const addButton = event.target.closest(".add-task-button");
  if (addButton) {
    const column = addButton.closest("[data-status]");
    const form = document.getElementById("taskForm");

    form.elements.status.value = column.dataset.status; // preselecciona el estado

    bootstrap.Modal.getOrCreateInstance(
      document.getElementById("createTask"),
    ).show();
  }
});

// ---------- Drag & drop con posición ----------

// Tarjetas de una columna, sin la que se está arrastrando ni el indicador
const getCardWrappers = (body) =>
  [...body.children].filter(
    (el) => !el.classList.contains("drop-indicator") && !el.querySelector(".dragging"),
  );

// Índice donde caería la tarjeta según la altura del mouse:
// antes de la primera tarjeta cuya mitad esté por debajo del cursor
const getDropIndex = (body, clientY) => {
  const cards = getCardWrappers(body);
  const index = cards.findIndex((el) => {
    const rect = el.getBoundingClientRect();
    return clientY < rect.top + rect.height / 2;
  });
  return index === -1 ? cards.length : index;
};

let dropIndicator = null;

const showDropIndicator = (column, index) => {
  dropIndicator ??= Object.assign(document.createElement("div"), { className: "drop-indicator" });

  const body = column.querySelector(".board-column-body");
  const cards = getCardWrappers(body);
  body.insertBefore(dropIndicator, cards[index] ?? null);

  tasksContainer.querySelectorAll(".drop-target").forEach((el) => {
    if (el !== column) el.classList.remove("drop-target");
  });
  column.classList.add("drop-target");
};

const clearDropUI = () => {
  dropIndicator?.remove();
  tasksContainer.querySelectorAll(".drop-target").forEach((el) => el.classList.remove("drop-target"));
};

tasksContainer.addEventListener("dragstart", (event) => {
  const card = event.target.closest("[data-task-id]");
  if (!card) return;
  draggedId = Number(card.dataset.taskId);
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", String(draggedId)); // necesario en Firefox
  card.classList.add("dragging");
});

tasksContainer.addEventListener("dragover", (event) => {
  const column = event.target.closest("[data-status]");
  if (!column || draggedId === null) return;
  event.preventDefault(); // ← sin esto, el drop no ocurre
  event.dataTransfer.dropEffect = "move";

  const body = column.querySelector(".board-column-body");
  showDropIndicator(column, getDropIndex(body, event.clientY));
});

tasksContainer.addEventListener("dragleave", (event) => {
  // Solo se limpia al salir del tablero (no al pasar de una tarjeta a otra)
  if (!tasksContainer.contains(event.relatedTarget)) clearDropUI();
});

tasksContainer.addEventListener("drop", (event) => {
  const column = event.target.closest("[data-status]");
  if (!column || draggedId === null) return;
  event.preventDefault();

  const body = column.querySelector(".board-column-body");
  const index = getDropIndex(body, event.clientY);
  const newStatus = Number(column.dataset.status);
  const id = draggedId;

  draggedId = null;
  clearDropUI();
  taskManager.moveTask(id, newStatus, index); // se redibuja al instante
});

tasksContainer.addEventListener("dragend", () => {
  draggedId = null;
  clearDropUI();
  taskManager.render();
});

init();
