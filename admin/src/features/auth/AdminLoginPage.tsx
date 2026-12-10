import { FormEvent, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { apiPost, setAdminToken } from '../../core/network/apiClient';

interface AdminLoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
}

interface AdminLoginPageProps {
  onSuccess: () => void;
}

export function AdminLoginPage({ onSuccess }: AdminLoginPageProps) {
  const [email, setEmail] = useState('admin.pasardigital@gmail.com');
  const [passcode, setPasscode] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiPost<AdminLoginResponse>('/admin/login', {
        email: email.trim(),
        passcode,
      });
      setAdminToken(res.token);
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <form
        className="card form-grid"
        style={{ width: '100%', maxWidth: 400 }}
        onSubmit={handleSubmit}
      >
        <div className="brand">
          <div className="brand-icon">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="brand-title">Login Super Admin</div>
            <div className="brand-sub">Pasar Digital Web Dashboard</div>
          </div>
        </div>

        <div className="field">
          <label>Email Super Admin</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="field">
          <label>Passcode</label>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            required
          />
        </div>

        {error ? (
          <div className="badge badge-error" style={{ padding: '8px 12px' }}>
            {error}
          </div>
        ) : null}

        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Memverifikasi...' : 'Masuk ke Dashboard'}
        </button>
      </form>
    </div>
  );
}
