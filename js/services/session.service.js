// Guarda el token y los datos del usuario autenticado.
// Emite el evento "session:change" con detail.reason = "login" | "logout" | "expired".

const STORAGE_KEY = "tp_session";

const readSession = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    localStorage.removeItem(STORAGE_KEY);
    return null;
  }
};

// Lee la fecha de expiración (exp) del payload del JWT
const isTokenExpired = (token) => {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === "number" && Date.now() >= exp * 1000;
  } catch {
    return true;
  }
};

let current = readSession();

const emit = (reason) => {
  document.dispatchEvent(
    new CustomEvent("session:change", {
      detail: { reason, user: session.getUser() },
    }),
  );
};

const clear = () => {
  current = null;
  localStorage.removeItem(STORAGE_KEY);
};

export const session = {
  getToken() {
    return current?.token ?? null;
  },

  getUser() {
    if (!current) return null;
    const { userId, name, email, role } = current;
    return { userId, name, email, role };
  },

  isLoggedIn() {
    return Boolean(current?.token) && !isTokenExpired(current.token);
  },

  // true si había una sesión guardada pero el token ya venció
  hasExpiredSession() {
    return Boolean(current?.token) && isTokenExpired(current.token);
  },

  // Recibe la respuesta de /auth/login o /auth/register
  start(authResponse) {
    current = authResponse;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(authResponse));
    emit("login");
  },

  logout() {
    clear();
    emit("logout");
  },

  // Se llama cuando el backend responde 401 con un token guardado
  expire() {
    if (!current) return;
    clear();
    emit("expired");
  },
};
