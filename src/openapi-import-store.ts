export type OpenApiImport = {
  basePath: string;
  fileName: string;
  document: Record<string, any>;
};

export class OpenApiImportStore {
  private openApiImport: OpenApiImport | undefined;

  get(): OpenApiImport | undefined {
    return this.openApiImport;
  }

  set(imported: OpenApiImport): OpenApiImport {
    this.openApiImport = imported;
    return imported;
  }

  remove(): void {
    this.openApiImport = undefined;
  }
}

export const openApiImportStore = new OpenApiImportStore();
