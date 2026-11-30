// Mantiene las tareas en memoria y las dibuja en el tablero.
// Según haya sesión o no, usa el backend (tasksService) o localStorage (localTasksService).
// Emite "tasks:changed" con detail = { count, mode } después de cada cambio.

import { createTaskCard } from "./task-card.js";
import { showToast } from "./toast.js";
import { session } from "../js/services/session.service.js";
import { tasksService } from "../js/services/tasks.service.js";
import { localTasksService } from "../js/services/local-tasks.service.js";
import { catalogService } from "../js/services/catalog.service.js";

export const MODE = { API: "api", GUEST: "guest" };

export class TaskManager {
  constructor() {
    this.tasks = [];
    this.mode = null; // modo con el que se cargaron las tareas actuales
    this.loading = false;
    this.loadError = null;
    this.lastLoadId = 0;
  }

  get service() {
    return session.isLoggedIn() ? tasksService : localTasksService;
  }

  get expectedMode() {
    return session.isLoggedIn() ? MODE.API : MODE.GUEST;
  }

  get isGuest() {
    return this.expectedMode === MODE.GUEST;
  }

  notifyChange() {
    document.dispatchEvent(
      new CustomEvent("tasks:changed", {
        detail: { count: this.tasks.length, mode: this.mode },
      }),
    );
  }

  async load() {
    const loadId = ++this.lastLoadId;
    const mode = this.expectedMode;
    this.loading = true;
    this.loadError = null;
    this.tasks = [];
    this.render();

    // Solo se aplica la respuesta de la última carga y si la sesión no cambió
    const isCurrent = () => loadId === this.lastLoadId && mode === this.expectedMode;

    try {
      const tasks = await this.service.getAll();
      if (!isCurrent()) return;
      this.tasks = tasks;
    } catch (error) {
      if (isCurrent()) this.loadError = error.message;
    } finally {
      if (isCurrent()) {
        this.mode = mode;
        this.loading = false;
        this.render();
        this.notifyChange();
      }
    }
  }

  // Recarga solo si el modo cargado no coincide con la sesión actual
  syncWithSession() {
    if (this.mode !== this.expectedMode) return this.load();
  }

  getAllTasks() {
    return [...this.tasks];
  }

  getTaskById(taskId) {
    return this.tasks.find((task) => task.id === taskId);
  }

  // Tareas de una columna en orden (position y, si empatan, id)
  getTasksWithStatus(status) {
    return this.tasks
      .filter((task) => task.status === Number(status))
      .sort((a, b) => a.position - b.position || a.id - b.id);
  }

  // Siguiente posición libre al final de una columna
  nextPosition(status, excludeId = null) {
    const positions = this.tasks
      .filter((task) => task.status === Number(status) && task.id !== excludeId)
      .map((task) => task.position);
    return positions.length ? Math.max(...positions) + 1 : 0;
  }

  replaceTask(updated) {
    const index = this.tasks.findIndex((task) => task.id === updated.id);
    if (index === -1) this.tasks.push(updated);
    else this.tasks[index] = updated;
  }

  // Lanza el error para que el formulario muestre los mensajes por campo
  async addTask(values) {
    // La tarjeta nueva va al final de su columna
    const created = await this.service.create({
      ...values,
      position: this.nextPosition(values.status),
    });
    this.tasks.push(created);
    this.render();
    this.notifyChange();
    document.dispatchEvent(new CustomEvent("task:created", { detail: { task: created } }));
    return created;
  }

  async updateTask(taskId, changes) {
    const current = this.getTaskById(taskId);
    if (!current) throw new Error(`Task not found: ${taskId}`);

    // Si cambia de columna, va al final de la nueva; si no, conserva su posición
    const columnChanged = Number(changes.status) !== current.status;
    const position = columnChanged
      ? this.nextPosition(changes.status, taskId)
      : current.position;
    const data = { ...current, ...changes, position };

    const updated = await this.service.update(taskId, data);
    this.replaceTask(updated);
    this.render();
    this.notifyChange();
    return updated;
  }

  // Mueve una tarea a una columna y a un lugar dentro de ella.
  // - index: posición entre las tarjetas de la columna destino (sin contar la que se mueve).
  //   Si es null, la tarjeta va al final.
  // - Las columnas afectadas se renumeran 0, 1, 2… y se envía un PATCH
  //   /api/tasks/{id}/status con { statusId, position } por cada tarea que cambió.
  // - Actualización optimista: se ve al instante; si algo falla, se recarga del servidor.
  async moveTask(taskId, status, index = null) {
    const task = this.getTaskById(taskId);
    if (!task) return;

    const targetStatus = Number(status);
    const sourceStatus = task.status;

    const target = this.getTasksWithStatus(targetStatus).filter((t) => t.id !== taskId);
    const insertAt = index === null ? target.length : Math.max(0, Math.min(index, target.length));
    target.splice(insertAt, 0, task);

    const columns = [{ status: targetStatus, tasks: target }];
    if (sourceStatus !== targetStatus) {
      columns.push({
        status: sourceStatus,
        tasks: this.getTasksWithStatus(sourceStatus).filter((t) => t.id !== taskId),
      });
    }

    // Solo se envían las tareas cuya columna o posición cambió
    const changes = [];
    for (const column of columns) {
      column.tasks.forEach((t, position) => {
        if (t.status !== column.status || t.position !== position) {
          changes.push({ task: t, status: column.status, position });
        }
      });
    }
    if (!changes.length) return;

    for (const change of changes) {
      change.task.status = change.status;
      change.task.position = change.position;
    }
    this.render();

    try {
      const updated = await Promise.all(
        changes.map(({ task: t, status: s, position }) =>
          this.service.changeStatus(t.id, s, position),
        ),
      );
      updated.forEach((u) => this.replaceTask(u));
      this.render();
      this.notifyChange();
    } catch (error) {
      if (error.status === 401) return; // sesión vencida: se encarga el modal de login
      showToast(`Could not move the task. ${error.message}`);
      await this.load(); // vuelve al orden real guardado
    }
  }

  // Mueve la tarea al final de otra columna (botón "Done")
  updateTaskStatus(taskId, status) {
    return this.moveTask(taskId, status);
  }

  async deleteTask(taskId) {
    const index = this.tasks.findIndex((task) => task.id === taskId);
    if (index === -1) return false;

    const [removed] = this.tasks.splice(index, 1);
    this.render();

    try {
      await this.service.remove(taskId);
      this.notifyChange();
      return true;
    } catch (error) {
      this.tasks.splice(index, 0, removed);
      this.render();
      showToast(`Could not delete the task. ${error.message}`);
      return false;
    }
  }

  renderMessage(container, html) {
    const box = document.createElement("div");
    box.className = "board-message text-center p-4 bg-body rounded-3 shadow-sm";
    box.innerHTML = html;
    container.append(box);
  }

  render() {
    const container = document.getElementById("tasksContainer");
    if (!container) return;
    container.innerHTML = "";
    container.setAttribute("aria-busy", String(this.loading));

    if (this.loading) {
      this.renderMessage(
        container,
        `<div class="spinner-border text-primary mb-2" role="status"></div>
         <p class="m-0">Loading tasks…</p>
         <p class="small text-body-secondary m-0">The server may take a few seconds to wake up.</p>`,
      );
      return;
    }

    if (this.loadError) {
      this.renderMessage(
        container,
        `<i class="bi bi-cloud-slash fs-2 text-danger"></i>
         <p class="my-2">Could not load your tasks.</p>
         <button type="button" class="btn btn-outline-primary btn-sm retry-load-button">Try again</button>`,
      );
      container.querySelector(".retry-load-button").addEventListener("click", () => this.load());
      return;
    }

    for (const status of catalogService.statuses) {
      const tasks = this.getTasksWithStatus(status.id);

      const column = document.createElement("section");
      column.className = "board-column";
      column.dataset.status = status.id;

      const header = document.createElement("div");
      header.className = `board-column-header text-bg-${status.color}`;

      const title = document.createElement("h2");
      title.className = "fs-6 m-0";
      title.textContent = status.label;

      const counter = document.createElement("span");
      counter.className = "badge text-bg-light";
      counter.textContent = tasks.length;

      header.append(title, counter);

      const body = document.createElement("div");
      body.className = "board-column-body";
      for (const task of tasks) body.append(createTaskCard(task));

      const addButton = document.createElement("button");
      addButton.type = "button";
      addButton.className = "btn btn-sm btn-light w-100 mt-2 add-task-button";
      addButton.innerHTML = `<i class="bi bi-plus-lg"></i> Add card`;

      column.append(header, body, addButton);
      container.append(column);
    }
  }
}

export const taskManager = new TaskManager();
