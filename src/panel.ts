import { PanelDetail } from "./panel-detail";
import { PanelOpenApiImport } from "./panel-openapi-import";
import { PanelOverview } from "./panel-overview";
import { type Message, messageTypes } from "./shared";

const tabId = Number(new URLSearchParams(location.search).get("tabId"));
const detail = new PanelDetail(tabId);
const overview = new PanelOverview(tabId, detail);
new PanelOpenApiImport();
overview.render();

chrome.runtime.onMessage.addListener((message: Message) => {
  if (message.tabId !== tabId) return;

  switch (message.type) {
    case messageTypes.REQUEST_HELD:
      if (message.requestId && message.url && message.resourceType) {
        overview.addRequest({
          requestId: message.requestId,
          method: message.method,
          resourceType: message.resourceType,
          url: message.url,
          interceptedAt: new Date(),
        });
      }
      break;
    case messageTypes.DEBUGGER_DETACHED:
      overview.debuggerDetached();
      break;
    case messageTypes.REMOVE_REQUEST:
      if (message.requestId) {
        detail.closeIfRequest(message.requestId);
        overview.removeRequest(message.requestId);
      }
      break;
  }
  overview.render();
});
