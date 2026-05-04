// ─── Message Router ──────────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((msg) => {
  if (msg.action === "convertAndDownload") convertAndDownload(msg.imageUrl, msg.format);
  if (msg.action === "saveAsQR")           saveAsQRCode(msg.imageUrl);
  if (msg.action === "copyToClipboard")    copyToClipboard(msg.imageUrl);
  if (msg.action === "showResizeModal")    showResizeModal(msg.imageUrl);
  if (msg.action === "bulkDownload")       bulkDownload();
});

// ─── 1. Convert & Download ────────────────────────────────────────────────────
function convertAndDownload(imageUrl, format, scale = 1) {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.onload = () => {
    const canvas = document.createElement("canvas");
    canvas.width  = Math.round(img.naturalWidth  * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (format === "jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, canvas.width, canvas.height); }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    canvas.toBlob((blob) => {
      if (!blob) { showToast("❌ Could not convert image."); return; }
      const ext = format === "jpeg" ? "jpg" : format;
      const suffix = scale < 1 ? `@${Math.round(scale * 100)}pct` : "";
      triggerDownload(URL.createObjectURL(blob), buildFileName(imageUrl, ext, suffix));
      showToast(`✅ Saved as ${buildFileName(imageUrl, ext, suffix)}`);
    }, `image/${format}`, format === "jpeg" ? 0.92 : undefined);
  };
  img.onerror = () => {
    showToast("⚠️ Cross-origin image — downloading original instead.");
    const a = Object.assign(document.createElement("a"), { href: imageUrl, download: "image", target: "_blank" });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };
  img.src = imageUrl;
}

// ─── 2. Resize Modal ──────────────────────────────────────────────────────────
function showResizeModal(imageUrl) {
  document.getElementById("__sit-resize__")?.remove();

  const backdrop = document.createElement("div");
  backdrop.id = "__sit-resize__";
  Object.assign(backdrop.style, {
    position: "fixed", inset: "0", background: "rgba(0,0,0,0.65)",
    zIndex: "2147483647", display: "flex", alignItems: "center", justifyContent: "center",
    fontFamily: "system-ui, sans-serif"
  });

  backdrop.innerHTML = `
    <div style="background:#1a1a2e;border-radius:16px;padding:28px;width:300px;box-shadow:0 12px 50px rgba(0,0,0,0.6)">
      <p style="margin:0 0 20px;color:#fff;font-size:17px;font-weight:700;text-align:center">📐 Save with Resize</p>

      <label style="color:#aaa;font-size:12px;letter-spacing:1px;text-transform:uppercase">Format</label>
      <select id="__sit-fmt__" style="width:100%;margin:6px 0 16px;padding:10px;border-radius:8px;border:none;background:#2a2a3e;color:#fff;font-size:14px">
        <option value="png">PNG (lossless)</option>
        <option value="jpeg">JPEG (smaller)</option>
        <option value="webp">WebP (modern)</option>
        <option value="bmp">BMP (uncompressed)</option>
      </select>

      <label style="color:#aaa;font-size:12px;letter-spacing:1px;text-transform:uppercase">Size</label>
      <select id="__sit-scale__" style="width:100%;margin:6px 0 24px;padding:10px;border-radius:8px;border:none;background:#2a2a3e;color:#fff;font-size:14px">
        <option value="1">Original (100%)</option>
        <option value="0.75">Large (75%)</option>
        <option value="0.5">Medium (50%)</option>
        <option value="0.25">Small (25%)</option>
      </select>

      <div style="display:flex;gap:10px">
        <button id="__sit-cancel__" style="flex:1;padding:11px;border:none;border-radius:9px;background:#2a2a3e;color:#aaa;cursor:pointer;font-size:14px">Cancel</button>
        <button id="__sit-save__"   style="flex:1;padding:11px;border:none;border-radius:9px;background:linear-gradient(90deg,#0078d4,#00b4d8);color:#fff;cursor:pointer;font-size:14px;font-weight:700">Save</button>
      </div>
    </div>`;

  document.body.appendChild(backdrop);

  backdrop.querySelector("#__sit-cancel__").onclick = () => backdrop.remove();
  backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };
  backdrop.querySelector("#__sit-save__").onclick = () => {
    const format = backdrop.querySelector("#__sit-fmt__").value;
    const scale  = parseFloat(backdrop.querySelector("#__sit-scale__").value);
    backdrop.remove();
    convertAndDownload(imageUrl, format, scale);
  };
}

// ─── 3. Copy to Clipboard ─────────────────────────────────────────────────────
async function copyToClipboard(imageUrl) {
  try {
    const blob   = await fetch(imageUrl).then(r => r.blob());
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width; canvas.height = bitmap.height;
    canvas.getContext("2d").drawImage(bitmap, 0, 0);
    canvas.toBlob(async (pngBlob) => {
      try {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": pngBlob })]);
        showTopBar("✅  COPIED TO CLIPBOARD");
      } catch { showToast("❌ Clipboard access denied."); }
    }, "image/png");
  } catch { showToast("❌ Could not copy image."); }
}

// ─── 4. QR Code ──────────────────────────────────────────────────────────────
async function saveAsQRCode(imageUrl) {
  showToast("⏳ Generating QR code...");
  try {
    const res  = await fetch(`https://api.qrserver.com/v1/create-qr-code/?size=500x500&data=${encodeURIComponent(imageUrl)}&format=png&margin=2`);
    if (!res.ok) throw new Error();
    const blob = await res.blob();
    triggerDownload(URL.createObjectURL(blob), buildFileName(imageUrl, "png", "-qrcode"));
    showToast(`✅ QR Code saved!`);
  } catch { showToast("❌ Failed to generate QR code."); }
}

// ─── 5. Bulk Download ─────────────────────────────────────────────────────────
async function bulkDownload() {
  const imgs = [...document.querySelectorAll("img")]
    .filter(img => img.naturalWidth > 80 && img.naturalHeight > 80 && img.src && img.src.startsWith("http"));

  if (!imgs.length) { showToast("❌ No downloadable images found on this page."); return; }

  showTopBar(`⏳  DOWNLOADING ${imgs.length} IMAGES...`);
  let count = 0;
  for (const img of imgs) {
    try {
      const blob = await fetch(img.src).then(r => r.blob());
      triggerDownload(URL.createObjectURL(blob), buildFileName(img.src, "png"));
      count++;
      await new Promise(r => setTimeout(r, 150));
    } catch { /* skip failed */ }
  }
  showTopBar(`✅  DOWNLOADED ${count} / ${imgs.length} IMAGES`);
}

// ─── 6. Hover Preview ────────────────────────────────────────────────────────
let previewEl = null, previewTimer = null;

document.addEventListener("mouseover", (e) => {
  const img = e.target.closest("img");
  if (!img || img.naturalWidth < 80) return;
  clearTimeout(previewTimer);
  previewTimer = setTimeout(() => {
    document.getElementById("__sit-preview__")?.remove();
    const el = document.createElement("div");
    el.id = "__sit-preview__";
    Object.assign(el.style, {
      position: "fixed", top: "50%", left: "50%",
      transform: "translate(-50%,-50%) scale(0.92)",
      maxWidth: "80vw", maxHeight: "80vh",
      background: "rgba(10,10,20,0.9)", borderRadius: "14px",
      padding: "12px", zIndex: "2147483646",
      boxShadow: "0 12px 60px rgba(0,0,0,0.7)",
      pointerEvents: "none", transition: "transform 0.2s ease, opacity 0.2s ease",
      opacity: "0"
    });
    const preview = document.createElement("img");
    preview.src = img.src;
    Object.assign(preview.style, {
      maxWidth: "76vw", maxHeight: "76vh",
      objectFit: "contain", borderRadius: "8px", display: "block"
    });

    // Size label
    const label = document.createElement("div");
    label.textContent = `${img.naturalWidth} × ${img.naturalHeight}`;
    Object.assign(label.style, {
      color: "#aaa", fontSize: "11px", textAlign: "center",
      marginTop: "8px", fontFamily: "system-ui", letterSpacing: "1px"
    });

    el.appendChild(preview);
    el.appendChild(label);
    document.body.appendChild(el);
    previewEl = el;
    requestAnimationFrame(() => {
      el.style.opacity = "1";
      el.style.transform = "translate(-50%,-50%) scale(1)";
    });
  }, 600);
});

document.addEventListener("mouseout", (e) => {
  if (!e.target.closest("img")) return;
  clearTimeout(previewTimer);
  if (previewEl) { previewEl.remove(); previewEl = null; }
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
function buildFileName(url, ext, suffix = "") {
  const raw = url.split("/").pop().split("?")[0].split("#")[0];
  return `${(raw.replace(/\.[^.]+$/, "").trim() || "image")}${suffix}.${ext}`;
}

function triggerDownload(blobUrl, fileName) {
  const a = Object.assign(document.createElement("a"), { href: blobUrl, download: fileName });
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
}

function showTopBar(message) {
  document.getElementById("__sit-topbar__")?.remove();
  const bar = document.createElement("div");
  bar.id = "__sit-topbar__";
  bar.textContent = message;
  Object.assign(bar.style, {
    position: "fixed", top: "0", left: "0", width: "100%",
    background: "linear-gradient(90deg,#0078d4,#00b4d8)",
    color: "#fff", textAlign: "center", fontSize: "14px",
    fontWeight: "700", fontFamily: "system-ui", letterSpacing: "2px",
    padding: "14px 0", zIndex: "2147483647",
    boxShadow: "0 3px 16px rgba(0,0,0,0.25)",
    transform: "translateY(-100%)",
    transition: "transform 0.35s cubic-bezier(0.34,1.56,0.64,1)"
  });
  document.body.appendChild(bar);
  requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transform = "translateY(0)"; }));
  setTimeout(() => {
    bar.style.transition = "transform 0.3s ease-in";
    bar.style.transform = "translateY(-100%)";
    setTimeout(() => bar.remove(), 350);
  }, 2800);
}

function showToast(message) {
  document.getElementById("__sit-toast__")?.remove();
  const toast = document.createElement("div");
  toast.id = "__sit-toast__";
  toast.textContent = message;
  Object.assign(toast.style, {
    position: "fixed", bottom: "24px", right: "24px",
    background: "#1a1a2e", color: "#fff", padding: "12px 20px",
    borderRadius: "10px", fontSize: "14px", fontFamily: "system-ui",
    boxShadow: "0 4px 20px rgba(0,0,0,0.3)", zIndex: "2147483647",
    opacity: "0", transition: "opacity 0.3s ease", maxWidth: "320px"
  });
  document.body.appendChild(toast);
  requestAnimationFrame(() => { toast.style.opacity = "1"; });
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}