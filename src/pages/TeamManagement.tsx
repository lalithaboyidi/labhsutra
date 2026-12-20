import { useState, type FormEvent } from "react";
import { secureRpc } from "../lib/secureRpc";

export default function TeamManagement() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("staff");
  const [result, setResult] = useState("");
  const [invitationLink, setInvitationLink] = useState("");
  const [loading, setLoading] = useState(false);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setResult("");
    setInvitationLink("");

    try {
      const data = await secureRpc(
        "create_shop_invitation",
        {
          p_email: email.trim(),
          p_role: role
        }
      );

      const invitation = Array.isArray(data) ? data[0] : data;

      const token =
        typeof invitation === "string"
          ? invitation
          : invitation?.invitation_token;

      if (!token) {
        throw new Error(
          "Invitation created, but no invitation token was returned."
        );
      }

      const link =
        `${window.location.origin}/accept-invitation?token=${token}`;

      setInvitationLink(link);
      setResult("Invitation created successfully. Share the link below.");
      setEmail("");
    } catch (error: unknown) {
      if (typeof error === "object" && error !== null) {
        const details = error as {
          message?: string;
          code?: string;
          details?: string;
          hint?: string;
        };

        setResult(
          [
            details.message || "Invitation failed.",
            details.code ? `Code: ${details.code}` : "",
            details.details ? `Details: ${details.details}` : "",
            details.hint ? `Hint: ${details.hint}` : ""
          ].filter(Boolean).join("\n")
        );
      } else {
        setResult(
          error instanceof Error
            ? error.message
            : "Invitation failed. Unknown error."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  async function copyInvitation() {
    try {
      await navigator.clipboard.writeText(invitationLink);
      setResult("Invitation link copied successfully.");
    } catch {
      setResult("Copy failed. Select and copy the invitation link manually.");
    }
  }

  return (
    <section style={{ maxWidth: 550, padding: 24 }}>
      <h2>Team Management</h2>
      <p>Invite staff and administrators to your shop.</p>

      <form onSubmit={invite}>
        <label htmlFor="team-email">Email address</label>

        <input
          id="team-email"
          type="email"
          required
          value={email}
          onChange={e => setEmail(e.target.value)}
          style={inputStyle}
        />

        <label htmlFor="team-role">Assign role</label>

        <select
          id="team-role"
          value={role}
          onChange={e => setRole(e.target.value)}
          style={inputStyle}
        >
          <option value="staff">Staff</option>
          <option value="admin">Admin</option>
        </select>

        <button
          type="submit"
          disabled={loading}
          style={buttonStyle}
        >
          {loading ? "Creating..." : "Create Invitation"}
        </button>
      </form>

      {result && (
        <pre
          role="status"
          style={{
            whiteSpace: "pre-wrap",
            overflowWrap: "anywhere",
            marginTop: 20,
            color: invitationLink ? "#15803d" : "#b91c1c"
          }}
        >
          {result}
        </pre>
      )}

      {invitationLink && (
        <div style={{ marginTop: 15 }}>
          <label>Invitation link</label>

          <input
            readOnly
            value={invitationLink}
            onClick={e => e.currentTarget.select()}
            style={inputStyle}
          />

          <button
            type="button"
            onClick={copyInvitation}
            style={buttonStyle}
          >
            Copy Invitation Link
          </button>
        </div>
      )}
    </section>
  );
}

const inputStyle = {
  display: "block",
  width: "100%",
  padding: 12,
  margin: "10px 0 20px",
  boxSizing: "border-box" as const
};

const buttonStyle = {
  padding: 12,
  background: "#15803d",
  color: "white",
  border: 0,
  borderRadius: 8,
  cursor: "pointer"
};
