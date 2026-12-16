import { sendError } from './response.js';

/**
 * Minimalist HTTP router supporting :param path segments and JSON body parsing.
 */
export class Router {
  constructor() {
    this.routes = [];
  }

  register(method, pattern, handler) {
    const paramNames = [];
    const regexPath = pattern.replace(/:([a-zA-Z0-9_]+)/g, (_, name) => {
      paramNames.push(name);
      return '([^/]+)';
    });
    const regex = new RegExp(`^${regexPath}$`);
    this.routes.push({ method: method.toUpperCase(), regex, paramNames, handler });
  }

  get(pattern, handler) {
    this.register('GET', pattern, handler);
  }

  post(pattern, handler) {
    this.register('POST', pattern, handler);
  }

  delete(pattern, handler) {
    this.register('DELETE', pattern, handler);
  }

  async handle(req, res) {
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      });
      res.end();
      return;
    }

    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    for (const route of this.routes) {
      if (route.method !== req.method) continue;
      const match = pathname.match(route.regex);
      if (!match) continue;

      const params = {};
      route.paramNames.forEach((name, idx) => {
        params[name] = decodeURIComponent(match[idx + 1]);
      });

      const query = Object.fromEntries(url.searchParams.entries());

      try {
        const body = await parseJsonBody(req);
        await route.handler({ req, res, params, query, body });
      } catch (err) {
        if (err && err.code === 'PAYLOAD_TOO_LARGE') {
          sendError(
            res,
            413,
            'Ukuran payload terlalu besar (maksimal 10MB). Gunakan presigned upload untuk file besar.',
            'PAYLOAD_TOO_LARGE'
          );
          return;
        }
        console.error(`[ERROR] ${req.method} ${pathname}:`, err);
        sendError(res, 500, 'Terjadi kesalahan pada server', 'INTERNAL_ERROR');
      }
      return;
    }

    sendError(res, 404, `Endpoint ${req.method} ${pathname} tidak ditemukan`, 'NOT_FOUND');
  }
}

const MAX_JSON_BODY_BYTES = 10 * 1024 * 1024; // 10MB

function parseJsonBody(req) {
  return new Promise((resolve, reject) => {
    if (req.method === 'GET' || req.method === 'HEAD') {
      resolve({});
      return;
    }
    if (req.body !== undefined) {
      if (typeof req.body === 'string') {
        try {
          resolve(JSON.parse(req.body));
        } catch {
          resolve({});
        }
        return;
      }
      resolve(typeof req.body === 'object' && req.body !== null ? req.body : {});
      return;
    }
    let totalBytes = 0;
    let rejected = false;
    const chunks = [];
    req.on('data', (chunk) => {
      if (rejected) return;
      totalBytes += chunk.length;
      if (totalBytes > MAX_JSON_BODY_BYTES) {
        rejected = true;
        const err = new Error('Payload too large');
        err.code = 'PAYLOAD_TOO_LARGE';
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (rejected) return;
      const raw = Buffer.concat(chunks).toString('utf8');
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
    req.on('error', (err) => {
      if (!rejected) reject(err);
    });
  });
}
