
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ShoppingCart,
  Plus,
  Trash2,
  Wallet,
  IndianRupee,
  Package,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import "./PurchasePlanner.css";

type Offer = {
  id: number;
  product: string;
  supplier: string;
  price: number;
  unit: string;
  moq: number;
};

type PlanItem = {
  id: number;
  offerId: number;
  quantity: number;
};

const demoOffers: Offer[] = [
  { id: 1, product: "Rice 25kg", supplier: "Sri Lakshmi Traders", price: 1180, unit: "bag", moq: 5 },
  { id: 2, product: "Rice 25kg", supplier: "Venkateswara Wholesale", price: 1220, unit: "bag", moq: 2 },
  { id: 3, product: "Rice 25kg", supplier: "Annapurna Distributors", price: 1150, unit: "bag", moq: 10 },
  { id: 4, product: "Sugar 1kg", supplier: "Sri Sai Agencies", price: 42, unit: "pack", moq: 50 },
  { id: 5, product: "Sugar 1kg", supplier: "Balaji Wholesale", price: 44, unit: "pack", moq: 25 },
  { id: 6, product: "Sunflower Oil 1L", supplier: "Fresh Oil Suppliers", price: 132, unit: "bottle", moq: 24 },
  { id: 7, product: "Sunflower Oil 1L", supplier: "Coastal Distributors", price: 128, unit: "bottle", moq: 48 },
];

const AVAILABLE_CASH = 68000;

function PurchasePlanner() {
  const { t } = useTranslation();
  const [items, setItems] = useState<PlanItem[]>([]);
  const [selectedOffer, setSelectedOffer] = useState("1");
  const [quantity, setQuantity] = useState("5");

  const total = useMemo(() => {
    return items.reduce((sum, item) => {
      const offer = demoOffers.find((entry) => entry.id === item.offerId);
      return sum + (offer ? offer.price * item.quantity : 0);
    }, 0);
  }, [items]);

  const addItem = () => {
    const offer = demoOffers.find((entry) => entry.id === Number(selectedOffer));
    const qty = Number(quantity);

    if (!offer || !Number.isInteger(qty) || qty < offer.moq) {
      alert(t("demoPlanner.minimumOrderError", { quantity: offer?.moq ?? 1 }));
      return;
    }

    setItems((current) => [
      ...current,
      { id: Date.now(), offerId: offer.id, quantity: qty },
    ]);
  };

  const removeItem = (id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  };

  const remaining = AVAILABLE_CASH - total;
  const withinBudget = remaining >= 0;

  return (
    <div className="planner-page">
      <div className="planner-heading">
        <div>
          <span className="planner-eyebrow">{t("demoPlanner.eyebrow")}</span>
          <h1>{t("nav.planner")}</h1>
          <p>{t("demoPlanner.subtitle")}</p>
        </div>
        <span className="planner-demo-label">{t("common.demoData")}</span>
      </div>

      <div className="planner-summary">
        <div className="planner-stat">
          <span><Wallet size={18} /> {t("demoPlanner.availableCash")}</span>
          <h2>₹{AVAILABLE_CASH.toLocaleString("en-IN")}</h2>
          <small>{t("demoPlanner.sampleCash")}</small>
        </div>

        <div className="planner-stat">
          <span><ShoppingCart size={18} /> {t("demoPlanner.plannedPurchases")}</span>
          <h2>₹{total.toLocaleString("en-IN")}</h2>
          <small>{t("demoPlanner.purchaseItems", { count: items.length })}</small>
        </div>

        <div className="planner-stat">
          <span><IndianRupee size={18} /> {t("demoPlanner.remainingBudget")}</span>
          <h2 className={withinBudget ? "planner-positive" : "planner-negative"}>
            ₹{remaining.toLocaleString("en-IN")}
          </h2>
          <small>{t("demoPlanner.afterPurchases")}</small>
        </div>
      </div>

      <section className="planner-card">
        <div className="planner-section-heading">
          <div>
            <h2><Plus size={19} /> {t("demoPlanner.addPurchase")}</h2>
            <p>{t("demoPlanner.addDescription")}</p>
          </div>
        </div>

        <div className="planner-add-form">
          <label>
            {t("demoPlanner.productSupplier")}
            <select
              value={selectedOffer}
              onChange={(event) => {
                const offer = demoOffers.find(
                  (entry) => entry.id === Number(event.target.value)
                );
                setSelectedOffer(event.target.value);
                setQuantity(String(offer?.moq ?? 1));
              }}
            >
              {demoOffers.map((offer) => (
                <option key={offer.id} value={offer.id}>
                  {offer.product} — {offer.supplier} (₹{offer.price}/{offer.unit})
                </option>
              ))}
            </select>
          </label>

          <label>
            {t("demoPlanner.quantity")}
            <input
              type="number"
              min="1"
              step="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </label>

          <button className="planner-add-button" onClick={addItem}>
            <Plus size={17} /> {t("demoPlanner.addToPlan")}
          </button>
        </div>

        <p className="planner-hint">
          <Package size={15} /> {t("demoPlanner.moqHint")}
        </p>
      </section>

      <section className="planner-card">
        <div className="planner-section-heading">
          <div>
            <h2><ShoppingCart size={19} /> {t("demoPlanner.purchaseList")}</h2>
            <p>{t("demoPlanner.reviewDescription")}</p>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="planner-empty">
            <ShoppingCart size={32} />
            <h3>{t("demoPlanner.noPurchases")}</h3>
            <p>{t("demoPlanner.emptyDescription")}</p>
          </div>
        ) : (
          <div className="planner-table-wrap">
            <table className="planner-table">
              <thead>
                <tr>
                  <th>{t("demoPlanner.product")}</th>
                  <th>{t("demoPlanner.supplier")}</th>
                  <th>{t("demoPlanner.quantity")}</th>
                  <th>{t("demoPlanner.unitPrice")}</th>
                  <th>{t("demoPlanner.total")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const offer = demoOffers.find(
                    (entry) => entry.id === item.offerId
                  )!;

                  return (
                    <tr key={item.id}>
                      <td>{offer.product}</td>
                      <td>{offer.supplier}</td>
                      <td>{item.quantity} {offer.unit}</td>
                      <td>₹{offer.price.toLocaleString("en-IN")}</td>
                      <td className="planner-item-total">
                        ₹{(offer.price * item.quantity).toLocaleString("en-IN")}
                      </td>
                      <td>
                        <button
                          className="planner-remove"
                          onClick={() => removeItem(item.id)}
                          aria-label={t("demoPlanner.removePurchase")}
                        >
                          <Trash2 size={17} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="planner-total-row">
          <span>{t("demoPlanner.grandTotal")}</span>
          <strong>₹{total.toLocaleString("en-IN")}</strong>
        </div>
      </section>

      <section className={`planner-budget ${withinBudget ? "budget-ok" : "budget-warning"}`}>
        {withinBudget ? <CheckCircle size={22} /> : <AlertCircle size={22} />}
        <div>
          <h3>{withinBudget ? t("demoPlanner.withinBudget") : t("demoPlanner.budgetExceeded")}</h3>
          <p>
            {withinBudget
              ? t("demoPlanner.remainingAfter", { amount: `₹${remaining.toLocaleString("en-IN")}` })
              : t("demoPlanner.needMore", { amount: `₹${Math.abs(remaining).toLocaleString("en-IN")}` })}
          </p>
        </div>
      </section>

      <p className="planner-disclaimer">
        {t("demoPlanner.disclaimer")}
      </p>
    </div>
  );
}

export default PurchasePlanner;
