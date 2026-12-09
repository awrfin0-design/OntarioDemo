// Copies the latest app build into the native project as a JS string module.
// Run after every `python3 build.py` in app-redesign: `npm run sync-web`.
// three.js and the Inter font are inlined from web/vendor, so the app needs no network.
const fs = require('fs'), path = require('path');
const V = f => path.join(__dirname, '../web/vendor', f);
const src = path.join(__dirname, '../../../app-redesign/road-spatial-crystal.html');
let html = fs.readFileSync(src, 'utf8');

const three = fs.readFileSync(V('three.r128.min.js'), 'utf8');
// Every loader in the app checks window.THREE first, so loading it in <head> means they never fetch it.
if (!html.includes('</head>')) throw new Error('no </head> in build');
html = html.replace('</head>', () => '<script>' + three.replace(/<\/script/gi, '<\\/script') + '</script></head>');

const faces = [400, 500, 600, 700, 800, 900].map(w =>
  `@font-face{font-family:'Inter';font-style:normal;font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(V(`inter-${w}.woff2`)).toString('base64')}) format('woff2')}`).join('');
html = html.replace(/<link[^>]*fonts\.(googleapis|gstatic)\.com[^>]*>/g, '');
// the prototype's demo controls (theme toggle, Skip intro, +XP, +1 day) are hidden in the store app
html = html.replace('</head>', `<style>${faces}.demo-bar{display:none!important}</style></head>`);

const left = (html.match(/<link[^>]*https:\/\/fonts\.[a-z.]+/g) || []);
if (left.length) throw new Error('still loads from the network: ' + left.join(', '));
fs.writeFileSync(path.join(__dirname, '../web/app-html.js'), 'module.exports = ' + JSON.stringify(html) + ';\n');
console.log('synced', (html.length / 1024 | 0) + ' KB, offline');
