
import { useState, type FormEvent } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Store,
  Mail,
  Lock,
  User,
  Phone,
  ArrowRight,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";
import { signIn, signUp } from "../lib/auth";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../components/LanguageSwitcher";
import "./AuthPage.css";

function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { t } = useTranslation();

  const isSignup = location.pathname === "/signup";

  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [shopName, setShopName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setAuthError("");
    setAuthMessage("");

    try {
      if (isSignup) {
        const result = await signUp({
          fullName: name,
          shopName,
          phone,
          email,
          password,
        });

        if (!result.session) {
          setAuthMessage(t("auth.confirmEmail"));
          return;
        }
      } else {
        await signIn(email, password);
      }

      navigate("/app", { replace: true });
    } catch (error) {
      setAuthError(
        t("auth.error")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <button
          className="auth-brand"
          onClick={() => navigate("/")}
        >
          <span className="auth-logo">L</span>
          <span>LabhSutra</span>
        </button>

        <div className="auth-message">
            <span className="auth-eyebrow">
            <Store size={15} /> {t("auth.eyebrow")}
          </span>

          <h1>
            {t("auth.hero1")}
            <br />
            <span>{t("auth.hero2")}</span>
          </h1>

          <p>
            {t("auth.heroText")}
          </p>

          <div className="auth-benefit">
            <ShieldCheck size={19} />
            <span>{t("auth.benefit")}</span>
          </div>
        </div>

        <div className="auth-left-footer">
        {t("landing.footer")}
        </div>
      </div>

      <div className="auth-right">
        <LanguageSwitcher />
        <button
          className="auth-back"
          onClick={() => navigate("/")}
        >
          {t("auth.backHome")}
        </button>

        <div className="auth-form-container">
          <div className="auth-form-heading">
            <span className="auth-eyebrow">
              {isSignup ? t("landing.getStarted") : t("auth.welcomeBack")}
            </span>

            <h2>
              {isSignup ? t("auth.createTitle") : t("auth.welcomeBack")}
            </h2>

            <p>
              {isSignup
                ? t("auth.createText")
                : t("auth.loginText")}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            {isSignup && (
              <>
                <label>
                  {t("auth.fullName")}
                  <div className="auth-input-wrap">
                    <User size={17} />
                    <input
                      type="text"
                      placeholder={t("auth.enterFullName")}
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                    />
                  </div>
                </label>

                <label>
                  {t("auth.shopName")}
                  <div className="auth-input-wrap">
                    <Store size={17} />
                    <input
                      type="text"
                      placeholder={t("auth.enterShopName")}
                      value={shopName}
                      onChange={(event) => setShopName(event.target.value)}
                      required
                    />
                  </div>
                </label>

                <label>
                  {t("auth.phone")}
                  <div className="auth-input-wrap">
                    <Phone size={17} />
                    <input
                      type="tel"
                      placeholder={t("auth.phonePlaceholder")}
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      pattern="[0-9]{10}"
                      maxLength={10}
                      required
                    />
                  </div>
                </label>
              </>
            )}

            <label>
              {t("auth.email")}
              <div className="auth-input-wrap">
                <Mail size={17} />
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            </label>

            <label>
              {t("auth.password")}
              <div className="auth-input-wrap">
                <Lock size={17} />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder={t("auth.passwordPlaceholder")}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={6}
                  required
                />

                <button
                  type="button"
                  className="auth-eye"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? t("auth.hidePassword") : t("auth.showPassword")
                  }
                >
                  {showPassword ? (
                    <EyeOff size={17} />
                  ) : (
                    <Eye size={17} />
                  )}
                </button>
              </div>
            </label>

            {authError && (
              <p
                className="auth-error"
                role="alert"
                style={{ color: "#dc2626", fontSize: "14px" }}
              >
                {authError}
              </p>
            )}

            {authMessage && (
              <p
                className="auth-success"
                role="status"
                style={{ color: "#15803d", fontSize: "14px" }}
              >
                {authMessage}
              </p>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading
                ? t("auth.pleaseWait")
                : isSignup
                  ? t("auth.createAccount")
                  : t("auth.logIn")}

              {!loading && <ArrowRight size={17} />}
            </button>
          </form>

          <div className="auth-switch">
            {isSignup
              ? t("auth.haveAccount")
              : t("auth.newHere")}

            <button
              onClick={() =>
                navigate(isSignup ? "/login" : "/signup")
              }
            >
              {isSignup ? t("auth.logIn") : t("auth.createAccount")}
            </button>
          </div>

          <div className="auth-demo-link">
            <span>{t("auth.justExploring")}</span>
            <button onClick={() => navigate("/demo")}>
              {t("auth.exploreDemoInstead")}
            </button>
          </div>

          <p className="auth-note">
            {t("auth.accountSecurityNote")}
          </p>
        </div>
      </div>
    </div>
  );
}

export default AuthPage;
