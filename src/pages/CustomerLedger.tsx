import "./CustomerLedger.css";
import { useMemo, useState } from "react";
import { Search, Plus, IndianRupee, Users, Wallet, X } from "lucide-react";
import { useTranslation } from "react-i18next";

type Customer = {
  id: number;
  name: string;
  phone: string;
  outstanding: number;
};

type Transaction = {
  id: number;
  customerId: number;
  customerName: string;
  type: "Credit" | "Payment";
  amount: number;
  date: string;
};

function CustomerLedger() {
  const { t } = useTranslation();
  const [customers, setCustomers] = useState<Customer[]>([
    { id: 1, name: "Ramesh Kumar", phone: "9876543210", outstanding: 4500 },
    { id: 2, name: "Sita Devi", phone: "9876543211", outstanding: 2800 },
    { id: 3, name: "Ravi Teja", phone: "9876543212", outstanding: 1200 },
    { id: 4, name: "Lakshmi", phone: "9876543213", outstanding: 0 },
  ]);

  const [transactions, setTransactions] = useState<Transaction[]>([
    { id: 1, customerId: 1, customerName: "Ramesh Kumar", type: "Credit", amount: 4500, date: "Today" },
    { id: 2, customerId: 2, customerName: "Sita Devi", type: "Credit", amount: 2800, date: "Today" },
    { id: 3, customerId: 3, customerName: "Ravi Teja", type: "Credit", amount: 1200, date: "Yesterday" },
  ]);

  const [search, setSearch] = useState("");
  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [showTransactionForm, setShowTransactionForm] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<number | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [transactionType, setTransactionType] = useState<"Credit" | "Payment">("Credit");

  const totalOutstanding = useMemo(
    () => customers.reduce((total, customer) => total + customer.outstanding, 0),
    [customers]
  );

  const filteredCustomers = customers.filter((customer) =>
    `${customer.name} ${customer.phone}`.toLowerCase().includes(search.toLowerCase())
  );

  const formatCurrency = (value: number) =>
    `₹${value.toLocaleString("en-IN")}`;

  function addCustomer() {
    if (!customerName.trim() || !/^\d{10}$/.test(phone.trim())) {
      alert(t("demoLedger.invalidCustomer"));
      return;
    }

    setCustomers((previous) => [
      ...previous,
      {
        id: Date.now(),
        name: customerName.trim(),
        phone: phone.trim(),
        outstanding: 0,
      },
    ]);

    setCustomerName("");
    setPhone("");
    setShowCustomerForm(false);
  }

  function addTransaction() {
    const numericAmount = Number(amount);
    const customer = customers.find((item) => item.id === selectedCustomer);

    if (!customer || !Number.isFinite(numericAmount) || numericAmount <= 0) {
      alert(t("demoLedger.invalidTransaction"));
      return;
    }

    if (transactionType === "Payment" && numericAmount > customer.outstanding) {
      alert(t("demoLedger.paymentTooLarge"));
      return;
    }

    setCustomers((previous) =>
      previous.map((item) =>
        item.id === selectedCustomer
          ? {
              ...item,
              outstanding:
                item.outstanding +
                (transactionType === "Credit" ? numericAmount : -numericAmount),
            }
          : item
      )
    );

    setTransactions((previous) => [
      {
        id: Date.now(),
        customerId: customer.id,
        customerName: customer.name,
        type: transactionType,
        amount: numericAmount,
        date: new Date().toLocaleDateString("en-IN"),
      },
      ...previous,
    ]);

    setAmount("");
    setShowTransactionForm(false);
    setSelectedCustomer(null);
  }

  return (
    <div className="ledger-page">
      <div className="ledger-heading">
        <div>
          <h2>{t("nav.ledger")}</h2>
          <p>{t("demoLedger.subtitle")}</p>
        </div>
        <button className="ledger-primary-btn" onClick={() => setShowCustomerForm(true)}>
          <Plus size={17} /> {t("demoLedger.addCustomer")}
        </button>
      </div>

      <div className="ledger-stats">
        <div className="ledger-stat-card">
          <div className="ledger-stat-icon"><Wallet size={20} /></div>
          <span>{t("demoLedger.totalOutstanding")}</span>
          <h3>{formatCurrency(totalOutstanding)}</h3>
          <small>{t("demoLedger.pendingPayments")}</small>
        </div>

        <div className="ledger-stat-card">
          <div className="ledger-stat-icon"><Users size={20} /></div>
          <span>{t("demoLedger.totalCustomers")}</span>
          <h3>{customers.length}</h3>
          <small>{t("demoLedger.customersInLedger")}</small>
        </div>

        <div className="ledger-stat-card">
          <div className="ledger-stat-icon"><IndianRupee size={20} /></div>
          <span>{t("demoLedger.customersWithDues")}</span>
          <h3>{customers.filter((customer) => customer.outstanding > 0).length}</h3>
          <small>{t("demoLedger.pendingBalances")}</small>
        </div>
      </div>

      <div className="ledger-section">
        <div className="ledger-section-heading">
          <div>
            <h3>{t("demoLedger.customerAccounts")}</h3>
            <p>{t("demoLedger.accountsDescription")}</p>
          </div>
          <div className="ledger-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("demoLedger.searchCustomers")}
              aria-label={t("demoLedger.searchCustomers")}
            />
          </div>
        </div>

        <div className="ledger-table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>{t("demoLedger.customer")}</th>
                <th>{t("demoLedger.phone")}</th>
                <th>{t("demoLedger.outstanding")}</th>
                <th>{t("demoLedger.status")}</th>
                <th>{t("demoLedger.action")}</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomers.map((customer) => (
                <tr key={customer.id}>
                  <td><strong>{customer.name}</strong></td>
                  <td>{customer.phone}</td>
                  <td><strong>{formatCurrency(customer.outstanding)}</strong></td>
                  <td>
                    <span className={`ledger-status ${customer.outstanding > 0 ? "pending" : "clear"}`}>
                      {customer.outstanding > 0 ? t("demoLedger.pending") : t("demoLedger.clear")}
                    </span>
                  </td>
                  <td>
                    <button
                      className="ledger-action-btn"
                      onClick={() => {
                        setSelectedCustomer(customer.id);
                        setShowTransactionForm(true);
                      }}
                    >
                      + {t("demoLedger.record")}
                    </button>
                  </td>
                </tr>
              ))}
              {filteredCustomers.length === 0 && (
                <tr><td colSpan={5} className="ledger-empty">{t("demoLedger.noCustomers")}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="ledger-section">
        <div className="ledger-section-heading">
          <div>
            <h3>{t("demoLedger.recentTransactions")}</h3>
            <p>{t("demoLedger.recentDescription")}</p>
          </div>
        </div>

        <div className="ledger-table-wrap">
          <table className="ledger-table">
            <thead>
              <tr>
                <th>{t("demoLedger.customer")}</th>
                <th>{t("demoLedger.transaction")}</th>
                <th>{t("demoLedger.amount")}</th>
                <th>{t("demoLedger.date")}</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((transaction) => (
                <tr key={transaction.id}>
                  <td><strong>{transaction.customerName}</strong></td>
                  <td>
                    <span className={`ledger-status ${transaction.type === "Credit" ? "pending" : "clear"}`}>
                      {transaction.type === "Credit" ? t("demoLedger.credit") : t("demoLedger.payment")}
                    </span>
                  </td>
                  <td><strong>{formatCurrency(transaction.amount)}</strong></td>
                  <td>{transaction.date}</td>
                </tr>
              ))}
              {transactions.length === 0 && (
                <tr><td colSpan={4} className="ledger-empty">{t("demoLedger.noTransactions")}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showCustomerForm && (
        <div className="ledger-modal-backdrop">
          <div className="ledger-modal">
            <div className="ledger-modal-heading">
              <h3>{t("demoLedger.addCustomer")}</h3>
              <button aria-label={t("common.closeMenu")} onClick={() => setShowCustomerForm(false)}><X size={19} /></button>
            </div>
            <label htmlFor="demo-customer-name">{t("demoLedger.customerName")}</label>
            <input id="demo-customer-name" value={customerName} onChange={(event) => setCustomerName(event.target.value)} placeholder={t("demoLedger.enterCustomerName")} />
            <label htmlFor="demo-customer-phone">{t("demoLedger.phone")}</label>
            <input id="demo-customer-phone" value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={10} inputMode="numeric" placeholder={t("demoLedger.phonePlaceholder")} />
            <button className="ledger-primary-btn ledger-submit" onClick={addCustomer}>{t("demoLedger.saveCustomer")}</button>
          </div>
        </div>
      )}

      {showTransactionForm && (
        <div className="ledger-modal-backdrop">
          <div className="ledger-modal">
            <div className="ledger-modal-heading">
              <h3>{t("demoLedger.recordTransaction")}</h3>
              <button aria-label={t("common.closeMenu")} onClick={() => setShowTransactionForm(false)}><X size={19} /></button>
            </div>
            <label htmlFor="demo-transaction-type">{t("demoLedger.transactionType")}</label>
            <select id="demo-transaction-type" value={transactionType} onChange={(event) => setTransactionType(event.target.value as "Credit" | "Payment")}>
              <option value="Credit">{t("demoLedger.creditUdhari")}</option>
              <option value="Payment">{t("demoLedger.paymentReceived")}</option>
            </select>
            <label htmlFor="demo-transaction-amount">{t("demoLedger.amountRupees")}</label>
            <input id="demo-transaction-amount" type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder={t("demoLedger.enterAmount")} />
            <button className="ledger-primary-btn ledger-submit" onClick={addTransaction}>{t("demoLedger.saveTransaction")}</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default CustomerLedger;
