import { useState } from 'react';
import {
  FolderTree,
  LayoutDashboard,
  LogOut,
  Megaphone,
  PackageCheck,
  ShieldCheck,
  Smartphone,
  Store,
  Wallet,
} from 'lucide-react';
import { getAdminToken, setAdminToken } from './core/network/apiClient';
import { AdminLoginPage } from './features/auth/AdminLoginPage';
import { AppVersionPage } from './features/app_version/AppVersionPage';
import { CategoriesPage } from './features/categories/CategoriesPage';
import { ModerationPage } from './features/moderation/ModerationPage';
import { OverviewPage } from './features/overview/OverviewPage';
import { PriorityPackagesPage } from './features/priority_packages/PriorityPackagesPage';
import { StoresPage } from './features/stores/StoresPage';
import { WithdrawsPage } from './features/withdraws/WithdrawsPage';

type AdminTab =
  | 'overview'
  | 'stores'
  | 'withdraws'
  | 'moderation'
  | 'categories'
  | 'priority'
  | 'app_version';

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
  { id: 'stores', label: 'Toko & Produk', icon: Store },
  { id: 'withdraws', label: 'Approval Withdraw', icon: Wallet },
  { id: 'moderation', label: 'Moderasi Produk', icon: PackageCheck },
  { id: 'categories', label: 'Kategori', icon: FolderTree },
  { id: 'priority', label: 'Paket Prioritas', icon: Megaphone },
  { id: 'app_version', label: 'Versi .apk', icon: Smartphone },
];

export function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(getAdminToken())
  );
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  if (!isAuthenticated) {
    return <AdminLoginPage onSuccess={() => setIsAuthenticated(true)} />;
  }

  const renderPage = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewPage />;
      case 'stores':
        return <StoresPage />;
      case 'withdraws':
        return <WithdrawsPage />;
      case 'moderation':
        return <ModerationPage />;
      case 'categories':
        return <CategoriesPage />;
      case 'priority':
        return <PriorityPackagesPage />;
      case 'app_version':
        return <AppVersionPage />;
    }
  };

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <ShieldCheck size={20} />
          </div>
          <div>
            <div className="brand-title">Super Admin</div>
            <div className="brand-sub">Digimart</div>
          </div>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => setActiveTab(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            className="nav-item"
            onClick={() => {
              setAdminToken(null);
              setIsAuthenticated(false);
            }}
          >
            <LogOut size={18} />
            <span>Keluar</span>
          </button>
        </nav>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <span className="topbar-eyebrow">Digimart Console</span>
            <span className="topbar-current">
              {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
            </span>
          </div>
          <div className="topbar-badge">
            <ShieldCheck size={14} />
            <span>Super Admin</span>
          </div>
        </header>
        <div className="content-inner">{renderPage()}</div>
      </main>
    </div>
  );
}
