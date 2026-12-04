export class BackgroundPanelManager {
  configure() {
    chrome.sidePanel.setOptions({ enabled: false });

    chrome.tabs.query({}).then((tabs) => {
      tabs.forEach((t) => t.id != null && this.configureTab(t.id));
    });

    chrome.tabs.onCreated.addListener(
      (tab) => tab.id != null && this.configureTab(tab.id),
    );

    chrome.tabs.onUpdated.addListener(
      (tabId, info) => info.status === "loading" && this.configureTab(tabId),
    );

    chrome.action.onClicked.addListener((tab) => {
      tab.id != null && chrome.sidePanel.open({ tabId: tab.id });
    });
  }

  private async configureTab(tabId: number) {
    await chrome.sidePanel.setOptions({
      tabId,
      path: `panel.html?tabId=${tabId}`,
      enabled: true,
    });
  }
}
