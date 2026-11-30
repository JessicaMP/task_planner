import {
  validateTaskForm,
  applyCustomRules,
  showServerErrors,
} from "./validate-new-task.js";
import { rules_form } from "./form-rules.js";
import { taskManager } from "../task-manager.js";
import { showToast } from "../toast.js";
import { catalogService } from "../../js/services/catalog.service.js";
import { toFormErrors, DEFAULT_COLOR } from "../../js/services/task.mapper.js";

// Llena un <select> con createElement (sin innerHTML: los labels vienen del backend)
const fillSelect = (select, list, placeholder = "Select an option") => {
  const selected = select.value;
  select.replaceChildren();

  const empty = document.createElement("option");
  empty.value = "";
  empty.disabled = true;
  empty.textContent = placeholder;
  select.append(empty);

  for (const { id, label } of list) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = label;
    select.append(option);
  }
  select.value = selected; // conserva la selección si existe
};

const setSubmitting = (form, submitting) => {
  const button = form.querySelector("button[type=submit]");
  button.disabled = submitting;
  button.querySelector(".spinner-border").classList.toggle("d-none", !submitting);
};

const handleSubmit = async (e) => {
  e.preventDefault();
  const form = e.target;

  if (!validateTaskForm(form)) return;

  const data = Object.fromEntries(new FormData(form));

  const values = {
    title: data.title.trim(),
    description: data.description.trim(),
    initDate: data.initDate,
    endDate: data.endDate,
    status: data.status,
    assignee: data.assignee.trim(),
    priority: data.priority,
    color: data.color,
  };

  const editingId = Number(form.dataset.editingId);

  setSubmitting(form, true);
  try {
    if (editingId) {
      await taskManager.updateTask(editingId, values);
    } else {
      await taskManager.addTask(values);
    }
    bootstrap.Modal.getOrCreateInstance(document.getElementById("createTask")).hide();
  } catch (error) {
    if (error.fieldErrors) showServerErrors(form, toFormErrors(error.fieldErrors));
    else showToast(error.message);
    setSubmitting(form, false);
    // Devuelve el foco (al deshabilitar el botón se pierde)
    (form.querySelector(":invalid:not(form)") ?? form.querySelector("button[type=submit]")).focus();
    return;
  }
  setSubmitting(form, false);
};

class NewTask extends HTMLElement {
  connectedCallback() {
    const {
      title,
      initDate,
      endDate,
      status,
      assignee,
      priority,
      color,
      description,
    } = rules_form;

    // El botón queda dentro del componente; el modal va al <body>
    this.innerHTML = `
      <button type="button" class="btn btn-primary w-100 text-nowrap" data-bs-toggle="modal" data-bs-target="#createTask">
        + New Task
      </button>`;

    if (document.getElementById("createTask")) return; // ya creado

    const modalEl = document.createElement("div");
    modalEl.className = "modal fade";
    modalEl.id = "createTask";
    modalEl.dataset.bsBackdrop = "static";
    modalEl.dataset.bsKeyboard = "false";
    modalEl.tabIndex = -1;
    modalEl.setAttribute("aria-labelledby", "newTask");
    modalEl.setAttribute("aria-hidden", "true");

    modalEl.innerHTML = `
      <div class="modal-dialog modal-dialog-scrollable">
        <form id="taskForm" class="modal-content needs-validation" novalidate>
          <div class="modal-header">
            <h2 class="modal-title fs-5" id="newTask">New Task</h2>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>

          <div class="modal-body">
            <div class="row g-3">
              <div class="col-md-12">
                <label for="title" class="form-label">${title.name} <span class="text-danger">*</span></label>
                <input type="text" class="form-control" id="title" name="title" placeholder="${title.placeholder}" required maxlength="${title.maxlength}" />
                <div class="invalid-feedback" data-feedback-for="title"></div>
              </div>

              <div class="col-md-6">
                <label for="initDate" class="form-label">${initDate.name}</label>
                <input type="date" class="form-control" id="initDate" name="initDate" />
                <div class="invalid-feedback" data-feedback-for="initDate"></div>
              </div>

              <div class="col-md-6">
                <label for="endDate" class="form-label">${endDate.name}</label>
                <input type="date" class="form-control" id="endDate" name="endDate" />
                <div class="invalid-feedback" data-feedback-for="endDate"></div>
              </div>

              <div class="col-md-6">
                <label for="status" class="form-label">${status.name} <span class="text-danger">*</span></label>
                <select class="form-select" id="status" name="status" required></select>
                <div class="invalid-feedback" data-feedback-for="status"></div>
              </div>

              <div class="col-md-6">
                <label for="priority" class="form-label">${priority.name} <span class="text-danger">*</span></label>
                <select class="form-select" id="priority" name="priority" required></select>
                <div class="invalid-feedback" data-feedback-for="priority"></div>
              </div>

              <div class="col-md-6">
                <label for="assignee" class="form-label">${assignee.name}</label>
                <input type="text" class="form-control" id="assignee" name="assignee" placeholder="${assignee.placeholder}" maxlength="${assignee.maxlength}" />
                <div class="invalid-feedback" data-feedback-for="assignee"></div>
              </div>

              <div class="col-md-6">
                <label for="colorInput" class="form-label">${color.name}</label>
                <input type="color" class="form-control form-control-color" id="colorInput" name="color" value="${DEFAULT_COLOR}" title="${color.placeholder}" />
                <div class="invalid-feedback" data-feedback-for="color"></div>
              </div>

              <div class="col-12">
                <label for="description" class="form-label">${description.name}</label>
                <textarea class="form-control" id="description" name="description" rows="3" maxlength="${description.maxlength}" placeholder="${description.placeholder}"></textarea>
                <div class="invalid-feedback" data-feedback-for="description"></div>
              </div>
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
            <button type="submit" class="btn btn-primary">
              <span class="spinner-border spinner-border-sm d-none" aria-hidden="true"></span>
              <span class="submit-label">Create</span>
            </button>
          </div>
        </form>
      </div>`;

    document.body.append(modalEl);

    const form = modalEl.querySelector("#taskForm");
    const fillCatalogs = () => {
      fillSelect(form.elements.status, catalogService.statuses, "Select a status");
      fillSelect(form.elements.priority, catalogService.priorities, "Select a priority");
    };
    fillCatalogs();
    document.addEventListener("catalog:ready", fillCatalogs);

    form.addEventListener("submit", handleSubmit);
    form.addEventListener("input", (e) => {
      e.target.setCustomValidity?.(""); // borra el error del servidor al editar el campo
      applyCustomRules(form);
    });

    // Clean form
    modalEl.addEventListener("hidden.bs.modal", () => {
      form.reset();
      [...form.elements].forEach((el) => el.setCustomValidity?.(""));
      form.elements.endDate.min = "";
      form.classList.remove("was-validated");
      delete form.dataset.editingId;
      modalEl.querySelector("#newTask").textContent = "New Task";
      modalEl.querySelector(".submit-label").textContent = "Create";
    });

    // Edit card
    document.addEventListener("task:edit", (e) => {
      const task = taskManager.getTaskById(e.detail.id);
      if (!task) return;

      form.dataset.editingId = task.id;
      form.elements.title.value = task.title;
      form.elements.description.value = task.description;
      form.elements.initDate.value = task.initDate;
      form.elements.endDate.value = task.endDate;
      form.elements.status.value = task.status;
      form.elements.assignee.value = task.assignee;
      form.elements.priority.value = task.priority;
      form.elements.color.value = task.color || DEFAULT_COLOR;
      applyCustomRules(form);

      modalEl.querySelector("#newTask").textContent = "Edit Task";
      modalEl.querySelector(".submit-label").textContent = "Save";
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    });
  }
}

customElements.define("new-task", NewTask);
