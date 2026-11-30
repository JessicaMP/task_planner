// Traduce entre el modelo del frontend (Task) y el DTO del backend (TaskDTO)
//
//   Frontend   ⇄  Backend
//   initDate   ⇄  startDate
//   color      ⇄  colorCard
//   status     ⇄  statusId
//   priority   ⇄  priorityId

import { Task } from "../../components/task.js";

export const DEFAULT_COLOR = "#563d7c";

const emptyToNull = (value) => {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text === "" ? null : text;
};

export const toApi = (task) => ({
  title: String(task.title ?? "").trim(),
  description: emptyToNull(task.description),
  startDate: emptyToNull(task.initDate),
  endDate: emptyToNull(task.endDate),
  assignee: emptyToNull(task.assignee),
  colorCard: emptyToNull(task.color),
  position: task.position ?? null,
  statusId: Number(task.status),
  priorityId: Number(task.priority),
});

export const fromApi = (dto) =>
  new Task({
    id: dto.id,
    title: dto.title,
    description: dto.description ?? "",
    initDate: dto.startDate ?? "",
    endDate: dto.endDate ?? "",
    assignee: dto.assignee ?? "",
    color: dto.colorCard ?? DEFAULT_COLOR,
    status: dto.statusId,
    priority: dto.priorityId,
    position: dto.position,
  });

// Nombres de campo del backend → nombres de los inputs del formulario
const API_TO_FORM_FIELDS = {
  title: "title",
  description: "description",
  startDate: "initDate",
  endDate: "endDate",
  dateRangeValid: "endDate", // @AssertTrue isDateRangeValid()
  assignee: "assignee",
  colorCard: "color",
  statusId: "status",
  priorityId: "priority",
};

export const toFormErrors = (fieldErrors = {}) =>
  Object.fromEntries(
    Object.entries(fieldErrors).map(([field, message]) => [
      API_TO_FORM_FIELDS[field] ?? field,
      message,
    ]),
  );
