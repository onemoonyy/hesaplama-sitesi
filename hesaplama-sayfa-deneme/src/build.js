// burası dist/ klasörüne her hesaplama için ayrı bir HTML sayfası üretiyor!!
import { mkdir, writeFile, copyFile, rm, readFile } from "node:fs/promises";
import { calculations } from "./calculations.js";

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const categories = [...new Set(calculations.map((c) => c.category))];

// Üst menü: her kategori açılır bir liste, altında o kategorideki hesaplamaların bağlantıları.
const menu = (activeSlug) => `<nav id="ana-menu" class="ana-menu" aria-label="Hesaplama kategorileri">${categories.map((cat) => {
  const items = calculations.filter((c) => c.category === cat);
  return `<details class="kat"><summary>${esc(cat)}</summary><ul>${items.map((c) =>
    `<li><a href="${c.slug}.html"${c.slug === activeSlug ? ' aria-current="page"' : ""}>${esc(c.title)}</a></li>`).join("")}</ul></details>`;
}).join("")}</nav>`;

const page = ({ title, description, slug = "", body }) => `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<script>document.documentElement.classList.add("js");try{var t=localStorage.getItem("tema");if(t==="dark"||t==="light")document.documentElement.dataset.theme=t}catch(e){}</script>
<link rel="stylesheet" href="style.css">
</head>
<body data-slug="${esc(slug)}">
<header class="ust"><div class="kap ust-ic">
<a class="marka" href="index.html">Hesaplama Aracı</a>
<button type="button" id="menu-ac" class="tema menu-dugme" aria-expanded="false" aria-controls="ana-menu">Menü</button>
<button type="button" id="tema" class="tema">Gece modu</button>
${menu(slug)}
</div></header>
<main class="kap">${body}</main>
<script src="app.js" defer></script>
</body>
</html>`;

const field = (i) => {
  const id = esc(i.id);
  const control = i.type === "select"
    ? `<select id="${id}" name="${id}">${i.options.map(([v, l]) => `<option value="${esc(v)}"${String(v) === i.default ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`
    : `<input id="${id}" name="${id}" type="${i.type}" required autocomplete="off"${i.type === "number" ? ' step="any" inputmode="decimal"' : ""}${i.placeholder ? ` placeholder="${esc(i.placeholder)}"` : ""}>`;
  return `<div class="alan"><label for="${id}">${esc(i.label)}</label>${control}</div>`;
};

const calcPage = (c) => page({
  title: `${c.title} | Hesaplama Aracı`, description: c.description, slug: c.slug,
  body: `<p><a href="index.html">Tüm hesaplamalar</a></p>
<h1>${esc(c.title)}</h1><p class="alt">${esc(c.description)}</p>${c.note ? `<p class="alt">${esc(c.note)}</p>` : ""}
<div class="duzen">
<form id="form" class="panel" novalidate>${c.inputs.map(field).join("")}<button type="submit">Hesapla</button></form>
<div id="sonuc" class="panel" aria-live="polite"><p class="alt">Değerleri girip Hesapla'ya basın.</p></div>
</div>`,
});

const indexPage = page({
  title: "Hesaplama Aracı", description: "Sağlık, finans, matematik, zaman, eğitim ve birim dönüştürme için ücretsiz hesaplama araçları.",
  body: `<h1>Hesaplama aracı</h1><p class="alt">${calculations.length} hesaplama, tek yerde.</p>
<label for="ara">Hesaplama ara</label><input id="ara" type="search" placeholder="örn. kredi, kilo, saat">
${categories.map((cat) => `<section><h2>${esc(cat)}</h2><div class="izgara">${calculations.filter((c) => c.category === cat)
    .map((c) => `<a class="kart" href="${c.slug}.html"><strong>${esc(c.title)}</strong><span>${esc(c.description)}</span></a>`).join("")}</div></section>`).join("")}`,
});

await rm("dist", { recursive: true, force: true });
await mkdir("dist");
await writeFile("dist/index.html", indexPage);
for (const c of calculations) await writeFile(`dist/${c.slug}.html`, calcPage(c));
// Tarayıcıda file:// ile de çalışsın diye modülleri tek bir klasik script'te birleştiriyoruz.
const calcSrc = (await readFile("src/calculations.js", "utf8")).replace(/^export /gm, "");
const appSrc = (await readFile("src/app.js", "utf8")).replace(/^import .*;\r?\n/m, "");
await writeFile("dist/app.js", `(() => {\n${calcSrc}\n${appSrc}\n})();\n`);
await copyFile("public/style.css", "dist/style.css");
console.log(`${calculations.length + 1} sayfa üretildi: dist/`);
