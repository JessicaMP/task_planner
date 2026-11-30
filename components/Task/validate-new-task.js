import { rules_form } from "./form-rules.js";

// Campos del formulario de tareas que tienen mensaje de error
export const TASK_FIELDS = Object.keys(rules_form);

// Muestra en cada .invalid-feedback el mensaje que corresponde al input
export const syncFeedback = (form) => {
  for (const name of TASK_FIELDS) {
    const input = form.elements[name];
    const feedback = form.querySelector(`[data-feedback-for="${name}"]`);
    if (!input || !feedback) continue;

    if (input.validity.customError) feedback.textContent = input.validationMessage;
    else if (input.validity.tooLong) feedback.textContent = rules_form[name].maxRule ?? rules_form[name].rule;
    else feedback.textContent = rules_form[name].rule ?? "";
  }
};

// Reglas que el HTML no cubre solo:
// - title no puede ser solo espacios
// - endDate no puede ser anterior a initDate
export const applyCustomRules = (form) => {
  const { title, initDate, endDate } = form.elements;

  title.setCustomValidity(
    title.value.length > 0 && title.value.trim() === "" ? rules_form.title.rule : "",
  );

  endDate.min = initDate.value || "";
  endDate.setCustomValidity(
    initDate.value && endDate.value && endDate.value < initDate.value
      ? rules_form.endDate.rule
      : "",
  );

  syncFeedback(form);
};

// Muestra los errores que devuelve el backend: { title: "Title is required" }
export const showServerErrors = (form, errors) => {
  for (const [name, message] of Object.entries(errors)) {
    form.elements[name]?.setCustomValidity(message);
  }
  form.classList.add("was-validated");
  syncFeedback(form);
};

export const clearServerErrors = (form) => {
  for (const name of TASK_FIELDS) form.elements[name]?.setCustomValidity("");
};

export const validateTaskForm = (form) => {
  clearServerErrors(form);
  applyCustomRules(form);
  form.classList.add("was-validated");
  return form.checkValidity();
};
