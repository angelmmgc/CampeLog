import "../../components/icon.js";

class HomePage extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="public-hero">
        <div>
          <p class="public-eyebrow">Tu autocaravana, al día</p>
          <h1>Viajes, gastos y mantenimiento en un solo lugar</h1>
          <p class="public-lead">CamperLog es el cuaderno de bitácora digital de tu autocaravana: registra rutas por GPS, controla los gastos y no vuelvas a olvidar una revisión.</p>
          <div class="public-actions">
            <a class="btn btn-accent" href="#/registro">Crear cuenta gratis</a>
            <a class="btn btn-ghost" href="login.html">Ya tengo cuenta</a>
          </div>
        </div>
        <div class="public-stats">
          <div><strong>+3.900</strong><span>km registrados este año</span></div>
          <div><strong>14</strong><span>viajes documentados</span></div>
          <div><strong>100 %</strong><span>GPS propio, sin costes de API</span></div>
        </div>
      </div>

      <div class="public-features">
        <article class="card public-feature">
          <span class="ico"><cl-icon name="navigation"></cl-icon></span>
          <h3>Rutas por GPS</h3>
          <p>Inicia el viaje y CamperLog calcula los kilómetros sin que tengas que hacer nada.</p>
        </article>
        <article class="card public-feature">
          <span class="ico"><cl-icon name="wallet"></cl-icon></span>
          <h3>Gastos claros</h3>
          <p>Combustible, campings, peajes y comida, resumidos por viaje y por categoría.</p>
        </article>
        <article class="card public-feature">
          <span class="ico"><cl-icon name="wrench"></cl-icon></span>
          <h3>Mantenimiento al día</h3>
          <p>Revisiones por kilómetros o fecha con avisos antes de que sea tarde.</p>
        </article>
        <article class="card public-feature">
          <span class="ico"><cl-icon name="alert"></cl-icon></span>
          <h3>Averías documentadas</h3>
          <p>Guarda cada incidencia, el taller y el coste para tener el histórico completo.</p>
        </article>
      </div>

      <div class="public-teaser">
        <div>
          <h2>Todo tu camper, en una sola aplicación</h2>
          <p>La idea es sencilla: que disfrutes del viaje y que la aplicación se encargue del resto. CamperLog reúne la ficha del vehículo, la documentación, los viajes y los gastos para que siempre sepas cómo está tu autocaravana. Funciona como PWA y puede seguir registrando rutas sin conexión.</p>
        </div>
        <a class="text-link" href="#/acerca">Conocer el proyecto →</a>
      </div>

      <div class="public-cta">
        <div>
          <h2>¿Preparado para tu próximo viaje?</h2>
          <p>Crea tu cuenta y empieza a registrar la primera ruta.</p>
        </div>
        <a class="btn btn-accent" href="#/registro">Crear cuenta</a>
      </div>
    `;
  }
}

if (!customElements.get("home-page")) {
  customElements.define("home-page", HomePage);
}
