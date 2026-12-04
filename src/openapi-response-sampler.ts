import { sample } from "openapi-sampler";
import { openApiImportStore } from "./openapi-import-store";
import type { Request } from "./shared";

type Json = Record<string, any>;

export type OpenApiResponseSample = {
  statusCode: number;
  contentType: string;
  body: string;
};

const trimSlashes = (path: string) => path.replace(/\/+$/, "");

/** Request paths to try: as-is, and with the base path stripped. */
function candidatePaths(requestUrl: string, basePath: string): string[] {
  const url = new URL(requestUrl);
  const base = new URL(basePath, url.origin); // handles absolute and relative
  if (base.origin !== url.origin) return [];

  const prefix = trimSlashes(base.pathname);
  const path = trimSlashes(url.pathname);
  if (path !== prefix && !path.startsWith(`${prefix}/`)) return [];
  return [path, path.slice(prefix.length)];
}

function pathMatches(template: string, path: string): boolean {
  const pattern = trimSlashes(template.startsWith("/") ? template : `/${template}`)
    .split("/")
    .map((segment) =>
      /^\{[^/]+\}$/.test(segment)
        ? "[^/]+"
        : segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
    )
    .join("/");
  return new RegExp(`^${pattern}$`).test(path);
}

const paramCount = (template: string) => (template.match(/\{[^/]+\}/g) ?? []).length;

function findOperation(document: Json, method: string, basePath: string, url: string) {
  const candidates = candidatePaths(url, basePath);
  const paths: Json = document.paths ?? {};

  return Object.keys(paths)
    .filter((template) => candidates.some((c) => pathMatches(template, c)))
    // Prefer fewer {params}, then longer (more specific) templates
    .sort((a, b) => paramCount(a) - paramCount(b) || b.length - a.length)
    .map((template) => paths[template]?.[method.toLowerCase()])
    .find((operation) => operation && typeof operation === "object") as Json | undefined;
}

/** 2xx first, then other codes, then "default". */
const rank = (status: string) =>
  status === "default" ? 2 : /^2\d\d$/.test(status) ? 0 : 1;

function pickContent(response: Json): { schema: Json; contentType: string } | undefined {
  const isJson = (type: string) => type === "application/json" || type.endsWith("+json");
  const entries = Object.entries<Json>(response.content ?? {}).sort(
    ([a], [b]) => Number(isJson(b)) - Number(isJson(a)) || a.localeCompare(b),
  );
  for (const [contentType, media] of entries) {
    if (media?.schema) return { schema: media.schema, contentType };
  }
  // Swagger 2.0
  if (response.schema) return { schema: response.schema, contentType: "application/json" };
}

export function getOpenApiResponseSample(request: Request): OpenApiResponseSample | undefined {
  const imported = openApiImportStore.get();
  if (!imported || !request.method) return;

  const { document, basePath } = imported;
  const operation = findOperation(document, request.method, basePath, request.url);
  if (!operation) return;

  const responses = Object.entries<Json>(operation.responses ?? {}).sort(
    ([a], [b]) => rank(a) - rank(b) || a.localeCompare(b),
  );

  for (const [status, response] of responses) {
    const statusCode = status === "default" ? 200 : Number(status);
    if (!(statusCode >= 100 && statusCode <= 599)) continue;

    const content = response && pickContent(response);
    if (!content) continue;

    const value = sample(content.schema, {}, document);
    if (value === undefined) continue;

    return {
      statusCode,
      contentType: content.contentType,
      body: JSON.stringify(value, null, 2),
    };
  }
}
