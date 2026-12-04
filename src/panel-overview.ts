import { byId, createRequestRow, messageTypes, type Request } from "./shared";
import type { PanelDetail } from "./panel-detail";

export class PanelOverview {
  private requestsHeld = false;
  private busy = false;
  private pauseToggle = byId<HTMLInputElement>("toggle-pause");
  private list = byId("held-requests");

  constructor(
    private tabId: number,
    private detail: PanelDetail,
  ) {
    this.pauseToggle.addEventListener("change", () => this.toggle());
  }

  addRequest(request: Request) {
    const row = createRequestRow(request, "button");
    row.setAttribute("aria-label", "View intercepted request");
    row.addEventListener("click", () => this.detail.show(request));

    const item = document.createElement("li");
    item.className = "held-request";
    item.dataset.requestId = request.requestId;
    item.append(row);
    this.list.append(item);
  }

  removeRequest(requestId: string) {
    this.list
      .querySelector(`[data-request-id="${CSS.escape(requestId)}"]`)
      ?.remove();
  }

  debuggerDetached() {
    this.requestsHeld = false;
  }

  render() {
    this.pauseToggle.disabled = this.busy;
    if (!this.busy) this.pauseToggle.checked = this.requestsHeld;
    if (!this.requestsHeld) this.list.replaceChildren();
  }

  private async toggle() {
    const shouldHold = this.pauseToggle.checked;
    this.busy = true;
    this.render();

    await chrome.runtime
      .sendMessage({
        type: shouldHold ? messageTypes.HOLD_REQUESTS : messageTypes.RELEASE_REQUESTS,
        tabId: this.tabId,
      })
      .then(() => {
        this.requestsHeld = shouldHold;
      })
      .finally(() => {
        this.busy = false;
        this.render();
      });
  }
}
