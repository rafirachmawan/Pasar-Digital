import 'dotenv/config';
import http from 'node:http';
import { Router } from './core/router.js';
import { sendSuccess } from './core/response.js';
import { registerAppVersionRoutes } from './modules/app_versions/app_version.routes.js';
import { registerAuthRoutes } from './modules/auth/auth.routes.js';
import { registerHomeRoutes } from './modules/home/home.routes.js';
import { registerProductRoutes } from './modules/products/product.routes.js';
import { registerStoreRoutes } from './modules/stores/store.routes.js';
import { registerOrderRoutes } from './modules/orders/order.routes.js';
import { registerEntitlementRoutes } from './modules/entitlements/entitlement.routes.js';
import { registerWalletRoutes } from './modules/wallet/wallet.routes.js';
import { registerPriorityRoutes } from './modules/priority/priority.routes.js';
import { registerWishlistRoutes } from './modules/wishlist/wishlist.routes.js';
import { registerNotificationRoutes } from './modules/notifications/notification.routes.js';
import { registerChatRoutes } from './modules/chats/chat.routes.js';
import { registerDisputeRoutes } from './modules/disputes/dispute.routes.js';
import { registerAdminRoutes } from './modules/admin/admin.routes.js';
import { startSchedulers } from './core/scheduler.js';

const PORT = Number(process.env.PORT || 3000);
const router = new Router();

router.get('/api/health', ({ res }) => {
  sendSuccess(res, 200, 'Digimart API aktif', { status: 'OK' });
});

registerAppVersionRoutes(router);
registerAuthRoutes(router);
registerHomeRoutes(router);
registerProductRoutes(router);
registerStoreRoutes(router);
registerOrderRoutes(router);
registerEntitlementRoutes(router);
registerWalletRoutes(router);
registerPriorityRoutes(router);
registerWishlistRoutes(router);
registerNotificationRoutes(router);
registerChatRoutes(router);
registerDisputeRoutes(router);
registerAdminRoutes(router);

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
