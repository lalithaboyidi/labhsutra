
import {
  ArrowRight,
  Wallet,
  Package,
  Truck,
  ChartNoAxesCombined,
  CheckCircle2,
  Store,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../components/LanguageSwitcher";
import "./LandingPage.css";

function LandingPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const features = [
    {
      icon: Wallet,
      title: t("landing.ledgerTitle"),
      description: t("landing.ledgerText"),
    },
    {
      icon: Package,
      title: t("landing.stockTitle"),
      description: t("landing.stockText"),
    },
    {
      icon: Truck,
      title: t("landing.supplierTitle"),
      description: t("landing.supplierText"),
    },
    {
      icon: ChartNoAxesCombined,
      title: t("landing.plannerTitle"),
      description: t("landing.plannerText"),
    },
  ];

  return (
    <div className="landing-page">
      <nav className="landing-nav">
        <div className="landing-brand">
          <div className="landing-logo">L</div>
          <span>LabhSutra</span>
        </div>

        <div className="landing-nav-links">
          <a href="#features">{t("landing.features")}</a>
          <a href="#how-it-works">{t("landing.howItWorks")}</a>
        </div>

        <div className="landing-nav-actions">
          <LanguageSwitcher />
          <button
            className="landing-login"
            onClick={() => navigate("/login")}
          >
            {t("landing.login")}
          </button>
          <button
            className="landing-signup"
            onClick={() => navigate("/signup")}
          >
            {t("landing.getStarted")} <ArrowRight size={16} />
          </button>
        </div>
      </nav>

      <main>
        <section className="landing-hero">
          <div className="landing-hero-content">
            <span className="landing-eyebrow">
              <Store size={15} /> {t("landing.eyebrow")}
            </span>

            <h1>
              {t("landing.heroLine1")}
              <br />
              {t("landing.heroLine2")}
              <br />
              <span>{t("landing.heroLine3")}</span>
            </h1>

            <p>
              {t("landing.heroText")}
            </p>

            <div className="landing-hero-actions">
              <button
                className="landing-primary"
                onClick={() => navigate("/demo")}
              >
                {t("landing.exploreDemo")} <ArrowRight size={18} />
              </button>

              <button
                className="landing-secondary"
                onClick={() => navigate("/signup")}
              >
                {t("landing.createAccount")}
              </button>
            </div>

            <div className="landing-trust">
              <CheckCircle2 size={16} />
              {t("landing.trust")}
            </div>
          </div>

          <div className="landing-preview">
            <div className="preview-top">
              <div>
                <span>{t("landing.shopOverview")}</span>
                <h3>Krishna Stores</h3>
              </div>
              <span className="preview-live">{t("landing.demo")}</span>
            </div>

            <div className="preview-balance">
              <span>{t("landing.availableCash")}</span>
              <strong>₹68,000</strong>
              <small>{t("landing.sampleData")}</small>
            </div>

            <div className="preview-stats">
              <div>
                <span>{t("landing.customerDues")}</span>
                <strong>₹42,500</strong>
              </div>
              <div>
                <span>{t("landing.lowStock")}</span>
                <strong>08</strong>
              </div>
            </div>

            <div className="preview-activity">
              <span>{t("landing.snapshot")}</span>
              <div><span>{t("landing.rice")}</span><strong>{t("landing.lowStock")}</strong></div>
              <div><span>{t("landing.plannedPurchases")}</span><strong>₹24,800</strong></div>
              <div><span>{t("landing.customerRecords")}</span><strong>04</strong></div>
            </div>
          </div>
        </section>

        <section className="landing-features" id="features">
          <div className="landing-section-heading">
            <span>{t("landing.toolsEyebrow")}</span>
            <h2>{t("landing.toolsTitle")}</h2>
            <p>
              {t("landing.toolsText")}
            </p>
          </div>

          <div className="landing-feature-grid">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <article className="landing-feature-card" key={feature.title}>
                  <div className="feature-icon">
                    <Icon size={22} />
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="landing-how" id="how-it-works">
          <div>
            <span>{t("landing.getStarted")}</span>
            <h2>{t("landing.howTitle")}</h2>
            <p>
              {t("landing.howText")}
            </p>
          </div>

          <button
            className="landing-primary"
            onClick={() => navigate("/demo")}
          >
            {t("landing.tryLabhSutra")} <ArrowRight size={18} />
          </button>
        </section>
      </main>

      <footer className="landing-footer">
        <div className="landing-brand">
          <div className="landing-logo">L</div>
          <span>LabhSutra</span>
        </div>
        <p>{t("landing.footer")}</p>
        <small>{t("landing.copyright")}</small>
      </footer>
    </div>
  );
}

export default LandingPage;
