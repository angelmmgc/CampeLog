import "../../components/domain/document-card.js";
import "../../components/domain/vehicle-facts.js";
import "../../components/field.js";
import "../../components/icon.js";
import {
  documentFormError,
  documentFormFields,
  fillDocumentForm,
  readDocumentForm,
} from "../../components/domain/document-form.js";
import {
  fillVehicleForm,
  readVehicleForm,
  vehicleFormError,
  vehicleFormFields,
} from "../../components/domain/vehicle-form.js";
import { showToast } from "../../components/toast.js";
import { vehicleFacts } from "../../core/vehicle.js";
import {
  addDocument,
  deleteDocument,
  getDocuments,
  getVehicle,
  updateDocument,
  updateVehicle,
} from "../../data/services.js";

class VehiclePage extends HTMLElement {
  async connectedCallback() {
    this._editingDocumentId = null;
    this.innerHTML = '<p class="empty">Cargando ficha del vehículo…</p>';

    const [vehicle, documents] = await Promise.all([
      getVehicle(),
      getDocuments(),
    ]);
    if (!this.isConnected) return;

    this._vehicle = vehicle;
    this._documents = documents;
    this.render();
  }

  render() {
    this.innerHTML = `
      <header class="trips-head">
        <div>
          <p class="small muted">Ficha del vehículo</p>
          <h2>Mi autocaravana</h2>
        </div>
        <button class="btn btn-accent" id="vehicle-edit">
          <cl-icon name="edit"></cl-icon>
          Editar ficha
        </button>
      </header>

      <div class="grid-2">
        <div class="stack">
          <h3>Datos del vehículo</h3>
          <cl-vehicle-facts></cl-vehicle-facts>
        </div>
        <div class="stack">
          <div class="section-heading">
            <h3>Documentación</h3>
            <button
              class="btn btn-outline"
              id="doc-new"
              type="button"
              aria-label="Añadir documento">
              <cl-icon name="plus"></cl-icon>
              Añadir
            </button>
          </div>
          <div class="doc-list" id="doc-list"></div>
          <p class="empty" id="doc-empty" hidden></p>
        </div>
      </div>

      <dialog class="dialog dialog-wide" id="vehicle-dialog">
        <form class="dialog-body" id="vehicle-form">
          <h3>Editar ficha del vehículo</h3>
          ${vehicleFormFields(this._vehicle)}
          <p class="form-error" id="vehicle-error" role="alert" hidden></p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-outline" data-vehicle-close>Cancelar</button>
            <button type="submit" class="btn btn-primary" id="vehicle-submit">Guardar ficha</button>
          </div>
        </form>
      </dialog>

      <dialog class="dialog" id="document-dialog">
        <form class="dialog-body" id="document-form">
          <h3 id="document-dialog-title">Añadir documento</h3>
          ${documentFormFields()}
          <p class="form-error" id="document-error" role="alert" hidden></p>
          <div class="dialog-actions">
            <button type="button" class="btn btn-outline" data-document-close>Cancelar</button>
            <button type="submit" class="btn btn-primary" id="document-submit">Añadir documento</button>
          </div>
        </form>
      </dialog>
    `;

    this.paintVehicle();
    this.paintDocuments();
    this.bindEvents();
  }

  paintVehicle() {
    const facts = this.querySelector("cl-vehicle-facts");
    if (facts) facts.vehicle = vehicleFacts(this._vehicle);
  }

  paintDocuments() {
    const list = this.querySelector("#doc-list");
    const empty = this.querySelector("#doc-empty");
    if (!list || !empty) return;

    list.replaceChildren();

    if (!this._documents.length) {
      empty.textContent =
        "Todavía no hay documentos. Añade la ITV, el seguro o cualquier otro documento con vencimiento.";
      empty.hidden = false;
      return;
    }

    empty.hidden = true;

    this._documents.forEach((entry) => {
      const card = document.createElement("cl-document-card");
      card.document = entry;
      list.append(card);
    });
  }

  bindEvents() {
    const vehicleDialog = this.querySelector("#vehicle-dialog");
    const vehicleForm = this.querySelector("#vehicle-form");
    const documentDialog = this.querySelector("#document-dialog");
    const documentForm = this.querySelector("#document-form");

    this.querySelector("#vehicle-edit").addEventListener("click", () => {
      this.openVehicleDialog();
    });

    this.querySelector("#doc-new").addEventListener("click", () => {
      this.openDocumentDialog();
    });

    this.querySelector("[data-vehicle-close]").addEventListener("click", () => {
      vehicleDialog.close();
    });

    this.querySelector("[data-document-close]").addEventListener("click", () => {
      documentDialog.close();
    });

    vehicleDialog.addEventListener("click", (event) => {
      if (event.target === vehicleDialog) vehicleDialog.close();
    });

    documentDialog.addEventListener("click", (event) => {
      if (event.target === documentDialog) documentDialog.close();
    });

    documentDialog.addEventListener("close", () => {
      this._editingDocumentId = null;
    });

    vehicleForm.addEventListener("submit", (event) => {
      this.saveVehicle(event);
    });

    documentForm.addEventListener("submit", (event) => {
      this.saveDocument(event);
    });

    this.querySelector("#doc-list").addEventListener("click", (event) => {
      const edit = event.target.closest("[data-document-edit]");
      if (edit) {
        const item = this._documents.find(
          (entry) => entry.id === edit.dataset.documentEdit
        );
        if (item) this.openDocumentDialog(item);
        return;
      }

      const remove = event.target.closest("[data-document-delete]");
      if (remove) this.removeDocument(remove.dataset.documentDelete);
    });
  }

  openVehicleDialog() {
    const dialog = this.querySelector("#vehicle-dialog");
    const form = this.querySelector("#vehicle-form");
    const submit = this.querySelector("#vehicle-submit");
    const error = this.querySelector("#vehicle-error");

    fillVehicleForm(form, this._vehicle);
    if (submit) submit.disabled = false;
    if (error) error.hidden = true;

    dialog.showModal();
    form.querySelector('[name="brand"]')?.focus();
  }

  async saveVehicle(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const dialog = this.querySelector("#vehicle-dialog");
    const submit = this.querySelector("#vehicle-submit");
    const error = this.querySelector("#vehicle-error");
    const values = readVehicleForm(form);
    const validation = vehicleFormError(values);

    if (validation) {
      error.textContent = validation;
      error.hidden = false;
      return;
    }

    error.hidden = true;
    if (submit) submit.disabled = true;

    try {
      this._vehicle = await updateVehicle(values);
      if (!this.isConnected) return;

      dialog.close();
      this.paintVehicle();
      showToast("Ficha del vehículo actualizada");
    } catch (exception) {
      if (error) {
        error.textContent =
          exception.message || "No se pudo guardar la ficha del vehículo.";
        error.hidden = false;
      }
      if (submit) submit.disabled = false;
    }
  }

  openDocumentDialog(item = null) {
    const dialog = this.querySelector("#document-dialog");
    const form = this.querySelector("#document-form");
    const title = this.querySelector("#document-dialog-title");
    const submit = this.querySelector("#document-submit");
    const error = this.querySelector("#document-error");

    this._editingDocumentId = item?.id ?? null;
    fillDocumentForm(form, item);

    if (title) {
      title.textContent = item ? "Editar documento" : "Añadir documento";
    }
    if (submit) {
      submit.textContent = item ? "Guardar cambios" : "Añadir documento";
      submit.disabled = false;
    }
    if (error) error.hidden = true;

    dialog.showModal();
    form.querySelector('[name="nombre"]')?.focus();
  }

  async saveDocument(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const dialog = this.querySelector("#document-dialog");
    const submit = this.querySelector("#document-submit");
    const error = this.querySelector("#document-error");
    const values = readDocumentForm(form);
    const validation = documentFormError(values);

    if (validation) {
      error.textContent = validation;
      error.hidden = false;
      return;
    }

    const editingId = this._editingDocumentId;
    error.hidden = true;
    if (submit) submit.disabled = true;

    try {
      if (editingId) {
        const updated = await updateDocument(editingId, values);
        if (!updated) {
          throw new Error("No se pudo guardar el documento.");
        }
      } else {
        await addDocument(values);
      }

      this._documents = await getDocuments();
      if (!this.isConnected) return;

      this._editingDocumentId = null;
      dialog.close();
      this.paintDocuments();
      showToast(
        editingId ? "Documento actualizado" : "Documento añadido"
      );
    } catch (exception) {
      if (error) {
        error.textContent =
          exception.message || "No se pudo guardar el documento.";
        error.hidden = false;
      }
      if (submit) submit.disabled = false;
    }
  }

  async removeDocument(documentId) {
    const item = this._documents.find((entry) => entry.id === documentId);
    if (!item) return;

    const confirmed = window.confirm(
      `¿Eliminar el documento «${item.nombre}»?`
    );
    if (!confirmed) return;

    try {
      const deleted = await deleteDocument(documentId);
      if (!deleted) {
        throw new Error("No se pudo eliminar el documento.");
      }

      this._documents = await getDocuments();
      if (!this.isConnected) return;

      this.paintDocuments();
      showToast("Documento eliminado");
    } catch (exception) {
      console.error("No se pudo eliminar el documento", exception);
      showToast("No se pudo eliminar el documento.");
    }
  }
}

if (!customElements.get("vehicle-page")) {
  customElements.define("vehicle-page", VehiclePage);
}
