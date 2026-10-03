(() => {
  if (window.__sitLoaded) return;
  window.__sitLoaded = true;

  const EXT = { png: "png", jpeg: "jpg", webp: "webp", bmp: "bmp", ico: "ico" };
  const MIME = { png: "image/png", jpeg: "image/jpeg", webp: "image/webp" };
  const state = { preview: true, last: { format: "png", quality: 0.92 } };

  chrome.storage.sync.get({ preview: true, last: state.last }, (v) => Object.assign(state, v));
  chrome.storage.onChanged.addListener((c) => { if (c.preview) state.preview = c.preview.newValue; });

  chrome.runtime.onMessage.addListener((m) => {
    const run = {
      convert: () => convert(m.imageUrl, m.format),
      options: () => optionsModal(m.imageUrl),
      copyImage: () => copyImage(m.imageUrl),
      copyUrl: () => copyText(m.imageUrl, "Image URL copied"),
      copyBase64: () => copyBase64(m.imageUrl),
      palette: () => paletteModal(m.imageUrl),
      qr: () => saveQR(m.imageUrl),
      bulk: () => bulkZip()
    }[m.action];
    if (run) run().catch((e) => toast(`❌ ${e && e.message ? e.message : "Something went wrong"}`));
  });

  const CSS = `
    :host{all:initial}
    *{box-sizing:border-box;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}
    .toast{position:fixed;right:24px;bottom:24px;max-width:340px;padding:12px 18px;border-radius:12px;background:rgba(18,18,32,.94);color:#fff;font-size:14px;border:1px solid rgba(255,255,255,.08);box-shadow:0 8px 30px rgba(0,0,0,.4);opacity:0;transform:translateY(12px);transition:.3s;backdrop-filter:blur(10px)}
    .toast.in{opacity:1;transform:none}
    .bar{position:fixed;top:0;left:0;width:100%;padding:14px 0 18px;background:linear-gradient(90deg,#6a5cff,#00b4d8);color:#fff;text-align:center;font-size:13px;font-weight:700;letter-spacing:2px;box-shadow:0 4px 20px rgba(0,0,0,.3);transform:translateY(-100%);transition:transform .35s cubic-bezier(.34,1.56,.64,1)}
    .bar.in{transform:none}
    .bar i{position:absolute;left:0;bottom:0;height:4px;background:#fff;opacity:.85;transition:width .2s}
    .backdrop{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(5,5,15,.62);backdrop-filter:blur(6px);pointer-events:auto;animation:fade .2s}
    @keyframes fade{from{opacity:0}}
    @keyframes pop{from{opacity:0;transform:scale(.94) translateY(8px)}}
    .card{width:380px;max-width:92vw;max-height:92vh;overflow:auto;padding:22px;border-radius:20px;color:#eef;background:linear-gradient(160deg,#1c1c36,#12121f);border:1px solid rgba(255,255,255,.08);box-shadow:0 20px 70px rgba(0,0,0,.65);animation:pop .25s cubic-bezier(.2,.9,.3,1.2)}
    h2{margin:0 0 16px;font-size:17px;text-align:center;font-weight:800}
    label,.lbl{display:block;margin:12px 0 6px;font-size:11px;letter-spacing:1.2px;text-transform:uppercase;color:#8d8db0}
    select,input[type=number]{width:100%;padding:10px;border-radius:10px;border:1px solid rgba(255,255,255,.07);background:#25253f;color:#fff;font-size:14px;outline:none}
    select:focus,input:focus{border-color:#6a5cff}
    input[type=range]{width:100%;accent-color:#6a5cff}
    .chips{display:flex;gap:6px}
    .chip{flex:1;padding:8px 0;border:none;border-radius:9px;background:#25253f;color:#aab;font-size:13px;cursor:pointer;transition:.15s}
    .chip:hover{background:#31315a}
    .chip.on{background:linear-gradient(90deg,#6a5cff,#00b4d8);color:#fff;font-weight:700}
    .dims{display:flex;gap:8px;align-items:center}
    .dims span{color:#8d8db0}
    .lock{margin-top:8px;font-size:12px;color:#aab;display:flex;gap:6px;align-items:center;text-transform:none;letter-spacing:0}
    .thumb{margin:16px 0 4px;height:130px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:repeating-conic-gradient(#2a2a44 0 25%,#222238 0 50%) 0 0/16px 16px;overflow:hidden}
    .thumb img{max-width:100%;max-height:100%;object-fit:contain}
    .info{text-align:center;font-size:12px;color:#9fa0c8;min-height:16px}
    .row{display:flex;gap:10px;margin-top:18px}
    .btn{flex:1;padding:12px;border:none;border-radius:11px;background:#25253f;color:#aab;font-size:14px;cursor:pointer;transition:.15s}
    .btn:hover{filter:brightness(1.25)}
    .btn.go{background:linear-gradient(90deg,#6a5cff,#00b4d8);color:#fff;font-weight:700}
    .sw{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
    .sw button{height:78px;border:none;border-radius:14px;cursor:pointer;display:flex;align-items:flex-end;justify-content:center;padding:0 0 8px;font:700 12px ui-monospace,monospace;box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);transition:.15s}
    .sw button:hover{transform:translateY(-3px)}
    .prev{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%) scale(.92);max-width:80vw;max-height:80vh;padding:12px;border-radius:16px;background:rgba(10,10,20,.92);box-shadow:0 12px 60px rgba(0,0,0,.7);opacity:0;transition:.2s}
    .prev.in{opacity:1;transform:translate(-50%,-50%)}
    .prev img{display:block;max-width:76vw;max-height:72vh;object-fit:contain;border-radius:10px}
    .prev div{margin-top:8px;text-align:center;font-size:11px;letter-spacing:1px;color:#aaa}
  `;

  let root;
  function ui() {
    if (root && root.host.isConnected) return root;
    const host = document.createElement("div");
    host.id = "__sit-host__";
    host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none";
    root = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = CSS;
    root.append(style);
    (document.body || document.documentElement).append(host);
    return root;
  }

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };

  function toast(msg) {
    const r = ui();
    r.querySelector(".toast")?.remove();
    const t = el("div", "toast", msg);
    r.append(t);
    requestAnimationFrame(() => t.classList.add("in"));
    setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 300); }, 3200);
  }

  function bar(msg, pct, hold) {
    const r = ui();
    let b = r.querySelector(".bar");
    if (!b) {
      b = el("div", "bar");
      b.append(el("span"), el("i"));
      r.append(b);
      requestAnimationFrame(() => b.classList.add("in"));
    }
    b.firstChild.textContent = msg;
    b.lastChild.style.width = pct == null ? "0" : `${Math.round(pct * 100)}%`;
    clearTimeout(b._t);
    if (!hold) b._t = setTimeout(() => { b.classList.remove("in"); setTimeout(() => b.remove(), 350); }, 2600);
  }

  async function getBlob(url) {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.blob();
    } catch {}
    const r = await chrome.runtime.sendMessage({ action: "fetchImage", url });
    if (!r || !r.ok) throw new Error("Couldn't load that image");
    const bin = atob(r.data);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: r.type });
  }

  async function loadSource(url) {
    const blob = await getBlob(url);
    if (blob.type.includes("svg")) {
      const u = URL.createObjectURL(blob);
      try {
        const img = new Image();
        img.src = u;
        await img.decode();
        const w = img.naturalWidth || 512;
        const h = img.naturalHeight || Math.round(w * 0.75);
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        c.getContext("2d").drawImage(img, 0, 0, w, h);
        return c;
      } finally { URL.revokeObjectURL(u); }
    }
    const bmp = await createImageBitmap(blob);
    const c = document.createElement("canvas");
    c.width = bmp.width; c.height = bmp.height;
    c.getContext("2d").drawImage(bmp, 0, 0);
    bmp.close();
    return c;
  }

  const toBlob = (canvas, type, q) => new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Encoding failed"))), type, q));

  async function render(src, { format, width, height, quality = 0.92 }) {
    if (format === "ico") return encodeICO(src);
    const w = Math.max(1, Math.round(width || src.width));
    const h = Math.max(1, Math.round(height || src.height));
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const x = c.getContext("2d", { willReadFrequently: format === "bmp" });
    x.imageSmoothingQuality = "high";
    if (format === "jpeg") { x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); }
    x.drawImage(src, 0, 0, w, h);
    if (format === "bmp") return encodeBMP(x.getImageData(0, 0, w, h));
    return toBlob(c, MIME[format], format === "png" ? undefined : quality);
  }

  function encodeBMP(id) {
    const { width: w, height: h, data } = id;
    const size = 54 + w * h * 4;
    const buf = new ArrayBuffer(size);
    const v = new DataView(buf);
    v.setUint8(0, 66); v.setUint8(1, 77);
    v.setUint32(2, size, true); v.setUint32(10, 54, true); v.setUint32(14, 40, true);
    v.setInt32(18, w, true); v.setInt32(22, -h, true);
    v.setUint16(26, 1, true); v.setUint16(28, 32, true); v.setUint32(34, w * h * 4, true);
    const o = new Uint8Array(buf, 54);
    for (let i = 0; i < w * h; i++) {
      o[i * 4] = data[i * 4 + 2]; o[i * 4 + 1] = data[i * 4 + 1];
      o[i * 4 + 2] = data[i * 4]; o[i * 4 + 3] = data[i * 4 + 3];
    }
    return new Blob([buf], { type: "image/bmp" });
  }

  async function encodeICO(src) {
    const sizes = [16, 32, 48, 64, 128, 256];
    const pngs = [];
    for (const s of sizes) {
      const c = document.createElement("canvas");
      c.width = c.height = s;
      const x = c.getContext("2d");
      x.imageSmoothingQuality = "high";
      const k = Math.min(s / src.width, s / src.height);
      const dw = src.width * k, dh = src.height * k;
      x.drawImage(src, (s - dw) / 2, (s - dh) / 2, dw, dh);
      pngs.push(new Uint8Array(await (await toBlob(c, "image/png")).arrayBuffer()));
    }
    let off = 6 + 16 * pngs.length;
    const head = new DataView(new ArrayBuffer(off));
    head.setUint16(2, 1, true); head.setUint16(4, pngs.length, true);
    pngs.forEach((p, i) => {
      const b = 6 + i * 16, s = sizes[i] === 256 ? 0 : sizes[i];
      head.setUint8(b, s); head.setUint8(b + 1, s);
      head.setUint16(b + 4, 1, true); head.setUint16(b + 6, 32, true);
      head.setUint32(b + 8, p.length, true); head.setUint32(b + 12, off, true);
      off += p.length;
    });
    return new Blob([head.buffer, ...pngs], { type: "image/x-icon" });
  }

  const CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(u) {
    let c = -1;
    for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8);
    return (~c) >>> 0;
  }

  function makeZip(files) {
    const enc = new TextEncoder();
    const parts = [], central = [];
    let off = 0, csize = 0;
    for (const f of files) {
      const nm = enc.encode(f.name), len = f.data.length, crc = crc32(f.data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, len, true); lh.setUint32(22, len, true); lh.setUint16(26, nm.length, true);
      parts.push(lh.buffer, nm, f.data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, len, true); ch.setUint32(24, len, true);
      ch.setUint16(28, nm.length, true); ch.setUint32(42, off, true);
      central.push(ch.buffer, nm);
      csize += 46 + nm.length;
      off += 30 + nm.length + len;
    }
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true);
    end.setUint32(12, csize, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...central, end.buffer], { type: "application/zip" });
  }

  function fileName(url, ext, suffix = "") {
    let raw = "image";
    if (!url.startsWith("data:")) {
      try { raw = decodeURIComponent(new URL(url).pathname.split("/").pop()); } catch { raw = url.split("/").pop().split("?")[0]; }
    }
    const base = raw.replace(/\.[^.]+$/, "").replace(/[\\/:*?"<>|]+/g, "_").trim().slice(0, 80) || "image";
    return `${base}${suffix}.${ext}`;
  }

  function save(blob, name) {
    const u = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: u, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }

  const fmtSize = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`);

  async function convert(url, format) {
    toast("⏳ Converting…");
    const src = await loadSource(url);
    const blob = await render(src, { format, quality: state.last.quality });
    const name = fileName(url, EXT[format]);
    save(blob, name);
    toast(`✅ Saved ${name} · ${fmtSize(blob.size)}`);
  }

  async function copyText(text, ok) {
    await navigator.clipboard.writeText(text);
    toast(`✅ ${ok}`);
  }

  async function copyImage(url) {
    const src = await loadSource(url);
    const png = await render(src, { format: "png" });
    await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
    bar("✅  COPIED TO CLIPBOARD");
  }

  async function copyBase64(url) {
    const blob = await getBlob(url);
    const data = await new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => res(fr.result);
      fr.onerror = rej;
      fr.readAsDataURL(blob);
    });
    await copyText(data, `Base64 copied · ${fmtSize(data.length)}`);
  }

  async function saveQR(url) {
    if (url.length > 1800) throw new Error("URL too long for a QR code");
    toast("⏳ Generating QR code…");
    const r = await chrome.runtime.sendMessage({
      action: "fetchImage",
      url: `https://api.qrserver.com/v1/create-qr-code/?size=600x600&margin=2&format=png&data=${encodeURIComponent(url)}`
    });
    if (!r || !r.ok) throw new Error("QR service unreachable");
    const bin = atob(r.data);
    const u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    save(new Blob([u], { type: "image/png" }), fileName(url, "png", "-qrcode"));
    toast("✅ QR code saved");
  }

  function palette(src, count = 6) {
    const c = document.createElement("canvas");
    const k = Math.min(1, 96 / Math.max(src.width, src.height));
    c.width = Math.max(1, Math.round(src.width * k));
    c.height = Math.max(1, Math.round(src.height * k));
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(src, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    const buckets = new Map();
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] < 128) continue;
      const key = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
      const b = buckets.get(key) || [0, 0, 0, 0];
      b[0]++; b[1] += d[i]; b[2] += d[i + 1]; b[3] += d[i + 2];
      buckets.set(key, b);
    }
    const sorted = [...buckets.values()].sort((a, b) => b[0] - a[0]).map((b) => [b[1] / b[0], b[2] / b[0], b[3] / b[0]]);
    const out = [];
    for (const col of sorted) {
      if (out.every((o) => Math.hypot(o[0] - col[0], o[1] - col[1], o[2] - col[2]) > 60)) out.push(col);
      if (out.length === count) break;
    }
    return out.map((c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""));
  }

  async function paletteModal(url) {
    toast("🎨 Reading colors…");
    const cols = palette(await loadSource(url));
    if (!cols.length) throw new Error("No colors found");
    const r = ui();
    r.querySelector(".backdrop")?.remove();
    const bd = el("div", "backdrop");
    const card = el("div", "card");
    card.append(el("h2", null, "🎨 Color Palette"));
    const grid = el("div", "sw");
    for (const hex of cols) {
      const lum = parseInt(hex.slice(1, 3), 16) * 0.299 + parseInt(hex.slice(3, 5), 16) * 0.587 + parseInt(hex.slice(5, 7), 16) * 0.114;
      const b = el("button", null, hex.toUpperCase());
      b.style.background = hex;
      b.style.color = lum > 150 ? "#111" : "#fff";
      b.onclick = () => copyText(hex.toUpperCase(), `${hex.toUpperCase()} copied`);
      grid.append(b);
    }
    card.append(grid);
    const row = el("div", "row");
    const all = el("button", "btn go", "Copy all");
    all.onclick = () => copyText(cols.map((c) => c.toUpperCase()).join(", "), "Palette copied");
    const close = el("button", "btn", "Close");
    close.onclick = () => bd.remove();
    row.append(close, all);
    card.append(row);
    bd.append(card);
    bd.onclick = (e) => { if (e.target === bd) bd.remove(); };
    r.append(bd);
  }

  async function optionsModal(url) {
    toast("⏳ Loading image…");
    const src = await loadSource(url);
    const r = ui();
    r.querySelector(".toast")?.remove();
    r.querySelector(".backdrop")?.remove();

    const bd = el("div", "backdrop");
    bd.innerHTML = `
      <div class="card">
        <h2>🎛️ Save with options</h2>
        <label>Format</label>
        <select class="fmt">
          <option value="png">PNG (lossless)</option>
          <option value="jpeg">JPEG (smaller)</option>
          <option value="webp">WebP (modern)</option>
          <option value="bmp">BMP (raw)</option>
          <option value="ico">ICO (multi-size icon)</option>
        </select>
        <div class="qrow"><label>Quality · <b class="qv"></b></label><input class="q" type="range" min="10" max="100" step="1"></div>
        <div class="srow">
          <label>Size</label>
          <div class="chips">
            <button class="chip" data-s="1">100%</button><button class="chip" data-s="0.75">75%</button>
            <button class="chip" data-s="0.5">50%</button><button class="chip" data-s="0.25">25%</button>
          </div>
          <div class="dims" style="margin-top:8px"><input class="w" type="number" min="1" max="16384"><span>×</span><input class="h" type="number" min="1" max="16384"></div>
          <label class="lock"><input class="lk" type="checkbox" checked> Lock aspect ratio</label>
        </div>
        <div class="thumb"><img></div>
        <div class="info"></div>
        <div class="row"><button class="btn cancel">Cancel</button><button class="btn go save">Save</button></div>
      </div>`;
    r.append(bd);

    const $ = (s) => bd.querySelector(s);
    const fmt = $(".fmt"), q = $(".q"), qv = $(".qv"), wI = $(".w"), hI = $(".h"), lk = $(".lk"), info = $(".info"), img = $(".thumb img");
    const ratio = src.width / src.height;
    let w = src.width, h = src.height, blob = null, thumbUrl = null, timer = null, seq = 0;

    fmt.value = state.last.format;
    q.value = Math.round(state.last.quality * 100);

    const chips = [...bd.querySelectorAll(".chip")];
    const sync = () => {
      wI.value = w; hI.value = h;
      qv.textContent = `${q.value}%`;
      const f = fmt.value;
      $(".qrow").style.display = f === "jpeg" || f === "webp" ? "" : "none";
      $(".srow").style.display = f === "ico" ? "none" : "";
      chips.forEach((c) => c.classList.toggle("on", Math.round(src.width * c.dataset.s) === w && Math.round(src.height * c.dataset.s) === h));
    };

    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const my = ++seq;
        info.textContent = "…";
        try {
          const b = await render(src, { format: fmt.value, width: w, height: h, quality: q.value / 100 });
          if (my !== seq) return;
          blob = b;
          if (thumbUrl) URL.revokeObjectURL(thumbUrl);
          thumbUrl = fmt.value === "bmp" || fmt.value === "ico" ? null : URL.createObjectURL(b);
          img.src = thumbUrl || url;
          info.textContent = fmt.value === "ico" ? `16–256 px · ${fmtSize(b.size)}` : `${src.width}×${src.height} → ${w}×${h} · ${fmtSize(b.size)}`;
        } catch (e) { if (my === seq) info.textContent = "Preview failed"; }
      }, 150);
    };

    const close = () => { clearTimeout(timer); if (thumbUrl) URL.revokeObjectURL(thumbUrl); document.removeEventListener("keydown", onKey, true); bd.remove(); };
    const onKey = (e) => {
      if (e.key === "Escape") { e.stopPropagation(); close(); }
      if (e.key === "Enter" && e.target !== fmt) { e.stopPropagation(); $(".save").click(); }
    };
    document.addEventListener("keydown", onKey, true);

    chips.forEach((c) => c.onclick = () => {
      w = Math.max(1, Math.round(src.width * c.dataset.s));
      h = Math.max(1, Math.round(src.height * c.dataset.s));
      sync(); refresh();
    });
    wI.oninput = () => { w = Math.max(1, +wI.value || 1); if (lk.checked) { h = Math.max(1, Math.round(w / ratio)); hI.value = h; } chips.forEach((c) => c.classList.remove("on")); refresh(); };
    hI.oninput = () => { h = Math.max(1, +hI.value || 1); if (lk.checked) { w = Math.max(1, Math.round(h * ratio)); wI.value = w; } chips.forEach((c) => c.classList.remove("on")); refresh(); };
    q.oninput = () => { qv.textContent = `${q.value}%`; refresh(); };
    fmt.onchange = () => { sync(); refresh(); };
    $(".cancel").onclick = close;
    bd.onclick = (e) => { if (e.target === bd) close(); };

    $(".save").onclick = async () => {
      try {
        const f = fmt.value;
        const out = blob || await render(src, { format: f, width: w, height: h, quality: q.value / 100 });
        const resized = f !== "ico" && (w !== src.width || h !== src.height);
        const name = fileName(url, EXT[f], resized ? `-${w}x${h}` : "");
        save(out, name);
        state.last = { format: f, quality: q.value / 100 };
        chrome.storage.sync.set({ last: state.last });
        close();
        toast(`✅ Saved ${name} · ${fmtSize(out.size)}`);
      } catch (e) { toast(`❌ ${e.message}`); }
    };

    sync(); refresh();
  }

  async function bulkZip() {
    const seen = new Set();
    const urls = [...document.images]
      .filter((i) => i.naturalWidth > 80 && i.naturalHeight > 80)
      .map((i) => i.currentSrc || i.src)
      .filter((u) => /^(https?|data|blob):/.test(u) && !seen.has(u) && seen.add(u));
    if (!urls.length) throw new Error("No downloadable images on this page");

    const files = [], names = new Set();
    let done = 0, next = 0;
    bar(`⏳  FETCHING ${urls.length} IMAGES`, 0, true);

    const worker = async () => {
      while (next < urls.length) {
        const url = urls[next++];
        try {
          const blob = await getBlob(url);
          const sub = (blob.type.split("/")[1] || "png").replace("jpeg", "jpg").replace(/\+.*/, "");
          let name = fileName(url, sub), n = 1;
          while (names.has(name)) name = fileName(url, sub, `-${++n}`);
          names.add(name);
          files.push({ name, data: new Uint8Array(await blob.arrayBuffer()) });
        } catch {}
        bar(`⏳  FETCHING ${++done} / ${urls.length}`, done / urls.length, true);
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);

    if (!files.length) throw new Error("Every image failed to download");
    const slug = (document.title || location.hostname).replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "page";
    save(makeZip(files), `${slug}-images.zip`);
    bar(`✅  ZIPPED ${files.length} / ${urls.length} IMAGES`);
  }

  let prevEl = null, prevTimer = null;

  document.addEventListener("mouseover", (e) => {
    if (!state.preview) return;
    const img = e.target instanceof Element ? e.target.closest("img") : null;
    if (!img || img.naturalWidth < 80 || img.id === "__sit-host__") return;
    clearTimeout(prevTimer);
    prevTimer = setTimeout(() => {
      prevEl?.remove();
      const card = el("div", "prev");
      const big = el("img");
      big.src = img.currentSrc || img.src;
      card.append(big, el("div", null, `${img.naturalWidth} × ${img.naturalHeight}`));
      ui().append(card);
      prevEl = card;
      requestAnimationFrame(() => card.classList.add("in"));
    }, 600);
  });

  document.addEventListener("mouseout", (e) => {
    if (!(e.target instanceof Element) || !e.target.closest("img")) return;
    clearTimeout(prevTimer);
    prevEl?.remove();
    prevEl = null;
  });
})();
