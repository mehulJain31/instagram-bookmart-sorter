chrome.runtime.onInstalled.addListener(() => {
  console.log('Instagram Bookmark Sorter extension installed');
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'GET_STORAGE') {
    chrome.storage.local.get('instagram_bookmark_sorter', (result) => {
      sendResponse(result.instagram_bookmark_sorter);
    });
    return true;
  }
});

chrome.action.onClicked.addListener((tab) => {
  if (tab.id) {
    chrome.tabs.sendMessage(tab.id, { type: 'TOGGLE_OVERLAY' });
  }
});
