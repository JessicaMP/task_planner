// URLs del backend
const API_URLS = {
  local: "http://localhost:8080",
  production: "https://task-planner-backend-ba468.containers.snapdeploy.app",
};

// Cambia a "local" cuando estés corriendo el backend en tu máquina
const API_ENV = "production";

export const API_BASE_URL = API_URLS[API_ENV];

// Tiempo máximo de espera por petición (el servidor puede tardar en "despertar")
export const REQUEST_TIMEOUT_MS = 30000;
