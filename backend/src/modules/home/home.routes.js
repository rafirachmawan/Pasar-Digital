import { sendSuccess } from '../../core/response.js';
import {
  refreshPublicImageUrl,
  refreshPublicImageUrls,
} from '../../core/storage.js';
import { homeRepository } from './home.repository.js';

export function registerHomeRoutes(router) {
  router.get('/api/home', async ({ query, res }) => {
    const search = (query.q || '').trim().toLowerCase();
    const category = (query.category || 'all').trim().toLowerCase();
    const sort = (query.sort || 'popular').trim().toLowerCase();
    const limit = Number(query.limit || 12);
    const offset = Number(query.offset || 0);

    const [banners, categories, productPage] = await Promise.all([
      offset > 0 ? Promise.resolve([]) : homeRepository.getActiveBanners(),
      offset > 0 ? Promise.resolve([]) : homeRepository.getCategories(),
      homeRepository.searchProducts({ search, category, sort, limit, offset }),
    ]);

    const [refreshedBanners, refreshedProducts] = await Promise.all([
      Promise.all(
        banners.map(async (b) => ({
          ...b,
          banner_url: await refreshPublicImageUrl(b.banner_url),
        }))
      ),
      Promise.all(
        productPage.items.map(async (p) => ({
          ...p,
          store_logo: await refreshPublicImageUrl(p.store_logo),
          preview_urls: await refreshPublicImageUrls(p.preview_urls),
        }))
      ),
    ]);

    sendSuccess(res, 200, 'Data beranda berhasil diambil', {
      banners: refreshedBanners,
      categories,
      products: refreshedProducts,
      pagination: {
        limit: productPage.limit,
        offset: productPage.offset,
        has_more: productPage.has_more,
      },
    });
  });
}
