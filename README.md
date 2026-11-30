# Task Planner

### Backlog:

https://github.com/users/JessicaMP/projects/3/views/2

### Inspiration Figma: 
https://www.figma.com/design/bZfWnOuPIvJ90Y8Qwrd4DB/Task-Planner?node-id=0-1&t=UQm0HmuVa4xaNUbs-1

### Backend

API REST: https://github.com/JessicaMP/task_planner_backend

La URL del API se configura en `js/config.js` (`API_ENV = "production"` o `"local"`).

- **Invitado:** las tareas se guardan en `localStorage` (solo en este navegador).
- **Con sesión:** las tareas se guardan en el backend. Al iniciar sesión se ofrece importar las tareas de invitado.

### Estructura

```
js/
├── config.js                   # URL del API
├── script.js                   # Punto de entrada
└── services/
    ├── http-client.js          # fetch reutilizable (get/post/put/patch/del)
    ├── auth.service.js         # /auth/register, /auth/login
    ├── tasks.service.js        # /api/tasks
    ├── local-tasks.service.js  # tareas de invitado (localStorage)
    ├── statuses.service.js     # /api/statuses
    ├── priorities.service.js   # /api/priorities
    ├── catalog.service.js      # caché de estados y prioridades
    ├── session.service.js      # token y usuario
    └── task.mapper.js          # frontend ⇄ TaskDTO
components/
├── app-header.js               # Header responsive con menú de usuario
├── auth/auth-modal.js          # Login / registro / importar tareas
├── guest-guard.js              # Recordatorios para invitados
├── task-manager.js             # Estado y render del tablero
├── task-card.js                # Tarjeta de tarea
├── toast.js                    # Notificaciones
└── Task/                       # Formulario de tareas y validaciones
```

### Author:

- Jessica Manturano