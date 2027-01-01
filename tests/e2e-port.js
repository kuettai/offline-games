// A free port for an e2e test's local server (dev-only, not shipped).
// freePortSync(): E2E_PORT if it is set and free; else the system picks a free one (bind 127.0.0.1:0,
// read the port back, let it go). Never 8765 (the local games app) or 8000. Synchronous, so a test can
// keep `const PORT = ...` at the top. Servers must bind 127.0.0.1 only.
// startServer(dir, port): python3 -m http.server on 127.0.0.1; resolves when the port answers.
const { execFileSync, spawn } = require('child_process');
const net = require('net');

const PROBE = 'const s=require("net").createServer();s.once("error",()=>process.stdout.write("0"));' +
  's.listen(+process.argv[1],"127.0.0.1",()=>{process.stdout.write(String(s.address().port));s.close();});';
function probe(port) { return +execFileSync(process.execPath, ['-e', PROBE, String(port)], { encoding: 'utf8' }) || 0; }
function freePortSync() {
  const want = +process.env.E2E_PORT;
  if (want && want !== 8765 && want !== 8000 && probe(want) === want) return want;
  for (let i = 0; i < 20; i++) { const p = probe(0); if (p && p !== 8765 && p !== 8000) return p; }
  throw new Error('no free port');
}
function answers(port) {
  return new Promise((res) => { const c = net.connect(port, '127.0.0.1'); c.once('connect', () => { c.end(); res(true); }); c.once('error', () => res(false)); });
}
async function startServer(dir, port) {
  const proc = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dir], { stdio: 'ignore' });
  for (let i = 0; i < 50 && !(await answers(port)); i++) await new Promise((r) => setTimeout(r, 100));
  return proc;
}

// serveStatic(dir): the same files as startServer, served from this node process on 127.0.0.1. For a test that
// must not flake on a busy machine: no python child that can die or lose a bind race, no sleep until it answers.
// It binds E2E_PORT if that is free, else port 0 (the system picks, so nothing can take the port between the
// pick and the bind). Resolves { port, kill() } once it listens. Folders serve index.html; a folder URL with no
// slash is sent to the slash URL; no-cache, so a reload always fetches the file again.
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.txt': 'text/plain', '.md': 'text/plain' };
function serveStatic(dir) {
  const http = require('http'), fs = require('fs'), path = require('path');
  const base = path.resolve(dir);
  const server = http.createServer((req, res) => {
    let rel;
    try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); res.end(); return; }
    let file = path.join(base, rel);
    if (file !== base && !file.startsWith(base + path.sep)) { res.writeHead(403); res.end(); return; }
    fs.stat(file, (err, st) => {
      if (!err && st.isDirectory()) {
        if (!rel.endsWith('/')) { res.writeHead(301, { Location: rel + '/' }); res.end(); return; }
        file = path.join(file, 'index.html');
      }
      fs.readFile(file, (e2, body) => {
        if (e2) { res.writeHead(404); res.end(); return; }
        res.writeHead(200, { 'Content-Type': TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': body.length, 'Cache-Control': 'no-cache' });
        res.end(req.method === 'HEAD' ? undefined : body);
      });
    });
  });
  const listen = (port) => new Promise((res, rej) => {
    const onErr = (e) => { server.removeListener('listening', onOk); rej(e); };
    const onOk = () => { server.removeListener('error', onErr); res(); };
    server.once('error', onErr).once('listening', onOk);
    server.listen(port, '127.0.0.1');
  });
  const want = +process.env.E2E_PORT;
  const ok = want && want !== 8765 && want !== 8000;
  return (ok ? listen(want).catch(() => listen(0)) : listen(0)).then(() => ({
    port: server.address().port,
    kill() { if (server.closeAllConnections) server.closeAllConnections(); server.close(); },
  }));
}
module.exports = { freePortSync, startServer, serveStatic };
