import { sendSuccess } from '../../core/response.js';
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

    sendSuccess(res, 200, 'Data beranda berhasil diambil', {
      banners,
      categories,
      products: productPage.items,
      pagination: {
        limit: productPage.limit,
        offset: productPage.offset,
        has_more: productPage.has_more,
      },
    });
  });
}
