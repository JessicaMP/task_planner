// Función fetch reutilizable para todos los servicios.
// - Agrega el token (Authorization: Bearer ...) cuando hay sesión
// - Convierte las respuestas de error en ApiError
// - Si el token venció (401), cierra la sesión

import { API_BASE_URL, REQUEST_TIMEOUT_MS } from "../config.js";
import { session } from "./session.service.js";

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error ?? defaultMessage(status));
    this.name = "ApiError";
    this.status = status;
    // Errores de validación por campo: { title: "Title is required" }
    this.fieldErrors = body?.errors ?? null;
  }
}

const defaultMessage = (status) => {
  if (status === 0) return "Could not reach the server. Check your connection and try again.";
  if (status === 401) return "Your session has expired. Please log in again.";
  if (status === 404) return "The resource was not found.";
  return `Unexpected error (HTTP ${status}).`;
};

 const request = async (path, { method = "GET", body, auth = true } = {})  => {
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const token = session.getToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch {
    // Sin conexión, CORS o timeout
    throw new ApiError(0, null);
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    // Token inválido o vencido en una ruta protegida
    if (response.status === 401 && auth && token) session.expire();
    throw new ApiError(response.status, data);
  }

  return data;
}

export const http = {
  get: (path, options) => request(path, { ...options, method: "GET" }),
  post: (path, body, options) => request(path, { ...options, method: "POST", body }),
  put: (path, body, options) => request(path, { ...options, method: "PUT", body }),
  patch: (path, body, options) => request(path, { ...options, method: "PATCH", body }),
  del: (path, options) => request(path, { ...options, method: "DELETE" }),
};
