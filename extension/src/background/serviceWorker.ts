// Manifest V3 Background Service Worker

// When the user clicks the extension action, open the side panel
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((error) => console.error(error));

// Initialize default settings on install if empty
chrome.runtime.onInstalled.addListener(async () => {
    console.log('[ShortPath] Extension installed. Initializing defaults...');
    // We could store default settings here
});

// Listener for communication from the Web Worker or other parts of the extension
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.type === 'PING') {
        sendResponse({ status: 'PONG' });
    }
    // Return true if we want to send an asynchronous response
    return false;
});
