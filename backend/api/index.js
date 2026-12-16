import { createRouter } from '../src/app.js';

const router = createRouter();

export default function handler(req, res) {
  return router.handle(req, res);
}
