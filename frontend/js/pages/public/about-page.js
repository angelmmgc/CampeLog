import "../../components/icon.js";

class AboutPage extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <header class="public-head">
        <p class="small muted">Sobre el proyecto</p>
        <h1>Acerca de CamperLog</h1>
        <p class="public-lead">CamperLog nace de una necesidad real: tener en un único sitio todo lo que implica viajar y mantener una autocaravana, sin depender de hojas de cálculo ni de notas dispersas.</p>
      </header>

      <div class="about-grid">
        <article class="card about-card">
          <span class="ico"><cl-icon name="truck"></cl-icon></span>
          <h3>Qué es</h3>
          <p>Una aplicación web tipo PWA para gestionar los viajes, los gastos, el mantenimiento y las averías de tu autocaravana.</p>
        </article>
        <article class="card about-card">
          <span class="ico"><cl-icon name="navigation"></cl-icon></span>
          <h3>Cómo funciona</h3>
          <p>Pulsas iniciar viaje, la aplicación registra tu posición por GPS y calcula los kilómetros al finalizar mediante la fórmula de Haversine.</p>
        </article>
        <article class="card about-card">
          <span class="ico"><cl-icon name="shield"></cl-icon></span>
          <h3>Por qué es diferente</h3>
          <p>El seguimiento GPS es propio: no usa APIs de pago, funciona sin conexión y no necesita que introduzcas los kilómetros a mano.</p>
        </article>
      </div>

      <div class="about-panel">
        <h2>Pensada para el día a día y para la carretera</h2>
        <p>Desde la ficha técnica y la documentación hasta el último repostaje, todo queda conectado. Así puedes saber cuánto cuesta cada viaje, cuándo toca la próxima revisión y qué averías has tenido, estés donde estés.</p>
      </div>

      <div class="card about-author">
        <span class="ico"><cl-icon name="pin"></cl-icon></span>
        <div>
          <h3>Proyecto</h3>
          <p>CamperLog es un proyecto académico de desarrollo web. Diseño y desarrollo: Ángel Martín. Esta versión es una maqueta navegable con datos de ejemplo.</p>
        </div>
      </div>
    `;
  }
}

if (!customElements.get("about-page")) {
  customElements.define("about-page", AboutPage);
}
