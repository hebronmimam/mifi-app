// Makes app.mock.js: the app's real app.js with one hook added before its closing line, so data-left.js can reach
// the app's helpers and run after its paints. Run again after app.js changes: node make.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const src = readFileSync(new URL('../../../app/src/main/assets/web/app.js', import.meta.url), 'utf8');
const end = src.lastIndexOf('})();');
const hook = `
window.__app = { S, fmt, esc, $, val, tog, openSheet, closeSheet, toast, haptic, what, reading, status, isRouter, devName, nav,
  after(name, f) {
    if (name === 'paintNow') { const o = paintNow; paintNow = function () { o.apply(this, arguments); f(); }; }
    if (name === 'renderUssd') { const o = renderUssd; renderUssd = function () { o.apply(this, arguments); f(); }; }
  } };
`;
writeFileSync(new URL('app.mock.js', import.meta.url), src.slice(0, end) + hook + src.slice(end));
console.log('app.mock.js written');
