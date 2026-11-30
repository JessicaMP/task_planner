// Endpoints de tareas (requieren token)
// Todas las funciones reciben y devuelven objetos Task del frontend.

import { http } from "./http-client.js";
import { toApi, fromApi } from "./task.mapper.js";

const BASE = "/api/tasks";

export const tasksService = {
  async getAll() {
    const list = await http.get(BASE);
    return list.map(fromApi);
  },

  async getById(id) {
    return fromApi(await http.get(`${BASE}/${id}`));
  },

  async create(task) {
    return fromApi(await http.post(BASE, toApi(task)));
  },

  // PUT reemplaza todos los campos editables: enviar la tarea completa
  async update(id, task) {
    return fromApi(await http.put(`${BASE}/${id}`, toApi(task)));
  },

  // Sin position, la tarjeta va al final de la nueva columna
  async changeStatus(id, statusId, position = null) {
    return fromApi(await http.patch(`${BASE}/${id}/status`, { statusId, position }));
  },

  async remove(id) {
    await http.del(`${BASE}/${id}`);
  },
};
