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
module.exports = { freePortSync, startServer };
