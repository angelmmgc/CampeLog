class ClField extends HTMLElement {
  static observedAttributes = [
    "label",
    "name",
    "type",
    "placeholder",
    "autocomplete",
    "required",
    "minlength",
    "value",
    "inputmode",
    "step",
    "min",
    "max",
  ];

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this.render();
  }

  get value() {
    return this.querySelector("input")?.value ?? "";
  }

  set value(next) {
    const input = this.querySelector("input");
    if (input) input.value = next;
  }

  focus(options) {
    this.querySelector("input")?.focus(options);
  }

  render() {
    const label = document.createElement("label");
    label.append(document.createTextNode(this.getAttribute("label") ?? ""));

    const input = document.createElement("input");
    const name = this.getAttribute("name");
    const type = this.getAttribute("type") ?? "text";
    const placeholder = this.getAttribute("placeholder");
    const autocomplete = this.getAttribute("autocomplete");
    const minlength = this.getAttribute("minlength");

    if (name) input.name = name;
    input.type = type;
    if (placeholder) input.placeholder = placeholder;
    if (autocomplete) input.autocomplete = autocomplete;
    if (minlength) input.minLength = Number(minlength);
    if (this.hasAttribute("required")) input.required = true;
    if (this.hasAttribute("value")) input.value = this.getAttribute("value") ?? "";
    if (this.hasAttribute("inputmode")) input.inputMode = this.getAttribute("inputmode");
    if (this.hasAttribute("step")) input.step = this.getAttribute("step");
    if (this.hasAttribute("min")) input.min = this.getAttribute("min") ?? "";
    if (this.hasAttribute("max")) input.max = this.getAttribute("max") ?? "";

    label.append(input);
    this.replaceChildren(label);
  }
}

if (!customElements.get("cl-field")) {
  customElements.define("cl-field", ClField);
}
