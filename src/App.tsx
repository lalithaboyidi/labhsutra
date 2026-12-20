
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Users,
  Package,
  Truck,
  ClipboardList,
  Search,
  Bell,
  Menu,
  X,
  BarChart3,
  LogOut,
  Receipt,
  FileClock,
} from "lucide-react";

import {
  Routes,
  Route,
  NavLink,
  useLocation,
  Outlet,
  Navigate,
  useNavigate,
} from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";

import Dashboard from "./pages/Dashboard";
import CustomerLedger from "./pages/CustomerLedger";
import StockWatch from "./pages/StockWatch";
import DemoSuppliersPrices from "./pages/SuppliersPrices";
import DemoPurchasePlanner from "./pages/PurchasePlanner";

import AuthenticatedCustomerLedger from "./pages/authenticated/CustomerLedger";
import AuthenticatedStockWatch from "./pages/authenticated/StockWatch";
import SuppliersPrices from "./pages/authenticated/SuppliersPrices";
import PurchasePlanner from "./pages/authenticated/PurchasePlanner";
import Billing from "./pages/authenticated/Billing";
import BillHistory from "./pages/authenticated/BillHistory";
import ProfitInsights from "./pages/authenticated/ProfitInsights";

import LanguageSwitcher from "./components/LanguageSwitcher";
import Onboarding from "./components/Onboarding";

import {
  getCurrentSession,
  onAuthStateChange,
  signOut,
} from "./lib/auth";

import "./App.css";

const demoNavigation = [
  { key: "dashboard", path: "/demo", icon: LayoutDashboard },
  { key: "ledger", path: "/demo/ledger", icon: Users },
  { key: "stock", path: "/demo/stock", icon: Package },
  { key: "suppliers", path: "/demo/suppliers", icon: Truck },
  { key: "planner", path: "/demo/planner", icon: ClipboardList },
];

const appNavigation = [
  { key: "billing", path: "/app/billing", icon: Receipt },
  { key: "ledger", path: "/app/ledger", icon: Users },
  { key: "history", path: "/app/history", icon: FileClock },
  { key: "stock", path: "/app/stock", icon: Package },
  { key: "suppliers", path: "/app/suppliers", icon: Truck },
  { key: "planner", path: "/app/planner", icon: ClipboardList },
  { key: "profit", path: "/app/profit", icon: BarChart3 },
];

function Workspace() {
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  const activePage =
    t(`nav.${demoNavigation.find((item) => item.path === location.pathname)?.key ?? "dashboard"}`);

  return (
    <div className="app-container">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-logo">L</div>
          <div>
            <h2>LabhSutra</h2>
            <span>SMART KIRANA MANAGEMENT</span>
          </div>
          <button
            className="close-menu"
            onClick={() => setMenuOpen(false)}
            aria-label={t("common.closeMenu")}
          >
            <X size={20} />
          </button>
        </div>

        <div className="shop-profile">
          <div className="shop-avatar">KS</div>
          <div>
            <strong>Krishna Stores</strong>
            <span>{t("common.shopOwnerDemo")}</span>
          </div>
        </div>

        <p className="nav-heading">{t("common.workspace")}</p>

        <nav className="navigation">
          {demoNavigation.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/demo"}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={19} />
                <span>{t(`nav.${item.key}`)}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <strong>{t("common.growBusiness")}</strong>
            <p>{t("common.growBusinessText")}</p>
          </div>
          <div className="sidebar-footer">LabhSutra © 2026</div>
        </div>
      </aside>

      {menuOpen && (
        <button
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
          aria-label={t("common.closeMenu")}
        />
      )}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-button"
              onClick={() => setMenuOpen(true)}
              aria-label={t("common.openMenu")}
            >
              <Menu size={22} />
            </button>
            <div>
              <p className="breadcrumb">{t("common.workspace")} / {activePage}</p>
              <h1>{activePage}</h1>
            </div>
          </div>

          <div className="topbar-actions">
            <LanguageSwitcher />

            <button className="search-button" aria-label={t("common.search")}>
              <Search size={19} />
            </button>
            <button className="notification-button" aria-label={t("common.notifications")}>
              <Bell size={19} />
              <span />
            </button>
            <div className="profile-avatar">L</div>
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function ProtectedWorkspace() {
  const { t } = useTranslation();
  const [session, setSession] = useState<
    Awaited<ReturnType<typeof getCurrentSession>>
  >(null);

  const [loading, setLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    const {
      data: { subscription },
    } = onAuthStateChange((nextSession) => {
      if (active) {
        setSession(nextSession);
        setLoading(false);
      }
    });

    getCurrentSession()
      .then((currentSession) => {
        if (active) {
          setSession(currentSession);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setSession(null);
          setLoading(false);
        }
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return (
      <div className="app-container">
        <main className="main-content">
          <div className="page-content">
            <p>{t("common.checkingAccount")}</p>
          </div>
        </main>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  const user = session.user;

  const shopName = String(
    user.user_metadata?.shop_name ?? "My Shop"
  );

  const fullName = String(
    user.user_metadata?.full_name ?? "Shop Owner"
  );

  const initials =
    shopName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0))
      .join("")
      .toUpperCase() || "LS";

  const activePage = t(`nav.${appNavigation.find((item) => item.path === location.pathname)?.key ?? "workspace"}`);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      alert(
        error instanceof Error
          ? error.message
          : t("common.signOutError")
      );
    }
  };

  return (
    <div className="app-container">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-logo">L</div>
          <div>
            <h2>LabhSutra</h2>
            <span>SMART KIRANA MANAGEMENT</span>
          </div>
          <button
            className="close-menu"
            onClick={() => setMenuOpen(false)}
            aria-label={t("common.closeMenu")}
          >
            <X size={20} />
          </button>
        </div>

        <div className="shop-profile">
          <div className="shop-avatar">{initials}</div>
          <div>
            <strong>{shopName}</strong>
            <span>{fullName}</span>
          </div>
        </div>

        <p className="nav-heading">{t("common.myWorkspace")}</p>

        <nav className="navigation">
          {appNavigation.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`
                }
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={19} />
                <span>{t(`nav.${item.key}`)}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <strong>{t("common.authWorkspaceTitle")}</strong>
            <p>{t("common.authWorkspaceText")}</p>
          </div>

          <button className="nav-item" onClick={handleSignOut}>
            <LogOut size={19} />
            <span>{t("common.signOut")}</span>
          </button>

          <div className="sidebar-footer">LabhSutra © 2026</div>
        </div>
      </aside>

      {menuOpen && (
        <button
          className="mobile-overlay"
          onClick={() => setMenuOpen(false)}
          aria-label={t("common.closeMenu")}
        />
      )}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="menu-button"
              onClick={() => setMenuOpen(true)}
              aria-label={t("common.openMenu")}
            >
              <Menu size={22} />
            </button>

            <div>
              <p className="breadcrumb">
                {t("common.myWorkspace")} / {activePage}
              </p>
              <h1>{activePage}</h1>
            </div>
          </div>

          <div className="topbar-actions">
            <LanguageSwitcher />
            <div className="profile-avatar">{initials.charAt(0)}</div>
          </div>
        </header>

        <div className="page-content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function App() {
  return (
    <>
    <Routes>
      <Route path="/" element={<LandingPage />} />

      <Route path="/login" element={<AuthPage />} />
      <Route path="/signup" element={<AuthPage />} />

      {/* Existing demo workspace */}
      <Route path="/demo" element={<Workspace />}>
        <Route index element={<Dashboard />} />
        <Route path="ledger" element={<CustomerLedger />} />
        <Route path="stock" element={<StockWatch />} />
        <Route path="suppliers" element={<DemoSuppliersPrices />} />
        <Route path="planner" element={<DemoPurchasePlanner />} />
      </Route>

      {/* Authenticated workspace */}
      <Route path="/app" element={<ProtectedWorkspace />}>
        <Route index element={<Navigate to="billing" replace />} />
        <Route path="billing" element={<Billing />} />
        <Route
          path="ledger"
          element={<AuthenticatedCustomerLedger />}
        />
        <Route path="history" element={<BillHistory />} />
        <Route
          path="stock"
          element={<AuthenticatedStockWatch />}
        />
        <Route
          path="suppliers"
          element={<SuppliersPrices />}
        />
        <Route
          path="planner"
          element={<PurchasePlanner />}
        />
        <Route
          path="profit"
          element={<ProfitInsights />}
        />
      </Route>

      {/* Unknown routes */}
      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
    <Onboarding />
    </>
  );
}

export default App;
