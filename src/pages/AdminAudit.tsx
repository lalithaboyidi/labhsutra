import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type AuditRow = {
  id: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  user_id: string;
  created_at: string;
};

export default function AdminAudit() {
  const [rows, setRows] = useState<AuditRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadAudit() {
      const { data, error } = await supabase
        .from("shop_audit_logs")
        .select("id, action, entity_type, entity_id, user_id, created_at")
        .order("created_at", { ascending: false })
        .limit(100);

      if (!active) return;

      if (error) setError("Access denied or unable to load audit logs.");
      else setRows(data ?? []);

      setLoading(false);
    }

    loadAudit();
    return () => { active = false; };
  }, []);

  return (
    <section className="panel" style={{ padding: 20, overflowX: "auto" }}>
      <h2>Security Audit Log</h2>
      <p>Critical actions recorded by LabhSutra.</p>

      {loading && <p>Loading...</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && rows.length === 0 && <p>No audit records.</p>}

      {rows.length > 0 && (
        <table style={{ width: "100%", minWidth: 550 }}>
          <thead>
            <tr>
              <th>Action</th>
              <th>Entity</th>
              <th>User ID</th>
              <th>Time</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(row => (
              <tr key={row.id}>
                <td>{row.action}</td>
                <td>{row.entity_type ?? "-"}</td>
                <td>{row.user_id}</td>
                <td>{new Date(row.created_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
