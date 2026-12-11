const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');

const assets = new Map([
  ['/', ['public/index.html', 'text/html']],
  ['/styles.css', ['public/styles.css', 'text/css']],
  ['/app.js', ['public/app.js', 'text/javascript']],
  ['/bill.js', ['bill.js', 'text/javascript']],
  ['/menu.json', ['menu.json', 'application/json']],
]);
const port = process.env.PORT || 3000;

http.createServer(async (req, res) => {
  const asset = assets.get(req.url);
  if (!asset || req.method !== 'GET') {
    res.writeHead(404).end();
    return;
  }
  try {
    const [file, type] = asset;
    const data = await fs.readFile(path.join(__dirname, file));
    res.writeHead(200, { 'Content-Type': type + '; charset=utf-8' }).end(data);
  } catch {
    res.writeHead(500).end('Unable to load the demo.');
  }
}).listen(Number(port), '127.0.0.1', () => console.log('Kopi Corner: http://127.0.0.1:' + port));
