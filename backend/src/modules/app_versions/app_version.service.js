import { ServiceError } from '../auth/auth.service.js';
import { appVersionRepository } from './app_version.repository.js';

export const appVersionService = {
  async getLatest() {
    const version = await appVersionRepository.findLatest();
    if (!version) {
      throw new ServiceError(404, 'Data versi aplikasi belum tersedia', 'NOT_FOUND');
    }
    return version;
  },
};
