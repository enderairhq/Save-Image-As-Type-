chrome.runtime.onInstalled.addListener(() => {

  // ── Save image as type ──────────────────────────────
  chrome.contextMenus.create({
    id: "saveImageAsType",
    title: "Save image as type",
    contexts: ["image"]
  });
  [
    { id: "save-png",  title: "🖼️ PNG  (lossless)" },
    { id: "save-jpeg", title: "📷 JPEG (smaller size)" },
    { id: "save-webp", title: "⚡ WebP (modern & efficient)" },
    { id: "save-bmp",  title: "🗂️ BMP  (uncompressed)" }
  ].forEach(fmt => chrome.contextMenus.create({
    id: fmt.id, parentId: "saveImageAsType",
    title: fmt.title, contexts: ["image"]
  }));

  // ── Resize before saving ────────────────────────────
  chrome.contextMenus.create({
    id: "save-resize",
    title: "📐 Save with resize...",
    contexts: ["image"]
  });

  // ── QR Code ─────────────────────────────────────────
  chrome.contextMenus.create({
    id: "save-qr",
    title: "📱 Save as QR Code (PNG)",
    contexts: ["image"]
  });

  // ── Copy to Clipboard ───────────────────────────────
  chrome.contextMenus.create({
    id: "copy-clipboard",
    title: "📋 Copy image to clipboard",
    contexts: ["image"]
  });

  // ── Reverse Image Search ────────────────────────────
  chrome.contextMenus.create({
    id: "reverseSearch",
    title: "🔍 Search image on...",
    contexts: ["image"]
  });
  [
    { id: "search-google", title: "Google Lens" },
    { id: "search-bing",   title: "Bing Visual Search" },
    { id: "search-tineye", title: "TinEye" }
  ].forEach(s => chrome.contextMenus.create({
    id: s.id, parentId: "reverseSearch",
    title: s.title, contexts: ["image"]
  }));

  // ── Bulk Download (page context) ────────────────────
  chrome.contextMenus.create({
    id: "bulk-download",
    title: "📦 Download all images on page",
    contexts: ["page"]
  });
});

// ── Handle clicks ───────────────────────────────────────
chrome.contextMenus.onClicked.addListener((info, tab) => {
  const formatMap = {
    "save-png": "png", "save-jpeg": "jpeg",
    "save-webp": "webp", "save-bmp": "bmp"
  };

  const searchUrls = {
    "search-google": `https://lens.google.com/uploadbyurl?url=${encodeURIComponent(info.srcUrl)}`,
    "search-bing":   `https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:${encodeURIComponent(info.srcUrl)}`,
    "search-tineye": `https://tineye.com/search?url=${encodeURIComponent(info.srcUrl)}`
  };

  // Reverse image search — just open a tab, no content script needed
  if (searchUrls[info.menuItemId]) {
    chrome.tabs.create({ url: searchUrls[info.menuItemId] });
    return;
  }

  const sendMsg = (action, extra = {}) => {
    chrome.scripting.executeScript({
      target: { tabId: tab.id }, files: ["content.js"]
    }).catch(() => {}).finally(() => {
      chrome.tabs.sendMessage(tab.id, { action, imageUrl: info.srcUrl, ...extra });
    });
  };

  if (info.menuItemId === "save-qr")        { sendMsg("saveAsQR");        return; }
  if (info.menuItemId === "copy-clipboard") { sendMsg("copyToClipboard"); return; }
  if (info.menuItemId === "save-resize")    { sendMsg("showResizeModal"); return; }
  if (info.menuItemId === "bulk-download")  { sendMsg("bulkDownload");    return; }

  const format = formatMap[info.menuItemId];
  if (!format || !info.srcUrl) return;
  sendMsg("convertAndDownload", { format });
});