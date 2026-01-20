console.log('ChessCoach Background Service Worker started');

// Listener for messages from content script
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'PING') {
        sendResponse({ status: 'PONG' });
    }
    return true;
});
