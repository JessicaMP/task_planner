// Endpoints de estados (públicos)
import { http } from "./http-client.js";

const BASE = "/api/statuses";

export const statusesService = {
  // [{ id, label, color, sortOrder }] ordenados por sortOrder
  list: () => http.get(BASE, { auth: false }),
  getById: (id) => http.get(`${BASE}/${id}`, { auth: false }),
};
