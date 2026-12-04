export type Header = { name: string; value: string };

export type Message = {
  type: string;
  tabId: number;
  requestId?: string;
  url?: string;
  method?: string;
  resourceType?: string;
  statusCode?: number;
  responseHeaders?: Header[];
  responseBody?: string;
};

export type Request = {
  requestId: string;
  method?: string;
  resourceType: string;
  url: string;
  interceptedAt: Date;
};

export const messageTypes = {
  HOLD_REQUESTS: "hold-requests",
  RELEASE_REQUESTS: "release-requests",
  RELEASE_REQUEST: "release-request",
  FULFILL_REQUEST: "fulfill-request",
  REQUEST_HELD: "request-held",
  REMOVE_REQUEST: "remove-request",
  DEBUGGER_DETACHED: "debugger-detached",
} as const;

export function byId<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T;
}

export function formatInterceptedTime(date: Date): string {
  return date.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

/** The type / time / url row used in both the list and the detail header. */
export function createRequestRow(
  request: Request,
  tag: "button" | "div",
): HTMLElement {
  const row = document.createElement(tag);
  row.className = "held-request__button";
  if (row instanceof HTMLButtonElement) row.type = "button";

  const type = document.createElement("span");
  type.className = "held-request__type";
  type.textContent = request.resourceType;

  const time = document.createElement("time");
  time.className = "held-request__time";
  time.dateTime = request.interceptedAt.toISOString();
  time.textContent = formatInterceptedTime(request.interceptedAt);

  const url = document.createElement("span");
  url.className = "held-request__url";
  url.textContent = url.title = request.url;

  row.append(type, time, url);
  return row;
}
