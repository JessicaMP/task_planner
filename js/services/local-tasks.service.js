// Mismas funciones que tasks.service.js, pero guardando en localStorage.
// Se usa en modo invitado (sin sesión).

import { Task } from "../../components/task.js";

const STORAGE_KEY = "taskPlanner"; // misma clave de antes: se conservan las tareas existentes

const read = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved?.tasks) return { tasks: [], nextId: 1 };

    const tasks = saved.tasks.map((t, index) => new Task({ ...t, position: t.position ?? index }));
    const nextId = saved.nextId ?? Math.max(0, ...tasks.map((t) => t.id)) + 1;
    return { tasks, nextId };
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return { tasks: [], nextId: 1 };
  }
};

const write = (state) => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));

const endOfColumn = (tasks, status, excludeId) =>
  tasks.filter((t) => t.status === Number(status) && t.id !== excludeId).length;

const findIndexOrThrow = (tasks, id) => {
  const index = tasks.findIndex((t) => t.id === id);
  if (index === -1) throw new Error(`Task not found: ${id}`);
  return index;
};

export const localTasksService = {
  async getAll() {
    return read().tasks.sort((a, b) => a.status - b.status || a.position - b.position);
  },

  async getById(id) {
    const state = read();
    return state.tasks[findIndexOrThrow(state.tasks, id)];
  },

  async create(data) {
    const state = read();
    const task = new Task({
      ...data,
      id: state.nextId++,
      position: data.position ?? endOfColumn(state.tasks, data.status),
    });
    state.tasks.push(task);
    write(state);
    return task;
  },

  async update(id, data) {
    const state = read();
    const index = findIndexOrThrow(state.tasks, id);
    const current = state.tasks[index];
    const columnChanged = current.status !== Number(data.status);

    const position =
      data.position ?? (columnChanged ? endOfColumn(state.tasks, data.status, id) : current.position);

    const updated = new Task({ ...data, id, position });
    state.tasks[index] = updated;
    write(state);
    return updated;
  },

  async changeStatus(id, statusId, position = null) {
    const state = read();
    const index = findIndexOrThrow(state.tasks, id);
    const updated = new Task({
      ...state.tasks[index],
      status: statusId,
      position: position ?? endOfColumn(state.tasks, statusId, id),
    });
    state.tasks[index] = updated;
    write(state);
    return updated;
  },

  async remove(id) {
    const state = read();
    findIndexOrThrow(state.tasks, id);
    state.tasks = state.tasks.filter((t) => t.id !== id);
    write(state);
  },

  // --- Solo para el modo invitado ---

  count() {
    return read().tasks.length;
  },

  // Quita una tarea ya importada a la cuenta
  removeSync(id) {
    const state = read();
    state.tasks = state.tasks.filter((t) => t.id !== id);
    write(state);
  },

  clear() {
    localStorage.removeItem(STORAGE_KEY);
  },
};
