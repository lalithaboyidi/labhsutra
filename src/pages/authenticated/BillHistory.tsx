import "./BillHistory.css";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Receipt } from "lucide-react";
import { supabase } from "../../lib/supabase";

type Bill = {
  id: string;
  created_at: string;
  subtotal: number;
  paid_amount: number;
  balance_due: number;
  payment_status: string;
  customer_id: string | null;
};

type BillItem = {
  id: string;
  bill_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
};

type Customer = {
  id: string;
  name: string;
};

function BillHistory() {
  const [bills, setBills] = useState<Bill[]>([]);
  const [items, setItems] = useState<BillItem[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expandedBill, setExpandedBill] = useState("");

  const loadBills = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [billResult, itemResult, customerResult] =
        await Promise.all([
          supabase
            .from("bills")
            .select(
              "id, created_at, subtotal, paid_amount, balance_due, payment_status, customer_id"
            )
            .order("created_at", { ascending: false }),
          supabase
            .from("bill_items")
            .select(
              "id, bill_id, product_name, quantity, unit_price, line_total"
            ),
          supabase.from("customers").select("id, name"),
        ]);

      if (billResult.error) throw billResult.error;
      if (itemResult.error) throw itemResult.error;
      if (customerResult.error) throw customerResult.error;

      setBills(
        (billResult.data ?? []).map((bill) => ({
          ...bill,
          subtotal: Number(bill.subtotal),
          paid_amount: Number(bill.paid_amount),
          balance_due: Number(bill.balance_due),
        }))
      );

      setItems(
        (itemResult.data ?? []).map((item) => ({
          ...item,
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
          line_total: Number(item.line_total),
        }))
      );

      setCustomers(customerResult.data ?? []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load bill history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBills();
  }, [loadBills]);

  const currency = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(value);

  const customerName = (id: string | null) =>
    customers.find((customer) => customer.id === id)?.name ??
    (id ? "Customer" : "Walk-in customer");

  return (
    <div className="bill-history-page">
      <div className="bill-history-heading">
        <div>
          <h2>Bill History</h2>
          <p>View previously generated customer bills.</p>
        </div>

        <button onClick={() => void loadBills()} disabled={loading}>
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      {error && <div className="bill-history-error">{error}</div>}

      {loading ? (
        <p>Loading bills...</p>
      ) : bills.length === 0 ? (
        <div className="bill-history-empty">
          <Receipt size={32} />
          <p>No bills generated yet.</p>
        </div>
      ) : (
        <div className="bill-history-list">
          {bills.map((bill) => {
            const billItems = items.filter(
              (item) => item.bill_id === bill.id
            );

            const expanded = expandedBill === bill.id;

            return (
              <section className="bill-history-card" key={bill.id}>
                <div className="bill-history-card-heading">
                  <div>
                    <strong>Bill #{bill.id.slice(0, 8)}</strong>
                    <p>{customerName(bill.customer_id)}</p>
                    <small>
                      {new Date(bill.created_at).toLocaleString("en-IN")}
                    </small>
                  </div>

                  <span className={`bill-history-status ${bill.payment_status}`}>
                    {bill.payment_status.toUpperCase()}
                  </span>
                </div>

                <div className="bill-history-amounts">
                  <div>
                    <span>Total</span>
                    <strong>{currency(bill.subtotal)}</strong>
                  </div>
                  <div>
                    <span>Paid</span>
                    <strong>{currency(bill.paid_amount)}</strong>
                  </div>
                  <div>
                    <span>Due</span>
                    <strong>{currency(bill.balance_due)}</strong>
                  </div>
                </div>

                <button
                  className="bill-history-details"
                  onClick={() =>
                    setExpandedBill(expanded ? "" : bill.id)
                  }
                >
                  {expanded ? "Hide items" : "View bill items"}
                </button>

                {expanded && (
                  <div className="bill-history-items">
                    {billItems.length === 0 ? (
                      <p>No item details found.</p>
                    ) : (
                      billItems.map((item) => (
                        <div key={item.id}>
                          <span>
                            {item.product_name} × {item.quantity}
                          </span>
                          <strong>{currency(item.line_total)}</strong>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default BillHistory;
