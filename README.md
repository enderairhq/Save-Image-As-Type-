<div align="center">

# 🖼️ Save Image As Type

**The ultimate right-click image toolkit for Edge & Chrome.**
Convert, edit, resize with live preview, copy, grab palettes, inspect, QR, reverse search, and ZIP a whole page of images.

![Version](https://img.shields.io/badge/version-3.1-6a5cff)
![Manifest](https://img.shields.io/badge/manifest-v3-green)
![License](https://img.shields.io/badge/license-MIT-purple)

</div>

---

## ✨ Features

| Feature | Description |
|---|---|
| 💾 **Format Conversion** | PNG, JPEG, WebP, BMP, and multi-size ICO (16–256 px) |
| 🎛️ **Edit & Save** | Rotate, flip, grayscale, quality slider, preset or custom size with aspect lock, live thumbnail, exact file size and % change vs. the original |
| 📋 **Copy** | Image to clipboard, image URL, or Base64 data URL |
| 🎨 **Color Palette** | Dominant colors, click a swatch to copy its hex |
| ℹ️ **Image Info** | Dimensions, aspect ratio, megapixels, file size, MIME type, source |
| 📱 **QR Code** | Encodes the image URL into a downloadable PNG |
| 🔍 **Reverse Search** | Google Lens, Bing, TinEye, Yandex |
| 📦 **ZIP All Images** | Original files or batch-converted to PNG / JPEG / WebP, parallel fetch with progress bar |
| 👁️ **Hover Preview** | Full-size preview with dimensions, adjustable delay |
| ⌨️ **Shortcuts** | `Alt+Shift+S` saves the hovered image in your last used format, `Alt+Shift+P` toggles preview (rebind at `chrome://extensions/shortcuts`) |
| ⚙️ **Settings** | Preview toggle and delay, file name template with `{name} {suffix} {domain} {date} {time} {w} {h}` |

### What's new in 3.1

- Edit & save: rotate, flip, grayscale; BMP/ICO now get a real thumbnail
- Image info panel, batch-convert ZIP, quick-save shortcut, settings page with file name templates
- Fixed: Save right after changing format could write the previous format's data
- Fixed: after reloading the extension, open tabs needed a refresh before the menu worked again
- Fixed: Copy image could fail on slow loads, Enter in a dropdown triggered Save, no Esc on the palette, oversized canvases, bad ZIP extensions
- Preview hides on click, right-click and scroll, and stays out of the way while a dialog is open

### 3.0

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
🎛️ Edit & save…
📋 Copy ▶ Image / URL / Base64
🎨 Extract color palette
ℹ️ Image info
📱 Save as QR code
🔍 Search image on… ▶ Google Lens / Bing / TinEye / Yandex
```

**Right-click the page**
```
📦 Download all images (ZIP) ▶ Original / PNG / JPEG / WebP
👁️ Hover preview (toggle)
⚙️ Extension settings
```

---

## 🗂️ Structure

```
├── manifest.json   # Manifest V3 config
├── background.js   # Context menus, routing, CORS-free image fetching
├── content.js      # Encoders (BMP/ICO/ZIP), UI, palette, preview
├── options.html    # Settings page
├── options.js
└── icons/
```

---

## 📄 License

MIT
