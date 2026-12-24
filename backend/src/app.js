import { Router } from './core/router.js';
import { sendSuccess } from './core/response.js';
import { registerAffiliateRoutes } from './modules/affiliate/affiliate.routes.js';
import { registerAppVersionRoutes } from './modules/app_versions/app_version.routes.js';
import { registerAuthRoutes } from './modules/auth/auth.routes.js';
import { registerHomeRoutes } from './modules/home/home.routes.js';
import { registerProductRoutes } from './modules/products/product.routes.js';
import { registerStoreRoutes } from './modules/stores/store.routes.js';
import { registerOrderRoutes } from './modules/orders/order.routes.js';
import { registerEntitlementRoutes } from './modules/entitlements/entitlement.routes.js';
import { registerWalletRoutes } from './modules/wallet/wallet.routes.js';
import { registerPriorityRoutes } from './modules/priority/priority.routes.js';
import { registerPrivacyRoutes } from './modules/privacy/privacy.routes.js';
import { registerWishlistRoutes } from './modules/wishlist/wishlist.routes.js';
import { registerNotificationRoutes } from './modules/notifications/notification.routes.js';
import { registerChatRoutes } from './modules/chats/chat.routes.js';
import { registerCsRoutes } from './modules/cs/cs.routes.js';
import { registerDisputeRoutes } from './modules/disputes/dispute.routes.js';
import { registerAdminRoutes } from './modules/admin/admin.routes.js';
import { registerWave2Routes } from './modules/wave2/wave2.routes.js';

/**
 * Membangun instance Router lengkap dengan seluruh modul API Digimart
 * agar dapat dipakai baik oleh HTTP server lokal maupun Vercel Serverless.
 */
export function createRouter() {
  const router = new Router();

  router.get('/', ({ res }) => {
    sendSuccess(res, 200, 'Digimart API aktif', { status: 'OK' });
  });

  router.get('/api/health', ({ res }) => {
    sendSuccess(res, 200, 'Digimart API aktif', { status: 'OK' });
  });

  registerAffiliateRoutes(router);
  registerAppVersionRoutes(router);
  registerAuthRoutes(router);
  registerHomeRoutes(router);
  registerProductRoutes(router);
  registerStoreRoutes(router);
  registerOrderRoutes(router);
  registerEntitlementRoutes(router);
  registerWalletRoutes(router);
  registerPriorityRoutes(router);
  registerPrivacyRoutes(router);
  registerWishlistRoutes(router);
  registerNotificationRoutes(router);
  registerChatRoutes(router);
  registerCsRoutes(router);
  registerDisputeRoutes(router);
  registerAdminRoutes(router);
  registerWave2Routes(router);

  return router;
}

let cachedDefaultRouter = null;

export default async function handler(req, res) {
  if (!cachedDefaultRouter) {
    cachedDefaultRouter = createRouter();
  }
  return cachedDefaultRouter.handle(req, res);
}
