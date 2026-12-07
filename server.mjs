// Servidor local mínimo (sem dependências). Uso: node server.mjs  →  http://localhost:3000
import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join, normalize } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url)); const port = Number(process.env.PORT) || 3000;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml' };
createServer(async (req, res) => {
  try { let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (p === '/' || p === '\\') p = '/index.html'; if (p.includes('..')) throw 0;
    const data = await readFile(join(root, p)); res.writeHead(200, { 'Content-Type': types[extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(data);
  } catch { res.writeHead(404); res.end('Não encontrado'); }
}).listen(port, () => console.log(`\nCris Doces Gestão rodando em http://localhost:${port}\nPara parar: pressione Ctrl + C\n`));
