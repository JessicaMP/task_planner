// Límites alineados con las validaciones del backend (TaskDTO)
export const TASK_LIMITS = {
  title: 150,
  description: 5000,
  assignee: 100,
};

const getMaxRule = (label, max) => `${label} must be at most ${max} characters`;

export const rules_form = {
  title: {
    name: "Title",
    placeholder: "Title task",
    rule: "Title is required",
    maxRule: getMaxRule("Title", TASK_LIMITS.title),
    maxlength: TASK_LIMITS.title,
  },
  initDate: {
    name: "Start date",
    rule: null,
  },
  endDate: {
    name: "End date",
    rule: "End date cannot be before the start date",
  },
  status: {
    name: "Status",
    rule: "Select a status",
  },
  assignee: {
    name: "Assignee",
    placeholder: "Leo Messi",
    rule: getMaxRule("Assignee", TASK_LIMITS.assignee),
    maxlength: TASK_LIMITS.assignee,
  },
  priority: {
    name: "Priority",
    rule: "Select a priority",
  },
  color: {
    name: "Color card",
    placeholder: "Choose your color",
    rule: "Color must be in #RRGGBB format",
  },
  description: {
    name: "Description",
    placeholder: "Describe the task",
    rule: getMaxRule("Description", TASK_LIMITS.description),
    maxlength: TASK_LIMITS.description,
  },
};
