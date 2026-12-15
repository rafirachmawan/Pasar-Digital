import { sendSuccess } from '../../core/response.js';
import { homeRepository } from './home.repository.js';

export function registerHomeRoutes(router) {
  router.get('/api/home', async ({ query, res }) => {
    const search = (query.q || '').trim().toLowerCase();
    const category = (query.category || 'all').trim().toLowerCase();
    const sort = (query.sort || 'newest').trim().toLowerCase();

    const [banners, categories, products] = await Promise.all([
      homeRepository.getActiveBanners(),
      homeRepository.getCategories(),
      homeRepository.searchProducts({ search, category, sort }),
    ]);

    sendSuccess(res, 200, 'Data beranda berhasil diambil', {
      banners,
      categories,
      products,
    });
  });
}
