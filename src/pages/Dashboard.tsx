
import { useTranslation } from "react-i18next";

import {
  Users,
  ClipboardList,
  Wallet,
  ShoppingCart,
  AlertTriangle,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

function Dashboard() {
  const { t } = useTranslation();

  const hour = new Date().getHours();

  const greeting =
    hour >= 5 && hour < 12
      ? t("dashboard.goodMorning")
      : hour >= 12 && hour < 17
        ? t("dashboard.goodAfternoon")
        : t("dashboard.goodEvening");

  const stats = [
    {
      title: t("dashboard.outstanding"),
      value: "₹42,500",
      change: "8.2%",
      description: t("dashboard.lastMonth"),
      icon: Users,
      trend: "up",
    },
    {
      title: t("dashboard.cash"),
      value: "₹68,000",
      change: "5.4%",
      description: t("dashboard.lastMonth"),
      icon: Wallet,
      trend: "up",
    },
    {
      title: t("dashboard.lowStock"),
      value: "08",
      change: t("dashboard.threeItems"),
      description: t("dashboard.needAttention"),
      icon: AlertTriangle,
      trend: "down",
    },
    {
      title: t("dashboard.purchases"),
      value: "₹24,800",
      change: "04",
      description: t("dashboard.itemsPlanned"),
      icon: ShoppingCart,
      trend: "up",
    },
  ];

  return (
    <>
      <section className="welcome-section">
        <div>
          <p className="date-label">{t("dashboard.overview")}</p>
          <h2>
            {greeting}, {t("dashboard.shopOwner")}! 👋
          </h2>
          <p>{t("dashboard.today")}</p>
        </div>

        <button className="primary-button">
          <Plus size={18} />
          {t("dashboard.quickAction")}
        </button>
      </section>

      <section className="stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article className="stat-card" key={stat.title}>
              <div className="stat-top">
                <span>{stat.title}</span>
                <div className="stat-icon">
                  <Icon size={19} />
                </div>
              </div>

              <h3>{stat.value}</h3>

              <div className="stat-bottom">
                <span
                  className={
                    stat.trend === "up"
                      ? "trend-positive"
                      : "trend-warning"
                  }
                >
                  {stat.trend === "up" ? (
                    <ArrowUpRight size={15} />
                  ) : (
                    <ArrowDownRight size={15} />
                  )}
                  {stat.change}
                </span>

                <span>{stat.description}</span>
              </div>
            </article>
          );
        })}
      </section>

      <section className="dashboard-grid">
        <article className="panel activity-panel">
          <div className="panel-header">
            <div>
              <h3>{t("dashboard.recentActivity")}</h3>
              <p>{t("dashboard.transactions")}</p>
            </div>

            <button className="text-button">
              {t("dashboard.viewAll")}
            </button>
          </div>

          <div className="empty-state">
            <div className="empty-icon">
              <ClipboardList size={25} />
            </div>

            <strong>{t("dashboard.emptyActivity")}</strong>

            <p>{t("dashboard.activityDescription")}</p>
          </div>
        </article>

        <article className="panel stock-panel">
          <div className="panel-header">
            <div>
              <h3>{t("dashboard.stockAlerts")}</h3>
              <p>{t("dashboard.attention")}</p>
            </div>

            <span className="alert-count">
              {t("dashboard.alerts")}
            </span>
          </div>

          <div className="stock-alert">
            <div className="product-dot">R</div>

            <div className="product-info">
              <strong>{t("dashboard.rice")}</strong>
              <span>{t("dashboard.riceStock")}</span>
            </div>

            <span className="stock-status">
              {t("dashboard.lowStockLabel")}
            </span>
          </div>

          <div className="stock-alert">
            <div className="product-dot">S</div>

            <div className="product-info">
              <strong>{t("dashboard.sugar")}</strong>
              <span>{t("dashboard.sugarStock")}</span>
            </div>

            <span className="stock-status">
              {t("dashboard.lowStockLabel")}
            </span>
          </div>

          <div className="stock-alert">
            <div className="product-dot">O</div>

            <div className="product-info">
              <strong>{t("dashboard.oil")}</strong>
              <span>{t("dashboard.outOfStock")}</span>
            </div>

            <span className="stock-status out">
              {t("dashboard.out")}
            </span>
          </div>

          <button className="text-button stock-link">
            {t("dashboard.viewAlerts")} →
          </button>
        </article>
      </section>

      <section className="bottom-banner">
        <div className="banner-icon">
          <ShoppingCart size={23} />
        </div>

        <div>
          <h3>{t("dashboard.planPurchase")}</h3>
          <p>{t("dashboard.purchaseDescription")}</p>
        </div>

        <button className="banner-button">
          {t("dashboard.openPlanner")} <ArrowUpRight size={16} />
        </button>
      </section>

      <footer className="page-footer">
        <span>{t("dashboard.footer")}</span>
        <span>{t("dashboard.demo")}</span>
      </footer>
    </>
  );
}

export default Dashboard;
