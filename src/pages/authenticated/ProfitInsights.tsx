
import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import {
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
  Wallet,
  TrendingUp,
  FileDown,
  Package,
} from "lucide-react";
import jsPDF from "jspdf";

import { getLedgerData } from "../../services/ledgerService";
import {
  calculateCreditRisk,
  DEFAULT_CREDIT_LIMIT,
  type CreditRiskCustomer,
} from "../../services/creditRiskService";
import {
  getWeeklyTopProducts,
  type TopSellingProduct,
} from "../../services/profitInsightsService";
import {
  getDailyProfit,
  type DailyProfitSummary,
} from "../../services/dailyProfitService";
import {
  getMonthlyProfit,
  type MonthlyProfitSummary,
} from "../../services/monthlyProfitService";

import "./ProfitInsights.css";
import ReadAloudButton from "../../components/ReadAloudButton";

type RiskFilter = "all" | "risk" | "safe";

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}

function getDaysSince(date: string | null): number | null {
  if (!date) return null;

  const age = Date.now() - new Date(date).getTime();

  return Math.max(0, Math.floor(age / (1000 * 60 * 60 * 24)));
}

// Generate Monthly Profit PDF
function downloadMonthlyProfitPdf(summary: MonthlyProfitSummary, t: TFunction) {
  const doc = new jsPDF();

  const monthName = new Date(
    summary.year,
    summary.month,
    1
  ).toLocaleString("en-IN", { month: "long" });

  const currency = (amount: number) =>
    `INR ${amount.toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  doc.setFontSize(22);
  doc.setTextColor(36, 90, 60);
  doc.text("LabhSutra", 20, 23);

  doc.setFontSize(16);
  doc.setTextColor(40, 55, 45);
  doc.text(t("profit.pdfTitle"), 20, 40);

  doc.setFontSize(11);
  doc.text(t("profit.pdfPeriod", { month: monthName, year: summary.year }), 20, 53);
  doc.text(
    t("profit.pdfGenerated", { date: new Date().toLocaleDateString("en-IN") }),
    20,
    62
  );

  doc.setDrawColor(180, 190, 180);
  doc.line(20, 70, 190, 70);

  doc.setFontSize(14);
  doc.text(t("profit.pdfSummary"), 20, 85);

  doc.setFontSize(11);
  doc.text(t("profit.pdfRevenue", { amount: currency(summary.revenue) }), 20, 101);

  doc.text(
    t("profit.pdfCost", { amount:
      summary.purchaseCost === null
        ? t("profit.incomplete")
        : currency(summary.purchaseCost)
    }),
    20,
    115
  );

  doc.text(
    t("profit.pdfProfit", { amount:
      summary.profit === null
        ? t("profit.unavailable")
        : currency(summary.profit)
    }),
    20,
    129
  );

  doc.text(t("profit.pdfItemCount", { count: summary.totalItems }), 20, 143);

  doc.line(20, 153, 190, 153);

  doc.setFontSize(11);

  if (summary.isCostComplete) {
    doc.setTextColor(40, 120, 70);
    doc.text(
      t("profit.pdfCostComplete"),
      20,
      168
    );
  } else {
    doc.setTextColor(180, 60, 50);
    doc.text(t("profit.pdfCostWarning"), 20, 168);

    doc.setTextColor(60, 60, 60);

    const warning = doc.splitTextToSize(
      t("profit.pdfCostWarningDescription", { count: summary.incompleteCostItems }),
      165
    );

    doc.text(warning, 20, 181);
  }

  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);

  doc.text(
    t("profit.pdfFooter"),
    20,
    280
  );

  const fileName = `LabhSutra-Profit-${summary.year}-${String(
    summary.month + 1
  ).padStart(2, "0")}.pdf`;

  doc.save(fileName);
}

function ProfitInsights() {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState<CreditRiskCustomer[]>([]);
  const [topProducts, setTopProducts] = useState<TopSellingProduct[]>([]);
  const [dailyProfit, setDailyProfit] =
    useState<DailyProfitSummary | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [productsLoading, setProductsLoading] = useState(true);

  const [error, setError] = useState("");
  const [dailyProfitError, setDailyProfitError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<RiskFilter>("all");

  // Monthly report states
  const [reportMonth, setReportMonth] = useState(() => {
    const today = new Date();

    return `${today.getFullYear()}-${String(
      today.getMonth() + 1
    ).padStart(2, "0")}`;
  });

  const [monthlyProfit, setMonthlyProfit] =
    useState<MonthlyProfitSummary | null>(null);

  const [monthlyLoading, setMonthlyLoading] = useState(false);
  const [monthlyError, setMonthlyError] = useState("");

  // Load existing dashboard data
  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");
    setDailyProfitError("");
    setProductsLoading(true);

    try {
      const ledgerData = await getLedgerData();

      const riskCustomers = calculateCreditRisk(
        ledgerData.customers,
        ledgerData.transactions,
        DEFAULT_CREDIT_LIMIT,
        30
      );

      setCustomers(riskCustomers);
    } catch (err) {
      console.error("Unable to load credit risk data:", err);
      setError(t("profit.loadFailure"));
    }

    try {
      const summary = await getDailyProfit();
      setDailyProfit(summary);
    } catch (err) {
      console.error("Unable to load daily profit:", err);
      setDailyProfit(null);
      setDailyProfitError(t("profit.dailyLoadFailure"));
    }

    try {
      const products = await getWeeklyTopProducts();
      setTopProducts(products);
    } catch (err) {
      console.error("Unable to load weekly top products:", err);
    } finally {
      setProductsLoading(false);
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Generate monthly report and download PDF
  const handleMonthlyReport = async () => {
    if (!reportMonth) return;

    setMonthlyLoading(true);
    setMonthlyError("");
    setMonthlyProfit(null);

    try {
      const [year, month] = reportMonth.split("-").map(Number);

      const summary = await getMonthlyProfit(year, month - 1);

      setMonthlyProfit(summary);

      downloadMonthlyProfitPdf(summary, t);
    } catch (err) {
      console.error("Monthly report generation failed:", err);

      setMonthlyError(t("profit.monthlyLoadFailure"));
    } finally {
      setMonthlyLoading(false);
    }
  };

  const riskCustomers = customers.filter(
    (customer) => customer.riskLevel === "high"
  );

  const safeCustomers = customers.filter(
    (customer) => customer.riskLevel === "safe"
  );

  const filteredCustomers = customers.filter((customer) => {
    const matchesSearch = customer.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "all" ||
      (filter === "risk" && customer.riskLevel === "high") ||
      (filter === "safe" && customer.riskLevel === "safe");

    return matchesSearch && matchesFilter;
  });

  if (loading) {
    return (
      <section className="profit-page">
        <div className="profit-loading">
          <RefreshCw className="spin" size={24} />
          <p>{t("profit.loading")}</p>
        </div>
      </section>
    );
  }

  return (
    <section className="profit-page">
      {/* Page Header */}
      <div className="profit-header">
        <div>
          <h1>{t("nav.profit")}</h1>
          <p>{t("profit.subtitle")}</p>
        </div>

        <button
          className="profit-refresh-btn"
          onClick={() => void loadData(true)}
          disabled={refreshing}
        >
          <RefreshCw
            size={16}
            className={refreshing ? "spin" : ""}
          />
          {refreshing ? t("profit.refreshing") : t("common.refresh")}
        </button>
      </div>

      {error && (
        <div className="profit-error">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {/* Daily Profit Overview */}
      <div className="profit-section">
        <div className="profit-section-header">
          <div>
            <h2>
              <Wallet size={20} />
              {t("profit.todaysProfit")}
            </h2>
            <p>
              {t("profit.dailyDescription")}
            </p>
          </div>
        </div>

        {dailyProfitError ? (
          <div className="profit-error">
            <AlertTriangle size={18} />
            <span>{dailyProfitError}</span>
          </div>
        ) : dailyProfit ? (
          <>
            <div className="profit-stats-grid">
              <div className="profit-stat-card">
                <div className="profit-stat-icon">
                  <Wallet size={22} />
                </div>
                <div>
                  <p>{t("profit.todaysRevenue")}</p>
                  <h2>{formatCurrency(dailyProfit.revenue)}</h2>
                </div>
              </div>

              <div className="profit-stat-card">
                <div className="profit-stat-icon">
                  <Package size={22} />
                </div>
                <div>
                  <p>{t("profit.purchaseCost")}</p>
                  <h2>
                    {dailyProfit.purchaseCost === null
                      ? t("profit.incomplete")
                      : formatCurrency(dailyProfit.purchaseCost)}
                  </h2>
                </div>
              </div>

              <div className="profit-stat-card">
                <div className="profit-stat-icon">
                  <TrendingUp size={22} />
                </div>
                <div>
                  <p>{t("profit.todaysProfit")}</p>
                  <h2>
                    {dailyProfit.profit === null
                      ? t("profit.unavailable")
                      : formatCurrency(dailyProfit.profit)}
                  </h2>
                  <ReadAloudButton text={t("speech.dailyProfit", {
                    revenue: formatCurrency(dailyProfit.revenue),
                    cost: dailyProfit.purchaseCost === null ? "—" : formatCurrency(dailyProfit.purchaseCost),
                    profit: dailyProfit.profit === null ? "—" : formatCurrency(dailyProfit.profit),
                  })} />
                </div>
              </div>
            </div>

            {!dailyProfit.isCostComplete && (
              <div className="profit-error">
                <AlertTriangle size={18} />
                <span>
                  {t("profit.dailyCostIncomplete", { count: dailyProfit.incompleteCostItems })}
                </span>
              </div>
            )}

            {dailyProfit.totalItems === 0 && (
              <div className="profit-empty">
                <Package size={22} />
                <p>{t("profit.noItemsToday")}</p>
              </div>
            )}
          </>
        ) : null}
      </div>

      {/* Monthly Profit Report */}
      <div className="profit-section">
        <div className="profit-section-header">
          <div>
            <h2>
              <FileDown size={20} />
              {t("profit.monthlyReport")}
            </h2>
            <p>
              {t("profit.monthlyDescription")}
            </p>
          </div>
        </div>

        <div className="profit-toolbar">
          <input
            type="month"
            value={reportMonth}
            onChange={(event) => {
              setReportMonth(event.target.value);
              setMonthlyProfit(null);
              setMonthlyError("");
            }}
            disabled={monthlyLoading}
          />

          <button
            className="profit-refresh-btn"
            onClick={() => void handleMonthlyReport()}
            disabled={monthlyLoading || !reportMonth}
          >
            {monthlyLoading ? (
              <RefreshCw size={16} className="spin" />
            ) : (
              <FileDown size={16} />
            )}
            {monthlyLoading ? t("profit.generating") : t("profit.generatePdf")}
          </button>
        </div>

        {monthlyError && (
          <div className="profit-error">
            <AlertTriangle size={18} />
            <span>{monthlyError}</span>
          </div>
        )}

        {monthlyProfit && (
          <>
            <div className="profit-stats-grid">
              <div className="profit-stat-card">
                <div className="profit-stat-icon">
                  <Wallet size={22} />
                </div>
                <div>
                  <p>{t("profit.monthlyRevenue")}</p>
                  <h2>{formatCurrency(monthlyProfit.revenue)}</h2>
                </div>
              </div>

              <div className="profit-stat-card">
                <div className="profit-stat-icon">
                  <Package size={22} />
                </div>
                <div>
                  <p>{t("profit.purchaseCost")}</p>
                  <h2>
                    {monthlyProfit.purchaseCost === null
                      ? t("profit.incomplete")
                      : formatCurrency(monthlyProfit.purchaseCost)}
                  </h2>
                </div>
              </div>

              <div className="profit-stat-card">
                <div className="profit-stat-icon">
                  <TrendingUp size={22} />
                </div>
                <div>
                  <p>{t("profit.netProfit")}</p>
                  <h2>
                    {monthlyProfit.profit === null
                      ? t("profit.unavailable")
                      : formatCurrency(monthlyProfit.profit)}
                  </h2>
                </div>
              </div>
            </div>

            {!monthlyProfit.isCostComplete && (
              <div className="profit-error">
                <AlertTriangle size={18} />
                <span>
                  {t("profit.monthlyCostIncomplete", { count: monthlyProfit.incompleteCostItems })}
                </span>
              </div>
            )}

            {monthlyProfit.totalItems === 0 && (
              <div className="profit-empty">
                <Package size={22} />
                <p>{t("profit.noItemsMonth")}</p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Credit Risk Overview */}
      <div className="profit-stats-grid">
        <div className="profit-stat-card">
          <div className="profit-stat-icon">
            <Users size={22} />
          </div>
          <div>
            <p>{t("profit.totalCustomers")}</p>
            <h2>{customers.length}</h2>
          </div>
        </div>

        <div className="profit-stat-card">
          <div className="profit-stat-icon">
            <ShieldAlert size={22} />
          </div>
          <div>
            <p>{t("profit.riskCustomers")}</p>
            <h2>{riskCustomers.length}</h2>
          </div>
        </div>

        <div className="profit-stat-card">
          <div className="profit-stat-icon">
            <CheckCircle2 size={22} />
          </div>
          <div>
            <p>{t("profit.safeCustomers")}</p>
            <h2>{safeCustomers.length}</h2>
          </div>
        </div>

        <div className="profit-stat-card">
          <div className="profit-stat-icon">
            <Wallet size={22} />
          </div>
          <div>
            <p>{t("profit.creditLimit")}</p>
            <h2>{formatCurrency(DEFAULT_CREDIT_LIMIT)}</h2>
          </div>
        </div>
      </div>

      {/* Weekly Top Selling Products */}
      <div className="profit-section">
        <div className="profit-section-header">
          <div>
            <h2>
              <TrendingUp size={20} />
              {t("profit.weeklyTopProducts")}
            </h2>
            <p>
              {t("profit.weeklyDescription")}
            </p>
          </div>
        </div>

        {productsLoading ? (
          <div className="profit-empty">
            <RefreshCw size={20} className="spin" />
            <p>{t("profit.loadingWeeklySales")}</p>
          </div>
        ) : topProducts.length === 0 ? (
          <div className="profit-empty">
            <Package size={24} />
            <p>{t("profit.noWeeklySales")}</p>
          </div>
        ) : (
          <div className="profit-table-wrap">
            <table className="profit-table">
              <thead>
                <tr>
                  <th>{t("profit.rank")}</th><th>{t("profit.product")}</th><th>{t("profit.quantitySold")}</th><th>{t("profit.salesRevenue")}</th>
                </tr>
              </thead>

              <tbody>
                {topProducts.map((product, index) => (
                  <tr key={product.product_name}>
                    <td>#{index + 1}</td>
                    <td>{product.product_name}</td>
                    <td>{product.quantity_sold}</td>
                    <td>{formatCurrency(product.sales_revenue)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Credit Risk */}
      <div className="profit-section">
        <div className="profit-section-header">
          <div>
            <h2>
              <ShieldAlert size={20} />
              {t("profit.customerRisk")}
            </h2>
            <p>
              {t("profit.riskDescription", { limit: formatCurrency(DEFAULT_CREDIT_LIMIT) })}
            </p>
          </div>
        </div>

        <div className="profit-toolbar">
          <div className="profit-search">
            <Search size={17} />
            <input
              type="text"
              placeholder={t("profit.searchCustomers")}
              aria-label={t("profit.searchCustomers")}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="profit-filters">
            <button
              className={filter === "all" ? "active" : ""}
              onClick={() => setFilter("all")}
            >
              {t("profit.all")}
            </button>

            <button
              className={filter === "risk" ? "active" : ""}
              onClick={() => setFilter("risk")}
            >
              {t("profit.atRisk")}
            </button>

            <button
              className={filter === "safe" ? "active" : ""}
              onClick={() => setFilter("safe")}
            >
              {t("profit.safe")}
            </button>
          </div>
        </div>

        {filteredCustomers.length === 0 ? (
          <div className="profit-empty">
            <Users size={24} />
            <p>{t("profit.noCustomers")}</p>
          </div>
        ) : (
          <div className="profit-table-wrap">
            <table className="profit-table">
              <thead>
                <tr>
                  <th>{t("profit.customer")}</th><th>{t("profit.outstanding")}</th><th>{t("profit.oldestCredit")}</th><th>{t("profit.status")}</th><th>{t("profit.riskReason")}</th>
                </tr>
              </thead>

              <tbody>
                {filteredCustomers.map((customer) => {
                  const unpaidDays = getDaysSince(
                    customer.oldestUnpaidDate
                  );
                  const riskReasons = [
                    ...(customer.outstanding > DEFAULT_CREDIT_LIMIT
                      ? [t("profit.reasonOverLimit", { amount: formatCurrency(customer.outstanding) })]
                      : []),
                    ...(customer.overdueAmount > 0
                      ? [t("profit.reasonOverdue", { days: 30 })]
                      : []),
                  ];

                  return (
                    <tr key={customer.id}>
                      <td>{customer.name}</td>
                      <td>{formatCurrency(customer.outstanding)}</td>
                      <td>
                        {unpaidDays !== null
                          ? t("profit.days", { count: unpaidDays })
                          : t("profit.notAvailable")}
                      </td>
                      <td>
                        <span
                          className={
                            customer.riskLevel === "high"
                              ? "profit-risk-badge"
                              : "profit-safe-badge"
                          }
                        >
                          {customer.riskLevel === "high" ? (
                            <>
                              <AlertTriangle size={14} />
                              {t("profit.atRisk")}
                            </>
                          ) : (
                            <>
                              <CheckCircle2 size={14} />
                              {t("profit.safe")}
                            </>
                          )}
                        </span>
                      </td>
                      <td>
                        {riskReasons.length > 0
                          ? riskReasons.join(", ")
                          : t("profit.noRiskDetected")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

export default ProfitInsights;
