import 'dotenv/config';
import http from 'node:http';
import { createRouter } from './app.js';
import { startSchedulers } from './core/scheduler.js';

const PORT = Number(process.env.PORT || 3000);
const router = createRouter();

const server = http.createServer((req, res) => {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`[API] ${req.method} ${req.url} -> ${res.statusCode} (${ms}ms)`);
  });
  router.handle(req, res);
});

server.listen(PORT, () => {
  console.log(`Digimart Backend berjalan di http://localhost:${PORT}`);
  startSchedulers();
});
