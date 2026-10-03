const FORMATS = [
  ["png", "🖼️ PNG (lossless)"],
  ["jpeg", "📷 JPEG (smaller)"],
  ["webp", "⚡ WebP (modern)"],
  ["bmp", "🗂️ BMP (raw)"],
  ["ico", "🪟 ICO (multi-size icon)"]
];

const BULK = [
  ["original", "Original files"],
  ["png", "Convert all to PNG"],
  ["jpeg", "Convert all to JPEG"],
  ["webp", "Convert all to WebP"]
];

const SEARCH = {
  "search-google": u => `https://lens.google.com/uploadbyurl?url=${encodeURIComponent(u)}`,
  "search-bing": u => `https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:${encodeURIComponent(u)}`,
  "search-tineye": u => `https://tineye.com/search?url=${encodeURIComponent(u)}`,
  "search-yandex": u => `https://yandex.com/images/search?rpt=imageview&url=${encodeURIComponent(u)}`
};

const ROUTES = {
  "save-options": { action: "options" },
  "copy-image": { action: "copyImage" },
  "copy-url": { action: "copyUrl" },
  "copy-base64": { action: "copyBase64" },
  "palette": { action: "palette" },
  "info": { action: "info" },
  "save-qr": { action: "qr" }
};
FORMATS.forEach(([f]) => { ROUTES[`save-${f}`] = { action: "convert", format: f }; });
BULK.forEach(([f]) => { ROUTES[`bulk-${f}`] = { action: "bulk", format: f }; });

function buildMenus() {
  chrome.contextMenus.removeAll(async () => {
    const { preview } = await chrome.storage.sync.get({ preview: true });
    const img = (o) => chrome.contextMenus.create({ contexts: ["image"], ...o });
    const page = (o) => chrome.contextMenus.create({ contexts: ["page"], ...o });

    img({ id: "save-root", title: "💾 Save image as type" });
    FORMATS.forEach(([f, t]) => img({ id: `save-${f}`, parentId: "save-root", title: t }));
    img({ id: "save-options", title: "🎛️ Edit & save…" });

    img({ id: "copy-root", title: "📋 Copy" });
    img({ id: "copy-image", parentId: "copy-root", title: "Image to clipboard" });
    img({ id: "copy-url", parentId: "copy-root", title: "Image URL" });
    img({ id: "copy-base64", parentId: "copy-root", title: "Base64 data URL" });

    img({ id: "palette", title: "🎨 Extract color palette" });
    img({ id: "info", title: "ℹ️ Image info" });
    img({ id: "save-qr", title: "📱 Save as QR code" });

    img({ id: "search-root", title: "🔍 Search image on…" });
    img({ id: "search-google", parentId: "search-root", title: "Google Lens" });
    img({ id: "search-bing", parentId: "search-root", title: "Bing Visual Search" });
    img({ id: "search-tineye", parentId: "search-root", title: "TinEye" });
    img({ id: "search-yandex", parentId: "search-root", title: "Yandex Images" });

    page({ id: "bulk-root", title: "📦 Download all images (ZIP)" });
    BULK.forEach(([f, t]) => page({ id: `bulk-${f}`, parentId: "bulk-root", title: t }));
    chrome.contextMenus.create({ id: "toggle-preview", title: "👁️ Hover preview", type: "checkbox", checked: preview, contexts: ["page", "image"] });
    page({ id: "open-settings", title: "⚙️ Extension settings" });
  });
}

chrome.runtime.onInstalled.addListener(buildMenus);

chrome.storage.onChanged.addListener((c, area) => {
  if (area === "sync" && c.preview) chrome.contextMenus.update("toggle-preview", { checked: !!c.preview.newValue }).catch(() => {});
});

async function dispatch(tab, frameId, msg) {
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id, frameIds: [frameId] }, files: ["content.js"] });
  } catch {}
  chrome.tabs.sendMessage(tab.id, msg, { frameId }).catch(() => {});
}

chrome.contextMenus.onClicked.addListener((info, tab) => {
  const id = info.menuItemId;

  if (id === "toggle-preview") { chrome.storage.sync.set({ preview: !!info.checked }); return; }
  if (id === "open-settings") { chrome.runtime.openOptionsPage(); return; }
  if (SEARCH[id]) { chrome.tabs.create({ url: SEARCH[id](info.srcUrl), index: tab.index + 1 }); return; }

  const route = ROUTES[id];
  if (!route || !tab) return;
  dispatch(tab, info.frameId || 0, { ...route, imageUrl: info.srcUrl });
});

chrome.commands.onCommand.addListener(async (cmd) => {
  if (cmd === "toggle-preview") {
    const { preview } = await chrome.storage.sync.get({ preview: true });
    chrome.storage.sync.set({ preview: !preview });
    return;
  }
  if (cmd === "quick-save") {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;
    try {
      await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files: ["content.js"] });
    } catch {}
    chrome.tabs.sendMessage(tab.id, { action: "quickSave" }).catch(() => {});
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, send) => {
  if (msg.action !== "fetchImage") return;
  fetch(msg.url)
    .then(async (r) => {
      if (!r.ok) throw new Error(String(r.status));
      const blob = await r.blob();
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
      send({ ok: true, type: blob.type || "application/octet-stream", data: btoa(bin) });
    })
    .catch(() => send({ ok: false }));
  return true;
});
