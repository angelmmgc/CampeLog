
import "./layaout/public-footer.js";
import "./layaout/public-nav.js";
import { createRouter } from "./core/router.js";

const outlet = document.querySelector("#outlet");

createRouter({
  outlet,
  fallback: "/",
  routes: {
    "/": {
      tag: "home-page",
      title: "Inicio",
      load: () => import("./pages/public/home-page.js"),
    },
    "/acerca": {
      tag: "about-page",
      title: "Acerca de",
      load: () => import("./pages/public/about-page.js"),
    },
    "/registro": {
      tag: "register-page",
      title: "Crear cuenta",
      load: () => import("./pages/public/register-page.js"),
    },
  },
});
