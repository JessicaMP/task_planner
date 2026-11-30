// Endpoints de autenticación (públicos)
import { http } from "./http-client.js";

const BASE = "/auth";

export const authService = {
  // { name, email, password } → { token, userId, name, email, role }
  register: (data) => http.post(`${BASE}/register`, data, { auth: false }),

  // { email, password } → { token, userId, name, email, role }
  login: (credentials) => http.post(`${BASE}/login`, credentials, { auth: false }),
};
