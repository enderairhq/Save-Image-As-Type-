const DEFAULTS = { preview: true, delay: 600, template: "{name}{suffix}" };
const $ = (id) => document.getElementById(id);
const pad = (n) => String(n).padStart(2, "0");

function example(t) {
  const d = new Date();
  const map = {
    name: "sunset", suffix: "-800x600", domain: "example.com",
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`, w: 800, h: 600
  };
  return t.replace(/\{(\w+)\}/g, (m, k) => (k in map ? map[k] : m)).replace(/[\\/:*?"<>|]+/g, "_") + ".png";
}

let flash;
function saved() {
  $("ok").classList.add("on");
  clearTimeout(flash);
  flash = setTimeout(() => $("ok").classList.remove("on"), 1200);
}

function fill(v) {
  $("preview").checked = v.preview;
  $("delay").value = v.delay;
  $("template").value = v.template;
  $("ex").textContent = "→ " + example(v.template);
}

function persist() {
  const v = {
    preview: $("preview").checked,
    delay: Math.min(3000, Math.max(0, parseInt($("delay").value, 10) || 0)),
    template: $("template").value.trim() || DEFAULTS.template
  };
  $("ex").textContent = "→ " + example(v.template);
  chrome.storage.sync.set(v, saved);
}

chrome.storage.sync.get(DEFAULTS, fill);
["preview", "delay", "template"].forEach((id) => $(id).addEventListener("input", persist));
$("reset").onclick = () => chrome.storage.sync.set(DEFAULTS, () => { fill(DEFAULTS); saved(); });
