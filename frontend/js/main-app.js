import "layout/app-sidebar.js";
import "layout/mobile-nav.js";
import { guardAdminRoute, homePath, requireAuth } from "./core/auth.js";
import { createRouter } from "./core/router.js";

if (requireAuth("login.html")) {
  const outlet = document.querySelector("#outlet");

  createRouter({
    outlet,
    fallback: homePath(),
    routes: {
      "/inicio": {
        tag: "dashboard-page",
        title: "Inicio",
        load: () => import("./pages/app/dashboard-page.js"),
        guard: guardAdminRoute,
      },
      "/viajes": {
        tag: "trips-page",
        title: "Viajes",
        load: () => import("./pages/app/trips-page.js"),
      },
      "/viajes/:id": {
        tag: "trip-detail-page",
        title: "Viaje",
        load: () => import("./pages/app/trip-detail-page.js"),
      },
      "/gastos": {
        tag: "expenses-page",
        title: "Gastos",
        load: () => import("./pages/app/expenses-page.js"),
      },
      "/mantenimiento": {
        tag: "maintenance-page",
        title: "Mantenimiento",
        load: () => import("./pages/app/maintenance-page.js"),
      },
      "/averias": {
        tag: "breakdowns-page",
        title: "Averías",
        load: () => import("./pages/app/breakdowns-page.js"),
      },
      "/vehiculo": {
        tag: "vehicle-page",
        title: "Mi autocaravana",
        load: () => import("./pages/app/vehicle-page.js"),
      },
      "/admin": {
        tag: "admin-page",
        title: "Administración",
        load: () => import("./pages/app/admin-page.js"),
        guard: guardAdminRoute,
      },
      "/perfil": {
        tag: "profile-page",
        title: "Perfil",
        load: () => import("./pages/app/profile-page.js"),
      },
    },
  });
}
