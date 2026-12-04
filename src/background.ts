import { Message, messageTypes } from "./shared";
import { BackgroundPanelManager } from "./background-panel-manager";
import { BackgroundDebugger } from "./background-debugger";

new BackgroundPanelManager().configure();
const backgroundDebugger = new BackgroundDebugger();
backgroundDebugger.listenForDetach();
backgroundDebugger.listenForRequests();

const handlers: Record<string, (m: Message) => Promise<unknown>> = {
  [messageTypes.HOLD_REQUESTS]: (m) => backgroundDebugger.holdRequests(m.tabId),
  [messageTypes.RELEASE_REQUESTS]: (m) => backgroundDebugger.releaseRequests(m.tabId),
  [messageTypes.RELEASE_REQUEST]: (m) =>
    backgroundDebugger.releaseRequest(m.tabId, m.requestId!),
  [messageTypes.FULFILL_REQUEST]: (m) =>
    backgroundDebugger.fulfillRequest(
      m.tabId,
      m.requestId!,
      m.statusCode!,
      m.responseHeaders ?? [],
      m.responseBody ?? "",
    ),
};

chrome.runtime.onMessage.addListener((message: Message, _sender, sendResponse) => {
  const handler = handlers[message.type];
  if (!handler) {
    return false;
  }
  handler(message).then(
    () => sendResponse({ status: "ok" })
  );
  return true; // respond asynchronously
});
