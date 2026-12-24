import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Flame,
  FolderTree,
  Headphones,
  LayoutDashboard,
  LogOut,
  Megaphone,
  PackageCheck,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Store,
  Wallet,
} from 'lucide-react';
import {
  getAdminToken,
  setAdminToken,
  setOnUnauthorized,
} from './core/network/apiClient';
import { AdminLoginPage } from './features/auth/AdminLoginPage';
import { AppVersionPage } from './features/app_version/AppVersionPage';
import { CategoriesPage } from './features/categories/CategoriesPage';
import { CsChatPage } from './features/cs_chat/CsChatPage';
import { DisputesPage } from './features/disputes/DisputesPage';
import { FlashSalesPage } from './features/flash_sales/FlashSalesPage';
import { ModerationPage } from './features/moderation/ModerationPage';
import { OverviewPage } from './features/overview/OverviewPage';
import { PriorityPackagesPage } from './features/priority_packages/PriorityPackagesPage';
import { StoresPage } from './features/stores/StoresPage';
import { TransactionsPage } from './features/transactions/TransactionsPage';
import { WithdrawsPage } from './features/withdraws/WithdrawsPage';

type AdminTab =
  | 'overview'
  | 'stores'
  | 'transactions'
  | 'withdraws'
  | 'disputes'
  | 'flash_sales'
  | 'cs_chat'
  | 'moderation'
  | 'categories'
  | 'priority'
  | 'app_version';

interface NavGroup {
  label: string;
  items: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Utama',
    items: [
      { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
      { id: 'stores', label: 'Toko & Produk', icon: Store },
      { id: 'transactions', label: 'Transaksi Midtrans', icon: ReceiptText },
      { id: 'withdraws', label: 'Approval Withdraw', icon: Wallet },
      { id: 'disputes', label: 'Komplain & Refund', icon: AlertTriangle },
      { id: 'flash_sales', label: 'Flash Sale', icon: Flame },
      { id: 'cs_chat', label: 'Chat CS', icon: Headphones },
    ],
  },
  {
    label: 'Katalog & Sistem',
    items: [
      { id: 'moderation', label: 'Moderasi Produk', icon: PackageCheck },
      { id: 'categories', label: 'Kategori', icon: FolderTree },
      { id: 'priority', label: 'Paket Prioritas', icon: Megaphone },
      { id: 'app_version', label: 'Versi .apk', icon: Smartphone },
    ],
  },
];

export function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(
    Boolean(getAdminToken())
  );
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  useEffect(() => {
    setOnUnauthorized(() => setIsAuthenticated(false));
    return () => setOnUnauthorized(null);
  }, []);

  if (!isAuthenticated) {
    return <AdminLoginPage onSuccess={() => setIsAuthenticated(true)} />;
  }

  const activeLabel =
    NAV_GROUPS.flatMap((g) => g.items).find((i) => i.id === activeTab)?.label ??
    'Ringkasan';

  const renderPage = () => {
    switch (activeTab) {
      case 'overview':
        return <OverviewPage />;
      case 'stores':
        return <StoresPage />;
      case 'transactions':
        return <TransactionsPage />;
      case 'withdraws':
        return <WithdrawsPage />;
      case 'disputes':
        return <DisputesPage />;
      case 'flash_sales':
        return <FlashSalesPage />;
      case 'cs_chat':
        return <CsChatPage />;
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
            <div className="brand-title">Digimart</div>
            <div className="brand-sub">Super Admin Console</div>
          </div>
        </div>

        <div className="nav-groups">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="nav-group">
              <div className="nav-group-label">{group.label}</div>
              <nav className="nav-list">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`nav-item ${isActive ? 'active' : ''}`}
                      onClick={() => setActiveTab(item.id)}
                    >
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <button
            type="button"
            className="nav-item nav-logout"
            onClick={() => {
              setAdminToken(null);
              setIsAuthenticated(false);
            }}
          >
            <LogOut size={17} />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <span className="topbar-eyebrow">Digimart Console</span>
            <span className="topbar-current">{activeLabel}</span>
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
