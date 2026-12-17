import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const websiteDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(websiteDir, '..');
const distDir = path.join(websiteDir, 'dist');
const buildScript = path.join(__dirname, 'build.mjs');

function parsePort(argv) {
  const idx = argv.indexOf('--port');
  if (idx !== -1 && argv[idx + 1]) {
    const n = Number.parseInt(argv[idx + 1], 10);
    if (Number.isFinite(n) && n > 0 && n < 65536) return n;
  }
  const envPort = Number.parseInt(process.env.PORT ?? '', 10);
  return Number.isFinite(envPort) && envPort > 0 ? envPort : 4321;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

function runBuild() {
  try {
    execFileSync(process.execPath, [buildScript], {
      cwd: websiteDir,
      stdio: 'inherit',
    });
  } catch (err) {
    console.error('[dev] Build failed:', err.message);
  }
}

function resolveFile(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const safeRel = path.normalize(clean).replace(/^(\.\.(\/|\\|$))+/, '');
  const candidate = path.join(distDir, safeRel);

  if (!candidate.startsWith(distDir)) return null;

  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    return candidate;
  }

  const indexHtml = path.join(candidate, 'index.html');
  if (fs.existsSync(indexHtml) && fs.statSync(indexHtml).isFile()) {
    return indexHtml;
  }

  const htmlFile = `${candidate}.html`;
  if (fs.existsSync(htmlFile) && fs.statSync(htmlFile).isFile()) {
    return htmlFile;
  }

  return null;
}

runBuild();

const port = parsePort(process.argv.slice(2));
const server = http.createServer((req, res) => {
  const method = req.method ?? 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const filePath = resolveFile(req.url ?? '/');
  if (!filePath) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? 'application/octet-stream';
  const stat = fs.statSync(filePath);

  if (ext === '.mp4' && req.headers.range) {
    const match = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
    if (match) {
      const start = Number.parseInt(match[1], 10);
      const end = match[2] ? Number.parseInt(match[2], 10) : stat.size - 1;
      if (start < stat.size && end < stat.size && start <= end) {
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${stat.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': end - start + 1,
          'Content-Type': contentType,
        });
        if (method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(filePath, { start, end }).pipe(res);
        return;
      }
    }
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Accept-Ranges': ext === '.mp4' ? 'bytes' : 'none',
    'Cache-Control': 'no-cache',
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`[dev] VibeCheck site preview running at http://127.0.0.1:${port}/`);
  console.log(`[dev] Guide preview at http://127.0.0.1:${port}/guide`);
  console.log(`[dev] Changelog preview at http://127.0.0.1:${port}/changelog`);
});

let rebuildTimer = null;
function scheduleRebuild(label) {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(() => {
    console.log(`[dev] Rebuilding (${label})...`);
    runBuild();
  }, 150);
}

const watchTargets = [
  path.join(websiteDir, 'src'),
  path.join(repoRoot, 'README.md'),
  path.join(repoRoot, 'Resources', 'Info.plist'),
];

for (const target of watchTargets) {
  if (!fs.existsSync(target)) continue;
  try {
    fs.watch(target, { recursive: fs.statSync(target).isDirectory() }, (_evt, name) => {
      scheduleRebuild(name ? String(name) : path.basename(target));
    });
  } catch {
    // Non-fatal if recursive watch isn't supported on a platform
  }
}
