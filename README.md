<div align="center">

# 🖼️ Save Image As Type

**The ultimate right-click image tool for Edge & Chrome.**  
Convert formats, resize, copy, QR code, reverse search, and bulk download — all from one extension.

![Version](https://img.shields.io/badge/version-2.0-blue)
![Manifest](https://img.shields.io/badge/manifest-v3-green)
![License](https://img.shields.io/badge/license-MIT-purple)

</div>

---

## ✨ Features

| Feature | Description |
|---|---|
| 🖼️ **Format Conversion** | Save any image as PNG, JPEG, WebP, or BMP |
| 📐 **Resize Before Saving** | Pick 100%, 75%, 50%, or 25% before downloading |
| 📋 **Copy to Clipboard** | One click — animated top bar confirms it |
| 📱 **QR Code Generator** | Encodes the image URL into a downloadable QR PNG |
| 🔍 **Reverse Image Search** | Search instantly on Google Lens, Bing, or TinEye |
| 📦 **Bulk Download** | Download every image on the page at once |
| 👁️ **Hover Preview** | Hover any image for a fullscreen preview + dimensions |

---

## 🚀 Install (Manual)

> No store listing yet — install it in 30 seconds:

1. **Download** this repo → click `Code` → `Download ZIP`
2. **Extract** the ZIP folder
3. Open **Edge** → go to `edge://extensions/` &nbsp;|&nbsp; or **Chrome** → `chrome://extensions/`
4. Toggle on **Developer mode** (top right)
5. Click **Load unpacked** → select the extracted folder
6. Done! Right-click any image to see the menu ✅

---

## 📋 How to Use

**Right-click any image:**
```
Save image as type  ▶  →  PNG / JPEG / WebP / BMP
📐 Save with resize...    →  Opens format + size picker
📱 Save as QR Code (PNG)  →  Auto-downloads QR as PNG
📋 Copy image to clipboard →  Copies + shows top bar
🔍 Search image on...   ▶  →  Google Lens / Bing / TinEye
```

**Right-click anywhere on page:**
```
📦 Download all images on page  →  Bulk downloads everything
```

**Hover over any image:**
```
👁️ Full-size preview appears with image dimensions
```

---

## 🗂️ File Structure

```
save-image-as-type/
├── manifest.json      # Extension config (Manifest V3)
├── background.js      # Context menu setup & click handling
├── content.js         # All features: convert, QR, copy, preview, bulk
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

---

## 🛠️ Built With

- Manifest V3
- Canvas API (image conversion & resizing)
- Clipboard API (copy to clipboard)
- [api.qrserver.com](https://api.qrserver.com) (QR code generation)

---

## 📄 License

MIT — free to use, modify, and distribute.
