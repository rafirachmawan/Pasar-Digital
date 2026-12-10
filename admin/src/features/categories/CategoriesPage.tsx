import { FormEvent, useCallback, useEffect, useState } from 'react';
import { ErrorState, LoadingState } from '../../core/components/StateViews';
import { CategoryItem, categoriesApi } from './categoriesApi';

export function CategoriesPage() {
  const [items, setItems] = useState<CategoryItem[]>([]);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setItems(await categoriesApi.fetchAll());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat kategori');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await categoriesApi.create(name.trim());
      setName('');
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menambah kategori');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await categoriesApi.remove(id);
      await load();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Gagal menghapus kategori');
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Kelola Kategori Produk</h1>
        <p className="page-subtitle">
          Tambah atau hapus kategori aset digital yang tampil di aplikasi mobile.
        </p>
      </div>

      <form className="inline-form" onSubmit={handleCreate}>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama kategori baru (misal: Source Code)"
        />
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          Tambah Kategori
        </button>
      </form>

      <div className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Nama Kategori</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {items.map((cat) => (
              <tr key={cat.id}>
                <td>
                  <code>{cat.id}</code>
                </td>
                <td>
                  <strong>{cat.name}</strong>
                </td>
                <td>
                  {cat.id === 'all' ? (
                    <span className="stat-label">Default</span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => handleDelete(cat.id)}
                    >
                      Hapus
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
