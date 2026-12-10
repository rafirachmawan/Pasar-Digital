import { FormEvent, useCallback, useEffect, useState } from 'react';
import { ErrorState, LoadingState } from '../../core/components/StateViews';
import { AppVersionConfig, appVersionApi } from './appVersionApi';

export function AppVersionPage() {
  const [config, setConfig] = useState<AppVersionConfig | null>(null);
  const [versionCode, setVersionCode] = useState('1');
  const [latestVersion, setLatestVersion] = useState('1.0.0');
  const [apkUrl, setApkUrl] = useState('');
  const [changelog, setChangelog] = useState('');
  const [forceUpdate, setForceUpdate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await appVersionApi.fetch();
      setConfig(res);
      setVersionCode(String(res.version_code));
      setLatestVersion(res.latest_version);
      setApkUrl(res.apk_url);
      setChangelog(res.changelog);
      setForceUpdate(res.is_force_update);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat konfigurasi versi');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await appVersionApi.update({
        version_code: Number(versionCode),
        latest_version: latestVersion.trim(),
        apk_url: apkUrl.trim(),
        changelog: changelog.trim(),
        is_force_update: forceUpdate,
      });
      await load();
      alert('Versi .apk terbaru berhasil disimpan.');
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menyimpan versi .apk');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error || !config) {
    return <ErrorState message={error ?? 'Data tidak ditemukan'} onRetry={load} />;
  }

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Kelola Versi Update (.apk)</h1>
        <p className="page-subtitle">
          Atur versi terbaru aplikasi Android yang dicek oleh endpoint /api/app-version.
        </p>
      </div>

      <form className="card form-grid" onSubmit={handleSave}>
        <div className="field">
          <label>Version Code</label>
          <input
            type="number"
            value={versionCode}
            onChange={(e) => setVersionCode(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label>Latest Version (Semver)</label>
          <input
            type="text"
            value={latestVersion}
            onChange={(e) => setLatestVersion(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label>URL Download .apk</label>
          <input
            type="url"
            value={apkUrl}
            onChange={(e) => setApkUrl(e.target.value)}
            required
          />
        </div>
        <div className="field">
          <label>Changelog</label>
          <textarea
            rows={3}
            value={changelog}
            onChange={(e) => setChangelog(e.target.value)}
          />
        </div>
        <label className="actions-row">
          <input
            type="checkbox"
            checked={forceUpdate}
            onChange={(e) => setForceUpdate(e.target.checked)}
          />
          <span>Wajibkan pengguna update (Force Update)</span>
        </label>
        <div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Menyimpan...' : 'Simpan Konfigurasi Versi'}
          </button>
        </div>
      </form>
    </div>
  );
}
