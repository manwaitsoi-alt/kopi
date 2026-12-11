const { readFileSync, writeFileSync, mkdirSync } = require('node:fs');
const { join } = require('node:path');

const read = (file) => readFileSync(join(__dirname, file), 'utf8');
const script = (file) => '<script>' + read(file).replace(/<\/script/gi, '<\\/script') + '</script>';
const menu = read('menu.json').replace(/</g, '\\u003c');
const html = read('public/index.html')
  .replace('<link rel="stylesheet" href="/styles.css">', () => '<style>' + read('public/styles.css') + '</style>')
  .replace('<script defer src="/bill.js"></script>', '')
  .replace('<script defer src="/app.js"></script>', '')
  .replace('</body>', () => '<script type="application/json" id="embedded-menu">' + menu + '</script>'
    + script('bill.js') + script('public/app.js') + '</body>');

mkdirSync(join(__dirname, 'dist'), { recursive: true });
writeFileSync(join(__dirname, 'dist', 'Kopi-Corner-Demo.html'), html);
console.log('Open dist/Kopi-Corner-Demo.html in your browser.');
