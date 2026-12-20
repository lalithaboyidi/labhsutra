import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  acceptShopInvitation,
  signIn,
  signUpStaff,
} from "../lib/auth";

type Mode = "login" | "signup";

export default function AcceptInvitation() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token") ?? "";
  const validToken = /^[a-f0-9]{64}$/.test(token);

  const [mode, setMode] = useState<Mode>("signup");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      if (!validToken) {
        throw new Error("Invalid or missing invitation link.");
      }

      if (mode === "signup") {
        const result = await signUpStaff({
          fullName: name,
          phone,
          email,
          password,
          invitationToken: token,
        });

        if (!result.session) {
          setMode("login");
          setMessage(
            "Account created! Check your email and confirm your account. Then return here and log in to accept your invitation."
          );
          return;
        }
      } else {
        await signIn(email, password);
      }

      await acceptShopInvitation(token);
      navigate("/app", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete the invitation process."
      );
    } finally {
      setLoading(false);
    }
  }

  function changeMode(nextMode: Mode) {
    setMode(nextMode);
    setError("");
    setMessage("");
  }

  return (
    <main style={pageStyle}>
      <section style={cardStyle}>
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <div style={logoStyle}>L</div>
          <h1 style={{ marginBottom: "8px" }}>Join a LabhSutra Shop</h1>
          <p style={{ color: "#64748b", fontSize: "14px" }}>
            You've been invited to join an existing shop workspace.
          </p>
        </div>

        {!validToken ? (
          <p role="alert" style={errorStyle}>
            Invitation token is missing or invalid. Please use the original
            invitation link.
          </p>
        ) : (
          <>
            <div style={tabStyle}>
              <button
                type="button"
                onClick={() => changeMode("signup")}
                style={mode === "signup" ? activeTabStyle : tabButtonStyle}
              >
                New Staff
              </button>

              <button
                type="button"
                onClick={() => changeMode("login")}
                style={mode === "login" ? activeTabStyle : tabButtonStyle}
              >
                Existing Account
              </button>
            </div>

            <h2 style={{ fontSize: "20px", marginBottom: "6px" }}>
              {mode === "signup"
                ? "Create your staff account"
                : "Sign in to accept"}
            </h2>

            <p style={descriptionStyle}>
              {mode === "signup"
                ? "Enter your details to create your account."
                : "Sign in using the email address that received the invitation."}
            </p>

            <form onSubmit={handleSubmit}>
              {mode === "signup" && (
                <>
                  <label style={labelStyle} htmlFor="staff-name">
                    Full Name
                  </label>
                  <input
                    id="staff-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    minLength={2}
                    maxLength={100}
                    required
                    style={inputStyle}
                    placeholder="Enter your full name"
                  />

                  <label style={labelStyle} htmlFor="staff-phone">
                    Phone Number
                  </label>
                  <input
                    id="staff-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    pattern="[0-9]{10}"
                    maxLength={10}
                    required
                    style={inputStyle}
                    placeholder="10-digit mobile number"
                  />
                </>
              )}

              <label style={labelStyle} htmlFor="staff-email">
                Email Address
              </label>
              <input
                id="staff-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
                style={inputStyle}
                placeholder="Enter invited email address"
              />

              <label style={labelStyle} htmlFor="staff-password">
                Password
              </label>
              <input
                id="staff-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={
                  mode === "signup" ? "new-password" : "current-password"
                }
                minLength={6}
                required
                style={inputStyle}
                placeholder="Enter your password"
              />

              {error && (
                <p role="alert" style={errorStyle}>
                  {error}
                </p>
              )}

              {message && (
                <p role="status" style={successStyle}>
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  ...submitStyle,
                  opacity: loading ? 0.7 : 1,
                }}
              >
                {loading
                  ? "Please wait..."
                  : mode === "signup"
                    ? "Create Staff Account"
                    : "Sign In & Accept Invitation"}
              </button>
            </form>

            <p style={footerStyle}>
              {mode === "signup"
                ? "Already registered? "
                : "New staff member? "}

              <button
                type="button"
                onClick={() =>
                  changeMode(mode === "signup" ? "login" : "signup")
                }
                style={linkStyle}
              >
                {mode === "signup" ? "Sign in" : "Create an account"}
              </button>
            </p>
          </>
        )}

        <button
          type="button"
          onClick={() => navigate("/login")}
          style={backButtonStyle}
        >
          Back to Login
        </button>
      </section>
    </main>
  );
}

const pageStyle = {
  minHeight: "100vh",
  display: "grid",
  placeItems: "center",
  padding: "24px",
  background: "#f8fafc",
};

const cardStyle = {
  width: "100%",
  maxWidth: "440px",
  padding: "30px",
  background: "white",
  borderRadius: "14px",
  boxShadow: "0 5px 25px rgba(0,0,0,0.08)",
  boxSizing: "border-box" as const,
};

const logoStyle = {
  width: "48px",
  height: "48px",
  display: "grid",
  placeItems: "center",
  margin: "0 auto 14px",
  borderRadius: "12px",
  background: "#15803d",
  color: "white",
  fontSize: "25px",
  fontWeight: 700,
};

const tabStyle = {
  display: "flex",
  gap: "8px",
  marginBottom: "24px",
};

const tabButtonStyle = {
  flex: 1,
  padding: "11px 6px",
  border: "1px solid #e2e8f0",
  borderRadius: "8px",
  background: "white",
  color: "#475569",
  cursor: "pointer",
};

const activeTabStyle = {
  ...tabButtonStyle,
  background: "#15803d",
  color: "white",
  borderColor: "#15803d",
};

const descriptionStyle = {
  color: "#64748b",
  fontSize: "14px",
  marginBottom: "22px",
};

const labelStyle = {
  display: "block",
  fontSize: "14px",
  fontWeight: 600,
  marginBottom: "7px",
};

const inputStyle = {
  display: "block",
  width: "100%",
  boxSizing: "border-box" as const,
  padding: "12px",
  marginBottom: "18px",
  border: "1px solid #cbd5e1",
  borderRadius: "8px",
  fontSize: "14px",
};

const submitStyle = {
  width: "100%",
  padding: "13px",
  background: "#15803d",
  color: "white",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  fontWeight: 600,
};

const errorStyle = {
  color: "#dc2626",
  background: "#fef2f2",
  padding: "11px",
  borderRadius: "8px",
  fontSize: "13px",
  marginBottom: "16px",
};

const successStyle = {
  color: "#166534",
  background: "#f0fdf2",
  padding: "11px",
  borderRadius: "8px",
  fontSize: "13px",
  marginBottom: "16px",
};

const footerStyle = {
  textAlign: "center" as const,
  fontSize: "14px",
  marginTop: "20px",
};

const linkStyle = {
  border: "none",
  background: "none",
  color: "#15803d",
  fontWeight: 600,
  cursor: "pointer",
};

const backButtonStyle = {
  width: "100%",
  marginTop: "16px",
  padding: "10px",
  background: "transparent",
  border: "none",
  color: "#64748b",
  cursor: "pointer",
};
