// Endpoints de prioridades (públicos)
import { http } from "./http-client.js";

const BASE = "/api/priorities";

export const prioritiesService = {
  // [{ id, label, color }]
  list: () => http.get(BASE, { auth: false }),
  getById: (id) => http.get(`${BASE}/${id}`, { auth: false }),
};
