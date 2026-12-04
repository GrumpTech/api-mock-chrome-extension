import { messageTypes, type Header } from "./shared";

/** Background -> panel notification. */
function notify(message: { type: string; tabId: number } & Record<string, unknown>) {
  chrome.runtime.sendMessage(message);
}

export class BackgroundDebugger {
  /** tabId -> (Fetch request id -> Network request id) */
  private held = new Map<number, Map<string, string>>();

  listenForDetach() {
    chrome.debugger.onDetach.addListener(({ tabId }) => {
      if (tabId == null) return;
      this.held.delete(tabId);
      notify({ type: messageTypes.DEBUGGER_DETACHED, tabId });
    });
  }

  listenForRequests() {
    chrome.debugger.onEvent.addListener((source, method, params: any) => {
      const tabId = source.tabId;
      if (tabId == null) return;

      if (method === "Fetch.requestPaused") {
        this.tabRequests(tabId).set(
          params.requestId,
          params.networkId ?? params.requestId,
        );
        notify({
          type: messageTypes.REQUEST_HELD,
          tabId,
          requestId: params.requestId,
          resourceType: params.resourceType,
          method: params.request.method,
          url: params.request.url,
        });
      } else if (
        method === "Network.loadingFailed" &&
        params.errorText === "net::ERR_ABORTED"
      ) {
        const requestId = this.findFetchId(tabId, params.requestId);
        if (!requestId) return;
        this.held.get(tabId)?.delete(requestId);
        notify({ type: messageTypes.REMOVE_REQUEST, tabId, requestId });
      }
    });
  }

  async holdRequests(tabId: number) {
    const target = { tabId };
    await chrome.debugger.attach(target, "1.3");
    await chrome.debugger.sendCommand(target, "Network.enable");
    await chrome.debugger.sendCommand(target, "Fetch.enable", {
      patterns: ["XHR", "Fetch"].map((resourceType) => ({
        urlPattern: "*",
        resourceType,
        requestStage: "Request",
      })),
    });
  }

  async releaseRequests(tabId: number) {
    const target = { tabId };
    await chrome.debugger.sendCommand(target, "Network.disable");
    await chrome.debugger.sendCommand(target, "Fetch.disable");
    this.held.delete(tabId);
    await chrome.debugger.detach(target);
  }

  async releaseRequest(tabId: number, requestId: string) {
    await chrome.debugger.sendCommand({ tabId }, "Fetch.continueRequest", {
      requestId,
    });
    this.held.get(tabId)?.delete(requestId);
    notify({ type: messageTypes.REMOVE_REQUEST, tabId, requestId });
  }

  async fulfillRequest(
    tabId: number,
    requestId: string,
    statusCode: number,
    headers: Header[],
    body: string,
  ) {
    await chrome.debugger.sendCommand({ tabId }, "Fetch.fulfillRequest", {
      requestId,
      responseCode: statusCode,
      responseHeaders: headers,
      body,
    });
    this.held.get(tabId)?.delete(requestId);
    notify({ type: messageTypes.REMOVE_REQUEST, tabId, requestId });
  }

  private tabRequests(tabId: number) {
    let requests = this.held.get(tabId);
    if (!requests) this.held.set(tabId, (requests = new Map()));
    return requests;
  }

  private findFetchId(tabId: number, networkId: string) {
    for (const [fetchId, id] of this.held.get(tabId) ?? []) {
      if (id === networkId) return fetchId;
    }
  }
}
