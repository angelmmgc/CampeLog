# AGENTS.md — Guía para agentes de código (CamperLog)

Instrucciones para trabajar en este repositorio. Léelo completo antes de tocar nada.

> **Regla de oro:** el `README.md` documenta la *arquitectura objetivo*, no siempre el estado
> real del disco. Antes de asumir que un archivo existe, **verifícalo**. Las discrepancias
> conocidas están en [§9 Estado real vs. README](#9-estado-real-vs-readme).

---

## 1. Qué es CamperLog

Aplicación web full-stack para registrar y gestionar viajes, rutas GPS, gastos,
mantenimiento, averías y documentación de autocaravanas. Proyecto de **DAW / FCT**.

Evoluciona desde una maqueta frontend (`camperlogV4`) hacia un sistema completo:

| Capa | Tecnología | Estado |
| --- | --- | --- |
| Frontend | JavaScript vanilla (ES Modules + Web Components, light DOM) | **Funcional** (~6.400 líneas JS) |
| Backend | **PHP 8.6**, API REST, JWT propio HS256, PDO — **sin framework** | **Vacío** — decisión tomada, sin implementar |
| Base de datos | PostgreSQL 16 | **Esquema y seed listos** en `database/` |
| Documentación | Diagramas SVG en `docs/` | Parcial |

**No hay bundler, ni framework, ni dependencias de ejecución en el frontend.**
Eso es una decisión de arquitectura, no una carencia: no introducirlos.

---

## 2. Entorno y comandos

### 2.1 Requisitos previos

| Herramienta | Versión mínima | Estado en esta máquina |
| --- | --- | --- |
| PHP | **8.6** | ❌ `php: command not found` |
| Composer | 2.x | ❌ `composer: command not found` |
| PostgreSQL | 16 | ❌ `psql: command not found` |
| Node.js | ≥ 18 | ✅ `v18.19.1` |
| Python 3 | cualquiera | ✅ (servidor estático) |

> ⚠ **Verifica antes de prometer.** Si un comando necesita `php`, `composer` o `psql`,
> comprueba `php -v` / `composer -V` / `psql --version` **primero**. Hoy no están
> instalados: no finjas haber ejecutado nada con ellos.

Instalación en **Ubuntu 24.04 (Noble)** — ojo, los repos oficiales solo traen PHP 8.3,
hay que añadir el repositorio de PHP antes:

```bash
# 1. Repositorio oficial de PHP (sin este paso `apt install php8.6` FALLA)
sudo apt update && sudo apt install -y ca-certificates curl
sudo curl -sSL https://packages.sury.org/php/apt.gpg -o /etc/apt/trusted.gpg.d/sury-php.gpg
echo "deb https://packages.sury.org/php/ noble main" | sudo tee /etc/apt/sources.list.d/sury-php.list
sudo apt update

# 2. PHP 8.6 + extensiones que necesita el backend
sudo apt install -y php8.6-cli php8.6-pgsql php8.6-curl php8.6-mbstring php8.6-xml

# 3. Composer y PostgreSQL 16 (sí están en los repos oficiales)
sudo apt install -y composer postgresql

# 4. Verificación
php -v && composer -V && psql --version && node --version
```

Avisos importantes:

- **`ppa:ondrej/php` está congelado** y ya no recibe actualizaciones. Usar siempre
  `packages.sury.org/php` (es la misma mantención, migrada).
- **`sudo` pide contraseña: el agente NO puede instalar nada.** Estos comandos los
  ejecuta la persona, no la IA. El agente solo verifica después con `php -v`.
- Si el backend no conecta con la BD, revisar `php -m` y confirmar que `pdo_pgsql`
  está cargado.
- Verificación final esperada: `php -v` → **PHP 8.6.x**.

### 2.2 Contingencia de despliegue

PHP 8.6 se liberó el **19 de noviembre de 2026** y es la rama con la ventana de
seguridad más larga:

| Rama | Soporte activo | Soporte de seguridad |
| --- | --- | --- |
| **8.6** | 31 dic 2028 | **31 dic 2030** |
| 8.5 | 31 dic 2027 | 31 dic 2029 |
| 8.4 | 31 dic 2026 | 31 dic 2028 |

Si el hosting del proyecto (instituto, FP o proveedor) **aún no ofrece 8.6**, el plan B
es **PHP 8.4** — el mínimo con soporte activo. No bajar de 8.4 nunca: 8.3 ya está en
solo-fixes de seguridad y 8.2 caduca el 31 de diciembre de 2026.

### 2.3 Comandos

```bash
# ── Frontend (servidor estático obligatorio: no funciona con file://) ──
cd frontend
python3 -m http.server 8000
# → http://localhost:8000/  |  /login.html  |  /app.html

# ── Frontend: pruebas (README las documenta, aún NO existen — ver §9) ──
cd frontend && node tests/run.mjs

# ── Base de datos (requiere PostgreSQL 16 + permisos de administrador) ──
psql -U postgres -f database/camperlog_bd.sql        # ⚠ DROP SCHEMA CASCADE
psql -U postgres -d camperlog -f database/camperlog_datos.sql

# ── Backend (cuando exista — hoy solo hay 2 archivos vacíos) ──
cd backend && composer install
cd backend && php -S localhost:8080 -t public        # servidor de desarrollo
```

No hay comandos de build. No hay `npm install` en runtime.

---

## 3. Estructura real del repositorio

```text
camperlog/
├── AGENTS.md                  # Este archivo
├── README.md                  # Documentación de arquitectura (objetivo)
├── .gitignore                 # Ignora .env, vendor/, node_modules/, *.log
├── database/
│   ├── camperlog_bd.sql       # ✅ Esquema PostgreSQL 16 (13 tablas, 12 FK)
│   ├── camperlog_datos.sql    # ✅ Datos semilla (roles, permisos, demo)
│   ├── schema.sql             # ⚠ Vacío (placeholder)
│   ├── seed.sql               # ⚠ Vacío (placeholder)
│   └── migrations.sql         # ⚠ Vacío (placeholder)
├── backend/
│   ├── composer.json          # ⚠ Vacío (0 bytes)
│   └── public/index.php       # ⚠ Vacío (0 bytes)
├── frontend/
│   ├── index.html             # Web pública: portada, Acerca de, Registro
│   ├── login.html             # Acceso independiente
│   ├── app.html               # Aplicación privada protegida
│   ├── sw.js                  # ⚠ Vacío (0 bytes)
│   ├── assets/icons.svg       # Sprite de iconos
│   ├── css/                   # tokens, base, components, public, auth, app
│   ├── js/
│   │   ├── main-public.js     # Entrada pública
│   │   ├── main-login.js      # Entrada de acceso
│   │   ├── main-app.js        # Entrada privada + rutas protegidas
│   │   ├── core/              # Lógica pura (sin DOM): format, trips, expenses…
│   │   ├── layaout/           # ⚠ Typo real del disco ("layaout", no "layout")
│   │   ├── components/        # Web Components genéricos y de dominio
│   │   └── pages/             # Páginas (public/, auth/, app/)
│   │   └── data/              # ❌ NO EXISTE — ver §9
│   └── tests/                 # ❌ NO EXISTE — ver §9
└── docs/                      # 3 diagramas SVG (ER, casos de uso)
```

---

## 4. Contrato de la API REST

Contrato **independiente del stack**: define URLs y JSON, no cómo se implementa.
Es la referencia única al construir el backend y al conectar `frontend/js/core/http.js`.

### 4.1 Convención de rutas

- Prefijo fijo: **`/api`**. Recursos en **plural**, en inglés: `/api/trips`, `/api/expenses`.
- Sin verbos en la URL salvo acciones explícitas: `POST /api/trips/{id}/finalize`.
- Identificadores numéricos en la BD; el frontend puede usar ids de string en modo maqueta.
- Filtrado por query string: `GET /api/expenses?tripId=12`.

### 4.2 Formato de respuesta

```jsonc
// Éxito (200 / 201 / 204)
{ "data": [ … ] }        // colección
{ "data": { … } }        // objeto único
// 204 → cuerpo vacío

// Error (400 / 401 / 403 / 404 / 409 / 500)
{
  "error": {
    "code": "VALIDATION_ERROR",     // SCREAMING_SNAKE_CASE
    "message": "El correo ya existe.", // legible para el usuario, en español
    "fields": { "email": "Correo ya registrado." }  // opcional, por campo
  }
}
```

| Status | Código | Cuándo |
| --- | --- | --- |
| 400 | `VALIDATION_ERROR` | Falta un campo o no cumple el CHECK de la BD |
| 401 | `UNAUTHENTICATED` | Sin token o token expirado |
| 403 | `FORBIDDEN` | Token válido pero el rol no tiene el permiso |
| 404 | `NOT_FOUND` | Recurso inexistente o de otro usuario |
| 405 | `METHOD_NOT_ALLOWED` | La ruta existe pero no admite ese método HTTP |
| 409 | `CONFLICT` | Violación de unicidad (email, matrícula) |
| 500 | `INTERNAL_ERROR` | Fallo inesperado — **sin filtrar stack trace al cliente** |

### 4.3 Autenticación (JWT)

- `POST /api/auth/login` con `{ email, password }` → `{ data: { token, user } }`.
- Peticiones autenticadas: cabecera `Authorization: Bearer <token>`.
- `GET /api/auth/me` → usuario del token (valida la sesión).
- **Logout es del cliente**: se descarta el token. No hay endpoint de invalidación.
- El token lleva `sub` (id de usuario) y `rol`. **Nunca** la contraseña.
- Contraseñas: `password_hash()` de PHP (bcrypt/argon2). **Nunca** en texto plano,
  nunca en logs, nunca en respuestas.

### 4.4 Recursos y mapeo con el frontend

Tabla derivada de las **30 funciones** que el frontend ya importa de
`js/data/services.js` (11 archivos). El backend debe cubrir exactamente esto:

| Recurso | Endpoints | Servicios frontend |
| --- | --- | --- |
| **auth** | `POST /auth/login` · `GET /auth/me` | `findUserByEmail`, `login` |
| **users** | `GET /users` · `POST /users` · `PATCH /users/{id}` · `DELETE /users/{id}` | `createUser`, `updateUser`, `deleteUser`, `findUserByEmail`, `getAdminData` |
| **trips** | `GET /trips` · `POST /trips` · `GET /trips/{id}` · `PATCH /trips/{id}` · `DELETE /trips/{id}` · `POST /trips/{id}/finalize` | `getTrips`, `createTrip`, `getTripDetail`, `updateTrip`, `deleteTrip`, `finalizeTrip` |
| **routes** | `POST /trips/{id}/routes` · `DELETE /trips/{id}/routes/{rid}` | `addRoute`, `deleteRoute` |
| **expenses** | `GET /expenses` · `POST /expenses` · `PATCH /expenses/{id}` · `DELETE /expenses/{id}` · `GET /expenses/categories` | `getExpenses`, `addExpense`, `updateExpense`, `deleteExpense`, `getExpenseCategories` |
| **maintenance** | `GET /maintenance` · `POST /maintenance` · `PATCH /maintenance/{id}` · `DELETE /maintenance/{id}` | `getMaintenance`, `addMaintenance`, `updateMaintenance`, `deleteMaintenance`, `setMaintenanceEstado` |
| **breakdowns** | `GET /breakdowns` · `POST /breakdowns` · `PATCH /breakdowns/{id}` · `DELETE /breakdowns/{id}` | `getBreakdowns`, `addBreakdown`, `updateBreakdown`, `deleteBreakdown`, `setBreakdownEstado` |
| **vehicle** | `GET /vehicle` · `PATCH /vehicle` | `getVehicle`, `updateVehicle` |
| **documents** | `GET /vehicle/documents` · `POST /vehicle/documents` · `PATCH /vehicle/documents/{id}` · `DELETE /vehicle/documents/{id}` | `getDocuments`, `addDocument`, `updateDocument`, `deleteDocument` |
| **dashboard** | `GET /dashboard` · `GET /dashboard/alerts` · `GET /trips?recent=1` | `getDashboard`, `getAlerts`, `getRecentTrips` |
| **incidencias** | `GET /incidencias` · `POST /incidencias` · `PATCH /incidencias/{id}` | `createTicket`, `updateTicket` |

Notas:

- `setMaintenanceEstado` / `setBreakdownEstado` se resuelven con `PATCH {id}`
  enviando solo `{ estado }` — no hace falta endpoint aparte.
- **Naming `incidencias` vs `tickets`:** la BD usa `incidencias` (fuente de verdad ya
  construida) y el frontend llama a estas entidades *tickets*. **Se usa
  `/api/incidencias`** y `services.js` hace de traductor. No renombrar la tabla.
- `getExpenseCategories` es una lista cerrada y estática: puede resolverse en el
  cliente desde `core/expenses.js` sin petición de red.

---

## 5. Backend (PHP 8.6)

### 5.1 Fijado — no se discute

- **PHP 8.6** como mínimo (`composer.json`: `"php": ">=8.6"`).
- **PDO** con PostgreSQL como única vía de acceso a datos. Sin ORM.
- **JWT propio (HS256)**, implementado con `hash_hmac()` + `base64url` de PHP.
  **Sin librerías externas.** Está prohibido implementar otros algoritmos
  (`none`, `RS256`, `ES256`): exponen a *algorithm confusion*. Token via
  cabecera `Authorization`, nunca en query string.
- **PSR-12** de formato, **tipos en todas las firmas** (parámetros y retorno).
- Sin variables globales, sin `function` sin tipo, sin `include` con rutas relativas
  frágiles: autoload de Composer siempre.
- El frontend no habla con la BD: **solo con la API**.

### 5.2 Decisión: sin framework ✅

**Cerrado: Opción A — PHP 8.6 sin framework.** Se construye el router, el manejo de
errores y el middleware a mano, sobre las capas de §5.3.

Justificación (para la memoria FCT):

- **Coherencia total** con la filosofía del proyecto: el frontend ya es vanilla sin
  bundler ni dependencias; el backend sigue el mismo criterio.
- **Se explica capa a capa** en la memoria — cada archivo tiene un porqué, no hay
  caja negra de un framework.
- **Dependencias mínimas**: el único requisito de runtime es PHP 8.6 + `pdo_pgsql`.
- El README ya describía esta estructura (`Config`, `Auth`, `Middleware`,
  `Controllers`, `Services`, `Repositories`), así que no hay que reescribirlo.

Tabla comparativa conservada como referencia histórica de la decisión:

| | **Opción A — sin framework** | **Opción B — Slim / Laravel** |
| --- | --- | --- |
| Enfoque | Router propio en `public/index.php` + capas a mano | Estructura y router del framework |
| Coherencia | ✅ Idéntica a la filosofía "sin dependencias" del frontend | ⚠ Añade dependencias pesadas |
| Curva | Hay que escribir router, middleware y error handling | Arranque inmediato |
| Memoria FCT | ✅ Arquitectura propia, se explica capa a capa | Exige justificar por qué se usa |
| Mantenibilidad | Depende del orden que pongamos nosotros | Estándar de la industria |

> **Decisión tomada: Opción A.** Si en el futuro se replantea y se elige B, hay que
> actualizar §5.3, §10 y el README de forma simultánea para no romper la consistencia.

### 5.3 Capas

```
public/index.php        → Front controller: enruta y devuelve JSON
src/Core/               → Router, Request, Response, HttpException (andamio HTTP)
src/Config/             → Carga .env, constantes de conexión, sin lógica
src/Middleware/         → Auth JWT, roles/permisos, CORS, errores
src/Controllers/        → Valida la petición, llama al Service, formatea la respuesta
src/Services/           → Reglas de negocio (estados, cálculos, transiciones)
src/Repositories/       → Consultas PDO. Único sitio con SQL.
src/Auth/               → Emisión y verificación de JWT, hashing de contraseñas
tests/                  → Pruebas de Services y Repositories
```

Reglas de dependencia: **Controller → Service → Repository**. Nunca al revés.
Un Repository no conoce HTTP. Un Controller no escribe SQL.

`Core/` es el andamio HTTP compartido: **no conoce el dominio ni escribe SQL**.
Solo enruta, lee la petición, formatea la respuesta y traduce excepciones al
formato de errores de §4.2.

### 5.4 Convenciones PHP

- Namespaces PSR-4: `CamperLog\Controllers\TripController` → `src/Controllers/TripController.php`.
- Cada recurso: un Controller, un Service, un Repository. Sin excepciones.
- Los errores de negocio se lanzan como excepciones tipadas y las traduce el
  middleware de errores al formato `{ error: … }` de §4.2.
- Las respuestas salen por un único punto: `Response::send()`, `Response::data()`
  y `Response::error()`. Ninguna otra función puede enviar cabeceras ni echo JSON.
- Fechas en la BD: `DATE` / `TIMESTAMPTZ`; en la API: ISO 8601 (`YYYY-MM-DD`).
- Importes: `NUMERIC` en la BD, **número** en JSON (nunca string con coma).
- Idioma: identificadores en inglés, textos de error y comentarios en español.

---

## 6. Convenciones del frontend

### 6.1 Componentes (Web Components con light DOM)

- Clase `extends HTMLElement`, con `connectedCallback()` → `this.render()`.
- Atributos observados vía `static observedAttributes` + `attributeChangedCallback`.
- Registro **protegido** y con prefijo `cl-` para los genéricos:

  ```js
  if (!customElements.get("cl-kpi")) {
    customElements.define("cl-kpi", ClKpi);
  }
  ```

- **Light DOM, nunca Shadow DOM**: comparten las variables y capas CSS globales.
- Contenido de usuario en template literals → **siempre** `escapeHtml()` de `core/format.js`.

### 6.2 Páginas

- Custom elements sin prefijo: `trips-page`, `dashboard-page`, etc.
- Registradas en las rutas de `main-*.js` con carga **diferida**:

  ```js
  "/viajes": {
    tag: "trips-page",
    title: "Viajes",
    load: () => import("./pages/app/trips-page.js"),
  },
  ```

- El router (`core/router.js`) entrega `params` y `path`. Soporta `"/viajes/:id"`.

### 6.3 Capa de servicios — frontera obligatoria

**Las páginas solo importan `js/data/services.js`.** Nunca tocan `localStorage`
directamente ni hacen `fetch`. Permite sustituir mocks por la API (§4) **sin reescribir
páginas**. El contrato de funciones está en §4.4.

### 6.4 Lógica pura en `core/`

Todo lo que no necesita DOM vive en `frontend/js/core/` y debe ser **función pura,
testeable y sin estado global** (salvo `route-tracker.js`):

- `format.js` — formatos es-ES, fechas, `euro()`, `escapeHtml()`, `todayIso()`.
- `trips.js` — estados derivados (`Planificado` / `En curso` / `Finalizado`), agrupación por día.
- `expenses.js` — 6 categorías fijas, sumas y agrupaciones.
- `maintenance.js`, `breakdowns.js`, `documents.js` — estados, orden, alertas.
- `geo.js` — fórmula de Haversine.
- `http.js` — cliente HTTP (`API_BASE = "/api"`), listo para el contrato de §4.
- `auth.js` — sesión, login, guard de rutas.

### 6.5 CSS por capas

Orden fijo en `tokens.css`:

```css
@layer tokens, base, components, layout, pages, utilities;
```

- Tokens (colores `oklch`, radios, tipografías) **solo** en `tokens.css`.
- No romper el orden de capas ni subir especificidad para "ganar".
- Cada HTML carga únicamente los CSS que necesita.

### 6.6 Idioma

- **Identificadores en inglés** (`getTrips`, `addExpense`, `tripStatus`).
- **Textos de UI, comentarios y documentación en español.**
- Almacén `localStorage` con prefijo `camperlog.`: `camperlog.session`,
  `camperlog.pendingUser` (los datos de negocio se migrarán a la API).

---

## 7. Base de datos

`database/camperlog_bd.sql` crea la BD `camperlog`, el esquema homónimo y **13 tablas**:

```text
roles · permisos · rol_permisos          # Catálogo y RBAC (10 permisos, 17 asignaciones)
usuarios · vehiculos                     # Identidad y vehículo
viajes · rutas · posiciones_gps          # Núcleo del viaje
gastos · mantenimientos · averias        # Operación
documentos · incidencias                 # Documentación y soporte
```

Puntos a respetar:

- **Nombres de tabla en inglés** (`usuarios`, `viajes`…), alineados con la maqueta.
- Los estados usan `CHECK` con valores **exactos** en español (`'Pendiente' | 'Hecho'`,
  `'Abierta' | 'Reparada'`, `'Abierta' | 'En curso' | 'Resuelta'`…). No cambiarlos sin
  actualizar también frontend, seed y API.
- Categorías de gasto cerradas: `Combustible, Camping, Peajes, Comida, Supermercado, Otros`.
- Roles: `administrador`, `usuario`, `visitante` (ids 1-3).
- Scripts con `\set ON_ERROR_STOP on` → son de **psql**, no de un cliente gráfico.
- `camperlog_bd.sql` hace `DROP SCHEMA IF EXISTS … CASCADE`: **destruye datos**.
  Solo en desarrollo local, nunca contra una BD con datos reales.
- `password_hash` vive en `usuarios.password_hash` (TEXT). El seed puede traer hashes
  de desarrollo, jamás contraseñas en claro.

---

## 8. Reglas duras

1. **No inventar estructura.** Si el README describe algo que no existe, créalo
   siguiendo el patrón existente o no lo toques; nunca asumas su existencia.
2. **Nada de frameworks ni bundlers en el frontend.** Si necesitas una utilidad,
   escríbela en `core/`.
3. **Respetar la frontera de servicios**: ninguna página importa `localStorage`
   ni `fetch` directamente.
4. **Light DOM**, nunca Shadow DOM.
5. **Escapar siempre** el contenido de usuario con `escapeHtml()`.
6. **PHP 8.6 como mínimo.** No usar sintaxis deprecada ni bajar la versión en
   `composer.json`.
7. **`.env` y secretos nunca se suben** al repositorio (`.gitignore` ya los cubre).
   Las contraseñas de roles de `camperlog_bd.sql` son de desarrollo local.
8. **Nunca exponer**: stack traces, hashes de contraseña, tokens internos ni SQL
   crudo en una respuesta de la API.
9. **No romper los CHECK de la BD** ni cambiar valores de estado/categoría en un solo
   lado. Cualquier cambio de dominio se hace en las tres capas: **SQL + `core/` + UI/API**.
10. **Ids estables**: editar un viaje nunca cambia su `id` (rutas y gastos quedan vinculados).
11. **Migraciones versionadas**: si cambias la forma de un almacén, incrementa su
    `version` y migra como ya se hace con `camperlog.trips` (v1 → v2).
12. **Commit messages en español**, cortos y descriptivos
    (`añadimos README.md`, `se añaden archivos al frontend`).
13. **Verificar antes de afirmar**: ante la duda sobre un archivo, `ls`/`grep` primero.
14. **No prometer ejecución imposible**: si `php`/`composer`/`psql` no están
    instalados, dilo en vez de simular el resultado.

---

## 9. Estado real vs. README ⚠

Diferencias verificadas sobre el disco. **No documentar como existentes lo que sigue aquí:**

| Elemento | README dice | Realidad |
| --- | --- | --- |
| `frontend/js/data/services.js` | Capa de servicios activa | **No existe** — pero 11 módulos lo importan → el frontend está **roto** |
| `frontend/js/data/mock.js` | Datos de ejemplo | **No existe** |
| `frontend/tests/run.mjs` | `node tests/run.mjs` funciona | **No existe** `frontend/tests/` |
| `frontend/package.json` | Listado en estructura | **No existe** |
| `backend/src/` (Config, Auth, Controllers…) | API implementada | **No existe**; `composer.json` e `index.php` tienen 0 bytes |
| `database/schema.sql`, `seed.sql` | Esquema y seed | **0 bytes**; el real es `camperlog_bd.sql` / `camperlog_datos.sql` |
| `.env.example` | Plantilla de entorno | **No existe** |
| `frontend/js/layout/` | Carpeta `layout` | El disco dice **`layaout/`** (typo) |
| `main-app.js` | Carga el shell privado | Importa `"layout/…"` **sin `./`** y la carpeta se llama `layaout` → **roto** |
| `frontend/sw.js` | — | **0 bytes** |
| `database/*.sql:Zone.Identifier` | — | Basura de Windows; no debería versionarse |

> Esta tabla es **viva**: actualízala cuando cierres cada hueco. El objetivo es
> vaciarla, no conservarla.

**Implicación:** el punto de partida real es reconstruir `js/data/services.js`
(+ `mock.js`) y corregir los imports de `main-app.js`. Todo lo demás del frontend
está escrito y es coherente. El backend empieza de cero.

---

## 10. Orden de trabajo sugerido

### Fase 1 — Backend (prioridad actual)

1. **Montar el esqueleto**: `composer.json` (PHP ≥8.6, autoload PSR-4),
   `public/index.php` como front controller, `src/Core/` y `src/Config/`.
   *La decisión de framework ya está tomada: sin framework (§5.2).*
2. **Capa de datos**: `Repositories` sobre `database/camperlog_bd.sql`, con PDO
   y manejo de errores al formato §4.2.
3. **Autenticación**: `src/Auth/` con **JWT propio HS256** (§5.1) +
   `password_hash()`, y `Middleware` de identificación/roles.
4. **Endpoints del contrato §4.4**, recurso a recurso, en este orden:
   `auth` → `users` → `vehicle`/`documents` → `trips`/`routes` → `expenses` →
   `maintenance`/`breakdowns` → `dashboard` → `incidencias`.
5. **Tests** en `backend/tests/` para Services y Repositories.
6. **Conectar el frontend**: sustituir mocks por `core/http.js` contra `/api`
   **sin tocar páginas**.

### Fase 2 — Deuda del frontend

7. Crear `js/data/services.js` + `js/data/mock.js` con el contrato de §4.4.
8. Corregir `main-app.js` (`./layaout/…`) o renombrar `layaout/` → `layout/`.
9. Crear `frontend/tests/run.mjs` (Node sin dependencias).
10. `.env.example`, contenido de `sw.js`, borrar `*:Zone.Identifier` y placeholders vacíos.

---

## 11. Contexto FCT

Proyecto académico (Formación en Centros de Trabajo). Se valora:

- Arquitectura limpia y separación de capas por encima de la cantidad de features.
- Código legible, comentado en español y consistente con lo existente.
- Commit histórico ordenado y mensajes descriptivos.
- Que la memoria y los diagramas de `docs/` coincidan con lo implementado.
- Decisiones técnicas **justificadas**: por qué PHP 8.6, por qué PDO, por qué
  JWT, por qué una capa de servicios. Una elección sin motivar pierde puntos.

Ante conflicto entre "implementar rápido" y "mantener la arquitectura", **gana la
arquitectura**: es literalmente el contenido que se evalúa en la memoria del proyecto.
