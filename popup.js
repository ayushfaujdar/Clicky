const startButton = document.getElementById("start");

if (startButton) {
  startButton.addEventListener("click", () => {
    const goalElement = document.getElementById("goal");
    const goal =
      goalElement && "value" in goalElement
        ? String(goalElement.value).trim()
        : "";
    const status = document.getElementById("status");

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs && tabs[0];
      const tabId = activeTab && activeTab.id;
      if (!tabId) return;

      // Try to tell the content script to show the sidebar.
      // On pages where the content script isn't injected (like chrome://),
      // this will fail with "Could not establish connection" – we just ignore that.
      chrome.tabs.sendMessage(tabId, { type: "ENSURE_SIDEBAR" }, () => {
        const err = chrome.runtime.lastError;
        if (err) {
          // No content script on this page; still start the background session silently.
          // console.warn("Clicky: ENSURE_SIDEBAR failed:", err.message);
        }

        chrome.runtime.sendMessage(
          { type: "START_ASSISTANT", tabId, goal },
          () => {
            if (status) {
              status.textContent =
                "Assistant is now guiding you on this page.";
            }
            // Keep the popup open so it doesn't feel like the extension disappeared.
          }
        );
      });
    });
  });
}

