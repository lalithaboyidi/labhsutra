import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Plus,
  Trash2,
  ClipboardList,
  Package,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import {
  getSupplierOffers,
  type SupplierOffer,
} from "../../services/supplierService";

import {
  createPurchasePlan,
  getPurchasePlans,
  type SavedPurchasePlan,
} from "../../services/purchasePlannerService";

import "./PurchasePlanner.css";

type PlannerItem = {
  offerId: string;
  quantity: number;
};

function PurchasePlanner() {
  const { t, i18n } = useTranslation();
  const [offers, setOffers] = useState<SupplierOffer[]>([]);
  const [plans, setPlans] = useState<SavedPurchasePlan[]>([]);
  const [items, setItems] = useState<PlannerItem[]>([]);
  const [selectedOffer, setSelectedOffer] = useState("");
  const [quantity, setQuantity] = useState("1");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [supplierOffers, savedPlans] = await Promise.all([
        getSupplierOffers(),
        getPurchasePlans(),
      ]);

      setOffers(supplierOffers);
      setPlans(savedPlans);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("purchasePlanner.loadFailure")
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, [t]);

  const selectedOfferData = offers.find(
    (offer) => offer.id === selectedOffer
  );

  const total = useMemo(
    () =>
      items.reduce((sum, item) => {
        const offer = offers.find((entry) => entry.id === item.offerId);
        return sum + (offer ? offer.price * item.quantity : 0);
      }, 0),
    [items, offers]
  );

  const formatCurrency = (value: number) =>
    `₹${value.toLocaleString("en-IN")}`;

  function addItem() {
    setError("");
    setSuccess("");

    if (!selectedOfferData) {
      setError(t("purchasePlanner.selectOffer"));
      return;
    }

    const parsedQuantity = Number(quantity);

    if (
      !Number.isInteger(parsedQuantity) ||
      parsedQuantity < selectedOfferData.moq
    ) {
      setError(
        t("purchasePlanner.minimumOrder", { quantity: selectedOfferData.moq, unit: selectedOfferData.unit })
      );
      return;
    }

    setItems((current) => {
      const existing = current.find(
        (item) => item.offerId === selectedOffer
      );

      if (existing) {
        return current.map((item) =>
          item.offerId === selectedOffer
            ? { ...item, quantity: item.quantity + parsedQuantity }
            : item
        );
      }

      return [
        ...current,
        {
          offerId: selectedOffer,
          quantity: parsedQuantity,
        },
      ];
    });

    setQuantity("1");
    setSuccess(t("purchasePlanner.itemAdded"));
  }

  function removeItem(offerId: string) {
    setItems((current) =>
      current.filter((item) => item.offerId !== offerId)
    );
    setSuccess("");
  }

  async function savePlan() {
    setError("");
    setSuccess("");

    if (items.length === 0) {
      setError(t("purchasePlanner.emptyPlan"));
      return;
    }

    try {
      setSaving(true);

      const planId = await createPurchasePlan(
        items.map((item) => ({
          supplier_offer_id: item.offerId,
          quantity: item.quantity,
        }))
      );

      const updatedPlans = await getPurchasePlans();
      setPlans(updatedPlans);
      setItems([]);
      setSuccess(t("purchasePlanner.saved", { reference: planId }));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t("purchasePlanner.saveFailure")
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="auth-planner-state">
        {t("purchasePlanner.loading")}
      </div>
    );
  }

  return (
    <div className="auth-planner-page">
      <div className="auth-planner-heading">
        <div>
          <h2>{t("nav.planner")}</h2>
          <p>{t("purchasePlanner.subtitle")}</p>
        </div>

        <button
          className="auth-planner-refresh"
          onClick={loadData}
          disabled={saving}
        >
          <RefreshCw size={16} />
          {t("common.refresh")}
        </button>
      </div>

      <div className="auth-planner-notice">
        <AlertCircle size={19} />
        <p>
          {t("purchasePlanner.notice")}
        </p>
      </div>

      {error && (
        <div className="auth-planner-message auth-planner-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="auth-planner-message auth-planner-success">
          {success}
        </div>
      )}

      <section className="auth-planner-section">
        <div className="auth-planner-section-heading">
          <div>
            <h3>{t("purchasePlanner.addProducts")}</h3>
            <p>{t("purchasePlanner.addDescription")}</p>
          </div>
        </div>

        <div className="auth-planner-form">
          <div className="auth-planner-field">
            <label htmlFor="planner-offer">{t("purchasePlanner.supplierOffer")}</label>
            <select
              id="planner-offer"
              value={selectedOffer}
              onChange={(event) => setSelectedOffer(event.target.value)}
            >
              <option value="">{t("purchasePlanner.selectOfferPlaceholder")}</option>
              {offers.map((offer) => (
                <option key={offer.id} value={offer.id}>
                  {offer.product} — {offer.supplier} (
                  {formatCurrency(offer.price)}/{offer.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="auth-planner-field">
            <label htmlFor="planner-quantity">{t("purchasePlanner.quantity")}</label>
            <input
              id="planner-quantity"
              type="number"
              min={selectedOfferData?.moq ?? 1}
              step="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
            {selectedOfferData && (
              <small>
                {t("purchasePlanner.minimumOnly", { quantity: selectedOfferData.moq })}{" "}
                {selectedOfferData.unit}(s)
              </small>
            )}
          </div>

          <button
            className="auth-planner-add"
            onClick={addItem}
            disabled={offers.length === 0}
          >
            <Plus size={17} />
            {t("purchasePlanner.addItem")}
          </button>
        </div>
      </section>

      <section className="auth-planner-section">
        <div className="auth-planner-section-heading">
          <div>
            <h3>{t("purchasePlanner.currentPlan")}</h3>
            <p>{t("purchasePlanner.selectedCount", { count: items.length })}</p>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="auth-planner-empty">
            <Package size={30} />
            <strong>{t("purchasePlanner.noItems")}</strong>
            <p>{t("purchasePlanner.emptyDescription")}</p>
          </div>
        ) : (
          <>
            <div className="auth-planner-table-wrap">
              <table className="auth-planner-table">
                <thead>
                  <tr>
                    <th>{t("purchasePlanner.product")}</th>
                    <th>{t("purchasePlanner.supplier")}</th>
                    <th>{t("purchasePlanner.unitPrice")}</th>
                    <th>{t("purchasePlanner.quantity")}</th>
                    <th>{t("purchasePlanner.subtotal")}</th>
                    <th>{t("purchasePlanner.action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const offer = offers.find(
                      (entry) => entry.id === item.offerId
                    );

                    if (!offer) return null;

                    return (
                      <tr key={item.offerId}>
                        <td>{offer.product}</td>
                        <td>{offer.supplier}</td>
                        <td>{formatCurrency(offer.price)}</td>
                        <td>
                          {item.quantity} {offer.unit}(s)
                        </td>
                        <td>
                          <strong>
                            {formatCurrency(offer.price * item.quantity)}
                          </strong>
                        </td>
                        <td>
                          <button
                            className="auth-planner-remove"
                            onClick={() => removeItem(item.offerId)}
                            aria-label={t("purchasePlanner.removeProduct", { product: offer.product })}
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="auth-planner-total">
              <span>{t("purchasePlanner.estimatedTotal")}</span>
              <strong>{formatCurrency(total)}</strong>
            </div>

            <div className="auth-planner-actions">
              <button
                className="auth-planner-save"
                onClick={savePlan}
                disabled={saving}
              >
                <ClipboardList size={17} />
                {saving ? t("purchasePlanner.saving") : t("purchasePlanner.savePlan")}
              </button>
            </div>
          </>
        )}
      </section>

      <section className="auth-planner-section">
        <div className="auth-planner-section-heading">
          <div>
            <h3>{t("purchasePlanner.savedPlans")}</h3>
            <p>{t("purchasePlanner.savedDescription")}</p>
          </div>
        </div>

        {plans.length === 0 ? (
          <div className="auth-planner-empty">
            <ClipboardList size={30} />
            <strong>{t("purchasePlanner.noSavedPlans")}</strong>
            <p>{t("purchasePlanner.savedEmptyDescription")}</p>
          </div>
        ) : (
          <div className="auth-planner-saved-list">
            {plans.map((plan) => (
              <div className="auth-planner-saved-card" key={plan.id}>
                <div>
                  <strong>
                    {t("purchasePlanner.planDate", { date: new Date(plan.created_at).toLocaleDateString(i18n.resolvedLanguage === "te" ? "te-IN" : i18n.resolvedLanguage === "hi" ? "hi-IN" : "en-IN") })}
                  </strong>
                  <small>
                    {t("purchasePlanner.planItemsCount", { count: plan.purchase_plan_items.length })} ·{" "}
                    {plan.status}
                  </small>
                </div>

                <strong>{formatCurrency(plan.total)}</strong>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default PurchasePlanner;
