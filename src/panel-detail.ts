import { byId, createRequestRow, messageTypes, type Header, type Request } from "./shared";
import { getOpenApiResponseSample, type OpenApiResponseSample } from "./openapi-response-sampler";

const HEADER_NAME = /^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/;

function parseHeaders(text: string): Header[] {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => {
      const i = line.indexOf(":");
      const name = line.slice(0, i).trim();
      if (i <= 0 || !HEADER_NAME.test(name)) {
        throw new Error(`Invalid header: ${line}`);
      }
      return { name, value: line.slice(i + 1).trim() };
    });
}

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(""));
}

export class PanelDetail {
  private overviewPage = byId("overview-page");
  private detailPage = byId("detail-page");
  private requestCard = byId("detail-request");
  private form = byId<HTMLFormElement>("response-form");
  private statusCode = byId<HTMLInputElement>("response-status-code");
  private headers = byId<HTMLTextAreaElement>("response-headers");
  private body = byId<HTMLTextAreaElement>("response-body");
  private status = byId("response-status");
  private submitButton = this.form.querySelector<HTMLButtonElement>(
    "button[type='submit']",
  )!;
  private releaseButton = byId<HTMLButtonElement>("release-request");
  private requestId = "";

  constructor(private tabId: number) {
    byId("back-to-overview").addEventListener("click", () => this.showOverview());
    this.form.addEventListener("submit", (e) => this.submit(e));
    this.releaseButton.addEventListener("click", () => this.release());
  }

  show(request: Request) {
    this.requestId = request.requestId;

    const row = createRequestRow(request, "div");
    row.classList.add("detail-request__button");
    this.requestCard.replaceChildren(row);

    const mock: OpenApiResponseSample | undefined = getOpenApiResponseSample(request);

    this.statusCode.value = String(mock?.statusCode ?? 200);
    this.headers.value = `Content-Type: ${mock?.contentType ?? "text/plain"}; charset=utf-8`;
    this.body.value = mock?.body ?? "";
    this.submitButton.disabled = false;
    this.releaseButton.disabled = false;
    this.setStatus("");

    this.overviewPage.hidden = true;
    this.detailPage.hidden = false;
  }

  showOverview() {
    this.overviewPage.hidden = false;
    this.detailPage.hidden = true;
  }

  closeIfRequest(requestId: string) {
    if (this.requestId === requestId) this.showOverview();
  }

  private setStatus(text: string) {
    this.status.textContent = text;
  }

  private async submit(event: SubmitEvent) {
    event.preventDefault(); // status code range is validated by the input itself

    const responseHeaders = parseHeaders(this.headers.value);

    this.setStatus("Sending mock response…");
    this.submitButton.disabled = true;
    this.releaseButton.disabled = true;

    await chrome.runtime
      .sendMessage({
        type: messageTypes.FULFILL_REQUEST,
        tabId: this.tabId,
        requestId: this.requestId,
        statusCode: Number(this.statusCode.value),
        responseHeaders,
        responseBody: toBase64(this.body.value),
      })
      .then(() => this.showOverview())
      .finally(() => {
        this.submitButton.disabled = false;
        this.releaseButton.disabled = false;
      });
  }

  private async release() {
    this.setStatus("Releasing request…");
    this.submitButton.disabled = true;
    this.releaseButton.disabled = true;

    await chrome.runtime
      .sendMessage({
        type: messageTypes.RELEASE_REQUEST,
        tabId: this.tabId,
        requestId: this.requestId,
      })
      .then(() => this.showOverview())
      .finally(() => {
        this.submitButton.disabled = false;
        this.releaseButton.disabled = false;
      });
  }
}
