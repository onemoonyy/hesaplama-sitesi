
import { calculations } from "./calculations.js";

const format = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 6 });
const money = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const text = (tag, content, cls) => Object.assign(document.createElement(tag), { textContent: content, className: cls ?? "" });

function showResult(box, rows) {
  const dl = document.createElement("dl");
  for (const r of rows) {
    const formatter = r.unit === "₺" ? money : format;
    const value = typeof r.value === "number" ? formatter.format(r.value) : r.value;
    dl.append(text("dt", r.label), text("dd", r.unit ? `${value} ${r.unit}` : value));
  }
  box.replaceChildren(dl);
}

function initCalculator(calc) {
  const form = document.getElementById("form");
  const box = document.getElementById("sonuc");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const raw = Object.fromEntries(new FormData(form));
    const values = Object.fromEntries(calc.inputs.map((i) => [i.id, i.type === "number" ? Number(raw[i.id]) : raw[i.id]]));
    try {
      showResult(box, calc.calculate(values));
    } catch (err) {
      box.replaceChildren(text("p", err.message, "hata"));
    }
  });
}

function initSearch(input) {
  input.addEventListener("input", () => {
    const q = input.value.trim().toLocaleLowerCase("tr");
    document.querySelectorAll(".kart").forEach((k) => { k.hidden = !k.textContent.toLocaleLowerCase("tr").includes(q); });
    document.querySelectorAll("section").forEach((s) => { s.hidden = !s.querySelector(".kart:not([hidden])"); });
  });
}

function initTheme(button) {
  const root = document.documentElement;
  const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches);
  const refresh = () => { button.textContent = isDark() ? "Gündüz modu" : "Gece modu"; };
  button.addEventListener("click", () => {
    const next = isDark() ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("tema", next); } catch { /* tercih saklanamıyorsa sorun değil */ }
    refresh();
  });
  refresh();
}

function initMenu(button) {
  const nav = document.getElementById("ana-menu");
  const groups = [...nav.querySelectorAll("details")];
  const closeAll = (except) => groups.forEach((d) => { if (d !== except) d.open = false; });

  button.addEventListener("click", () => {
    const open = nav.classList.toggle("acik");
    button.setAttribute("aria-expanded", String(open));
  });
  // Bir kategori açılınca diğerleri kapanır

  groups.forEach((d) => d.addEventListener("toggle", () => { if (d.open) closeAll(d); }));
  // Menü dışına tıklayınca veya Esc'ye basınca açık liste kapanır
  
  document.addEventListener("click", (e) => { if (!nav.contains(e.target)) closeAll(); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const openGroup = groups.find((d) => d.open);
    if (openGroup) { openGroup.open = false; openGroup.querySelector("summary").focus(); }
  });
}

const slug = document.body.dataset.slug;
if (slug) initCalculator(calculations.find((c) => c.slug === slug));
const search = document.getElementById("ara");
if (search) initSearch(search);
const themeButton = document.getElementById("tema");
if (themeButton) initTheme(themeButton);
const menuButton = document.getElementById("menu-ac");
if (menuButton) initMenu(menuButton);
