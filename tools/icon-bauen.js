// Logo „Zweig als K“ (Jakob, 25.12.2026): Zweig, Blatt und Sanddornbeeren ergeben ein K, weißer Grund, flach.
// Schreibt app/icon.svg, docs/icon.svg, docs/icon-512/192/180.png und app/icon-test-512.png (mit TEST-Schild).
// Aufruf: node tools/icon-bauen.js   (danach build-app.js und test-app-bauen.py)
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), W = path.join(__dirname, "..");
const ZWEIG = "#4A250C", BLATT = "#2E7D4F", BLATT2 = "#7DB894", BEERE = "#F07A14";
const blatt = (x, y, w, l, d, f) => `<path transform="translate(${x} ${y}) rotate(${w})" d="M0 0C${+(l * .22).toFixed(1)} ${-d} ${+(l * .66).toFixed(1)} ${+(-d * 1.02).toFixed(1)} ${l} 0C${+(l * .66).toFixed(1)} ${+(d * 1.02).toFixed(1)} ${+(l * .22).toFixed(1)} ${d} 0 0Z" fill="${f}"/>`;
const zeichen = `<path d="M158 104V408M158 286C214 270 254 228 284 176" fill="none" stroke="${ZWEIG}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
  ${blatt(278, 186, -50, 142, 42, BLATT)}
  ${blatt(158, 206, -52, 112, 32, BLATT2)}
  <g fill="${BEERE}"><circle cx="236" cy="304" r="44"/><circle cx="312" cy="350" r="52"/><circle cx="224" cy="386" r="36"/></g>`;
const svg = (rx, innen) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">\n  <rect width="512" height="512" rx="${rx}" fill="#fff"/>\n  ${innen}\n</svg>\n`;
const normal = `<g transform="translate(-4 0)">\n  ${zeichen}\n  </g>`;
const test = `<g transform="translate(256 200) scale(.8) translate(-260 -256)">${zeichen}</g><rect x="150" y="392" width="212" height="76" rx="38" fill="#E8590C"/><text x="259" y="448" text-anchor="middle" font-family="PJS" font-weight="800" font-size="50" letter-spacing="5" fill="#fff">TEST</text>`;
(async () => {
  for (const o of ["app/icon.svg", "docs/icon.svg", "docs/logo-k.svg"]) fs.writeFileSync(path.join(W, o), svg(112, normal));
  const f = fs.readFileSync(path.join(W, "docs/schriften/jakarta.woff2")).toString("base64"), b = await chromium.launch(), p = await b.newPage();
  const bild = async (innen, g, ziel) => { await p.setViewportSize({ width: g, height: g });
    await p.setContent(`<style>@font-face{font-family:PJS;src:url(data:font/woff2;base64,${f});font-weight:200 800}body{margin:0}svg{display:block;width:${g}px;height:${g}px}</style>` + svg(0, innen));
    await p.evaluate(() => document.fonts.load("800 50px PJS")); await p.screenshot({ path: path.join(W, ziel) }); };
  // Bei jedem neuen Logo auch den Dateinamen ändern (logo-k-…): iPhones behalten Symbole unter dem alten Namen
  for (const g of [512, 192, 180]) for (const n of ["logo-k", "icon"]) await bild(normal, g, `docs/${n}-${g}.png`);
  await bild(test, 512, "app/icon-test-512.png"); await b.close();
})();
