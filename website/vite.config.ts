import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');

function repoAutoSyncPlugin(): Plugin {
  return {
    name: 'vibecheck-repo-auto-sync',
    configureServer(server) {
      const watchTargets = [
        path.join(repoRoot, 'README.md'),
        path.join(repoRoot, 'Resources', 'Info.plist'),
      ];

      let debounceTimer: ReturnType<typeof setTimeout> | null = null;
      let isSyncing = false;
      const watchers: fs.FSWatcher[] = [];

      const runSync = (changedFile: string) => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          if (isSyncing) return;
          isSyncing = true;
          server.config.logger.info(
            `[sync-data] Detected change in ${path.basename(changedFile)}, syncing repo metadata...`
          );
          execFile(
            process.execPath,
            [path.join(__dirname, 'scripts', 'sync-data.mjs')],
            { cwd: __dirname },
            (err, stdout, stderr) => {
              isSyncing = false;
              if (err) {
                server.config.logger.error(`[sync-data] Sync failed: ${stderr || err.message}`);
                return;
              }
              if (stdout.trim()) {
                server.config.logger.info(stdout.trim());
              }
            }
          );
        }, 200);
      };

      for (const target of watchTargets) {
        if (!fs.existsSync(target)) continue;
        try {
          const watcher = fs.watch(target, () => runSync(target));
          watchers.push(watcher);
        } catch {
          // Ignore watch errors in constrained environments
        }
      }

      server.httpServer?.once('close', () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        for (const watcher of watchers) {
          watcher.close();
        }
      });

      // Ensure clean multi-page route resolution in dev
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/guide' || req.url === '/guide/') {
          req.url = '/guide/index.html';
        } else if (req.url === '/changelog' || req.url === '/changelog/') {
          req.url = '/changelog/index.html';
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), repoAutoSyncPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        main: path.resolve(__dirname, 'index.html'),
        guide: path.resolve(__dirname, 'guide/index.html'),
        changelog: path.resolve(__dirname, 'changelog/index.html'),
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 4321,
  },
  preview: {
    host: '127.0.0.1',
    port: 4321,
  },
});
