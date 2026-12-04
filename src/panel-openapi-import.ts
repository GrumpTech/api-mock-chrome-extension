import { parse } from "yaml";
import { byId } from "./shared";
import {
  openApiImportStore,
  type OpenApiImport,
} from "./openapi-import-store";

export class PanelOpenApiImport {
  private button = byId<HTMLButtonElement>("openapi-import-button");
  private imported = byId("openapi-import");
  private importedFile = byId("openapi-import-file");
  private removeButton = byId<HTMLButtonElement>("remove-openapi-import");
  private dialog = byId<HTMLDialogElement>("openapi-import-dialog");
  private form = byId<HTMLFormElement>("openapi-import-form");
  private basePath = byId<HTMLInputElement>("openapi-base-path");
  private file = byId<HTMLInputElement>("openapi-file");
  private submitButton = byId<HTMLButtonElement>("submit-openapi-import");
  private error = byId("openapi-import-error");

  constructor() {
    this.renderImportedFile(openApiImportStore.get());
    this.button.addEventListener("click", () => this.openDialog());
    this.removeButton.addEventListener("click", () => this.removeImport());
    byId("cancel-openapi-import").addEventListener("click", () => this.dialog.close());
    this.form.addEventListener("submit", (event) => this.importFile(event));
  }

  private renderImportedFile(imported: OpenApiImport | undefined) {
    this.imported.hidden = !imported;
    if (!imported) return;

    this.importedFile.textContent = this.importedFile.title = imported.fileName;
    this.removeButton.setAttribute(
      "aria-label",
      `Remove imported OpenAPI file: ${imported.fileName}`,
    );
  }

  private removeImport() {
    this.removeButton.disabled = true;
    openApiImportStore.remove();
    this.renderImportedFile(openApiImportStore.get());
    this.removeButton.disabled = false;
  }

  private openDialog() {
    this.error.textContent = "";
    this.dialog.showModal();
    this.basePath.focus();
  }

  private async importFile(event: SubmitEvent) {
    event.preventDefault();
    const file = this.file.files?.[0];
    if (!file) {
      this.error.textContent = "Choose an OpenAPI file to import.";
      return;
    }

    const basePath = this.basePath.value.trim();
    if (!basePath) {
      this.error.textContent = "Enter a base path.";
      this.basePath.focus();
      return;
    }

    this.submitButton.disabled = true;
    this.error.textContent = "";

    await file
      .text()
      .then((text) => {
        const document = parse(text); // YAML parser also reads JSON
        if (!document || typeof document !== "object" || !document.paths) {
          throw new Error("This doesn't look like an OpenAPI document (no paths).");
        }

        this.form.reset();
        this.dialog.close();
        this.renderImportedFile(
          openApiImportStore.set({ basePath, fileName: file.name, document }),
        );
      })
      .finally(() => {
        this.submitButton.disabled = false;
      });
  }
}
