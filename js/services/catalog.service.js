// Carga una sola vez los catálogos (estados y prioridades) para los select y las columnas.
// Si el backend no responde, usa los valores por defecto para que el modo invitado siga funcionando.

import { statusesService } from "./statuses.service.js";
import { prioritiesService } from "./priorities.service.js";

const DEFAULT_STATUSES = [
  { id: 1, label: "To-do 🔘", color: "secondary", sortOrder: 1 },
  { id: 2, label: "In progress 🟡", color: "warning", sortOrder: 2 },
  { id: 3, label: "Done ✅", color: "success", sortOrder: 3 },
  { id: 4, label: "Blocked 🚫", color: "danger", sortOrder: 4 },
];

const DEFAULT_PRIORITIES = [
  { id: 1, label: "Lower 🔘", color: "secondary" },
  { id: 2, label: "Medium 🟡", color: "warning" },
  { id: 3, label: "High ✅", color: "success" },
];

// Solo se aceptan nombres de color de Bootstrap (se usan dentro de clases CSS)
const safeColor = (color) => (/^[a-z-]+$/.test(color ?? "") ? color : "secondary");
const normalize = (list) => list.map((item) => ({ ...item, color: safeColor(item.color) }));

let loading = null;

export const catalogService = {
  statuses: DEFAULT_STATUSES,
  priorities: DEFAULT_PRIORITIES,
  loaded: false,

  load() {
    loading ??= Promise.all([statusesService.list(), prioritiesService.list()])
      .then(([statuses, priorities]) => {
        if (statuses?.length) this.statuses = normalize(statuses);
        if (priorities?.length) this.priorities = normalize(priorities);
        this.loaded = true;
      })
      .catch((error) => {
        console.warn("[catalog] Using default catalogs:", error.message);
      })
      .finally(() => {
        document.dispatchEvent(new CustomEvent("catalog:ready"));
      });
    return loading;
  },

  findStatus(id) {
    return this.statuses.find((status) => status.id === Number(id));
  },

  findPriority(id) {
    return this.priorities.find((priority) => priority.id === Number(id));
  },
};
