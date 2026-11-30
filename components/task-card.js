import { catalogService } from "../js/services/catalog.service.js";
import { taskManager } from "./task-manager.js";
import { confirmDialog } from "./confirm-dialog.js";

const DONE_STATUS = 3;

const createBadge = (text, color) => {
  const badge = document.createElement("span");
  badge.className = `badge text-bg-${color}`;
  badge.textContent = text;
  return badge;
};

// Label and icon in body section
const createLabelAndIcon = (
  icon,
  label,
  value,
  colClass = "col-12 col-sm-6",
) => {
  const col = document.createElement("div");
  col.className = colClass;

  const labelEl = document.createElement("div");
  labelEl.className = "small text-body-secondary";
  labelEl.textContent = label;

  const valueEl = document.createElement("div");
  valueEl.className = "d-flex align-items-center gap-2";

  const iconEl = document.createElement("i");
  iconEl.className = `bi ${icon}`;

  const text = document.createElement("span");
  text.textContent = value;

  valueEl.append(iconEl, text);
  col.append(labelEl, valueEl);
  return col;
};

export const createTaskCard = (task) => {
  const col = document.createElement("div");

  const card = document.createElement("div");
  card.className = "card h-100";
  card.draggable = true;
  card.dataset.taskId = task.id;
  if (task.color) card.style.borderTop = `6px solid ${task.color}`;

  // --- Header ---
  const header = document.createElement("div");
  header.className = "card-header bg-transparent";

  const status = catalogService.findStatus(task.status);
  const priority = catalogService.findPriority(task.priority);

  const badges = document.createElement("div");
  badges.className = "d-flex flex-wrap gap-2 justify-content-end mb-2";
  badges.append(
    createBadge(status?.label ?? "No status", status?.color ?? "secondary"),
    createBadge(
      priority?.label ?? "No priority",
      priority?.color ?? "secondary",
    ),
  );

  const title = document.createElement("h5");
  title.className = "card-title mb-0";
  title.textContent = `#${task.id} · ${task.title}`;

  header.append(badges, title);

  // --- Body (solo se muestran los campos que tienen valor) ---
  const body = document.createElement("div");
  body.className = "card-body";

  if (task.description) {
    const description = document.createElement("p");
    description.className = "card-text text-body-secondary";
    description.textContent = task.description;
    body.append(description);
  }

  const info = document.createElement("div");
  info.className = "row g-2";
  if (task.initDate) {
    info.append(createLabelAndIcon("bi-calendar-event", "Start date", task.initDate, "col-12"));
  }
  if (task.endDate) {
    info.append(createLabelAndIcon("bi-calendar-check", "Due date", task.endDate, "col-12"));
  }
  if (task.assignee) {
    info.append(createLabelAndIcon("bi-person", "Assignee", task.assignee, "col-12"));
  }
  if (info.childElementCount) body.append(info);

  // --- Footer---
  const footer = document.createElement("div");
  footer.className = "card-footer d-flex gap-2 justify-content-end";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "btn btn-outline-primary btn-sm";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => {
    document.dispatchEvent(
      new CustomEvent("task:edit", { detail: { id: task.id } }),
    );
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "btn btn-outline-danger btn-sm";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", async () => {
    const confirmed = await confirmDialog({
      title: "Delete task",
      message: "This task will be deleted permanently. This action cannot be undone.",
      detail: `#${task.id} · ${task.title}`,
      confirmText: "Delete",
      icon: "bi-trash3-fill",
    });
    if (confirmed) taskManager.deleteTask(task.id);
  });

  footer.append(editBtn, deleteBtn);

  // El botón Done solo aparece si la tarea todavía no está completada
  if (task.status !== DONE_STATUS) {
    const doneBtn = document.createElement("button");
    doneBtn.type = "button";
    doneBtn.className = "btn btn-outline-success btn-sm done-button";
    doneBtn.textContent = "Done";
    footer.prepend(doneBtn);
  }

  card.append(header);
  if (body.childElementCount) card.append(body);
  card.append(footer);
  col.append(card);
  return col;
};
