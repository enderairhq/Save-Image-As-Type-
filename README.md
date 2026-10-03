<div align="center">

# 🖼️ Save Image As Type

**The ultimate right-click image toolkit for Edge & Chrome.**
Convert, resize with live preview, copy, grab palettes, QR, reverse search, and ZIP a whole page of images.

![Version](https://img.shields.io/badge/version-3.0-6a5cff)
![Manifest](https://img.shields.io/badge/manifest-v3-green)
![License](https://img.shields.io/badge/license-MIT-purple)

</div>

---

## ✨ Features

| Feature | Description |
|---|---|
| 💾 **Format Conversion** | PNG, JPEG, WebP, BMP, and multi-size ICO (16–256 px) |
| 🎛️ **Save with Options** | Format, quality slider, preset or custom size with aspect lock, live thumbnail and exact file size before you save |
| 📋 **Copy** | Image to clipboard, image URL, or Base64 data URL |
| 🎨 **Color Palette** | Pull the dominant colors, click a swatch to copy its hex |
| 📱 **QR Code** | Encodes the image URL into a downloadable PNG |
| 🔍 **Reverse Search** | Google Lens, Bing, TinEye, Yandex |
| 📦 **ZIP All Images** | Every image on the page in one ZIP, fetched in parallel with a progress bar |
| 👁️ **Hover Preview** | Full-size preview with dimensions, toggle from the right-click menu |

### What's new in 3.0

- Cross-origin images now convert instead of falling back to the original file
- Real BMP output (browsers silently produce PNG for `image/bmp`)
- SVG support, iframe support, remembers your last format and quality
- UI lives in an isolated shadow DOM so page CSS can't break it
- No more duplicate actions after repeated clicks
- Dropped the unneeded `tabs` permission

---

## 🚀 Install (Manual)

1. **Download** this repo → `Code` → `Download ZIP`, then extract
2. Open `edge://extensions/` or `chrome://extensions/`
3. Turn on **Developer mode**
4. **Load unpacked** → select the extracted folder
5. Right-click any image ✅

---

## 📋 Menu

**Right-click an image**
```
💾 Save image as type ▶ PNG / JPEG / WebP / BMP / ICO
🎛️ Save with options…
📋 Copy ▶ Image / URL / Base64
🎨 Extract color palette
📱 Save as QR code
🔍 Search image on… ▶ Google Lens / Bing / TinEye / Yandex
```

**Right-click the page**
```
📦 Download all images (ZIP)
👁️ Hover preview (toggle)
```

---

## 🗂️ Structure

```
├── manifest.json   # Manifest V3 config
├── background.js   # Context menus, routing, CORS-free image fetching
├── content.js      # Encoders (BMP/ICO/ZIP), UI, palette, preview
└── icons/
```

---

## 📄 License

MIT
