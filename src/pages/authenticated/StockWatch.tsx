import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";

import {

  AlertTriangle,

  Package,

  IndianRupee,

  TrendingDown,

  Plus,

  Search,

  Pencil,

  Archive,

  RotateCcw,

  X,

} from "lucide-react";

import {

  createInventoryProduct,

  archiveInventoryProduct,

  getArchivedInventoryProducts,

  restoreInventoryProduct,

  getInventoryProducts,

  recordInventoryMovement,

  setProductAverageCost,

  updateInventoryProduct,

  type InventoryProduct,

} from "../../services/inventoryService";

import InventoryForecast from "../../components/InventoryForecast";

import "./StockWatch.css";
import ReadAloudButton from "../../components/ReadAloudButton";

const currency = new Intl.NumberFormat("en-IN", {

  style: "currency",

  currency: "INR",

  maximumFractionDigits: 2,

});

type ProductForm = {

  name: string;

  category: string;

  quantity: string;

  reorderLevel: string;

  unitPrice: string;

  expiryDate: string;

  unitCost: string;

};

const emptyForm: ProductForm = {

  name: "",

  category: "",

  quantity: "",

  reorderLevel: "",

  unitPrice: "",

  expiryDate: "",

  unitCost: "",

};

function getStockStatus(product: InventoryProduct) {

  if (product.quantity === 0) return "empty";

  if (product.quantity <= product.reorder_level) return "low";

return "available";

}

export default function StockWatch() {
  const { t } = useTranslation();

const [products, setProducts] = useState<InventoryProduct[]>([]);

const [archivedProducts, setArchivedProducts] = useState<

    InventoryProduct[]

  >([]);

const [loading, setLoading] = useState(true);

const [error, setError] = useState("");

const [search, setSearch] = useState("");

const [showArchived, setShowArchived] = useState(false);

const [showModal, setShowModal] = useState(false);

const [editingProduct, setEditingProduct] =

    useState<InventoryProduct | null>(null);

const [saving, setSaving] = useState(false);

const [processingId, setProcessingId] = useState<string | null>(null);

const [form, setForm] = useState<ProductForm>(emptyForm);

async function loadProducts() {

    try {

      setError("");

const [activeData, archivedData] = await Promise.all([

        getInventoryProducts(),

        getArchivedInventoryProducts(),

      ]);

      setProducts(activeData);

      setArchivedProducts(archivedData);

    } catch (err) {

      setError(

        t("stock.loadFailure")

      );

    } finally {

      setLoading(false);

    }

  }

  useEffect(() => {

    void loadProducts();

  }, []);

const lowStock = products.filter(

    (product) =>

      product.quantity > 0 &&

      product.quantity <= product.reorder_level

  ).length;

const outOfStock = products.filter(

    (product) => product.quantity === 0

  ).length;

const inventoryValue = products.reduce(

    (total, product) =>

      total + product.quantity * product.unit_price,

    0

  );

const filteredProducts = useMemo(() => {

const term = search.trim().toLowerCase();

    if (!term) return products;

return products.filter(

      (product) =>

        product.name.toLowerCase().includes(term) ||

        (product.category ?? "").toLowerCase().includes(term)

    );

  }, [products, search]);

  function updateForm(field: keyof ProductForm, value: string) {

    setForm((previous) => ({

...previous,

      [field]: value,

    }));

  }

  function closeModal() {

    if (saving) return;

    setShowModal(false);

    setEditingProduct(null);

    setForm(emptyForm);

    setError("");

  }

  function openAddModal() {

    setError("");

    setEditingProduct(null);

    setForm(emptyForm);

    setShowModal(true);

  }

  function openEditModal(product: InventoryProduct) {

    setError("");

    setEditingProduct(product);

    setForm({

      name: product.name,

      category: product.category ?? "",

      quantity: String(product.quantity),

      reorderLevel: String(product.reorder_level),

      unitPrice: String(product.unit_price),

      expiryDate: product.expiry_date ?? "",

      unitCost: product.average_cost == null

  ? ""

  : String(product.average_cost),

    });

    setShowModal(true);

  }

  function validateForm() {

const quantity = Number(form.quantity);

const reorderLevel = Number(form.reorderLevel);

const unitPrice = Number(form.unitPrice);

    if (!form.name.trim()) {

      setError(t("stock.nameRequired"));

return null;

    }

    if (!Number.isInteger(quantity) || quantity < 0) {

      setError(t("stock.invalidQuantity"));

return null;

    }

    if (!Number.isInteger(reorderLevel) || reorderLevel < 0) {

      setError(t("stock.invalidReorderLevel"));

return null;

    }

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      setError(t("stock.invalidSellingPrice"));
      return null;
    }

    const unitCost =
      form.unitCost.trim() === "" ? null : Number(form.unitCost);

    if (unitCost !== null && (!Number.isFinite(unitCost) || unitCost <= 0)) {
      setError(t("stock.invalidPurchaseCost"));
      return null;
    }

    if (!editingProduct && quantity > 0 && unitCost === null) {
      setError(t("stock.openingCostRequired"));
      return null;
    }

    if (
      editingProduct &&
      editingProduct.quantity > 0 &&
      editingProduct.average_cost == null &&
      unitCost === null
    ) {
      setError(t("stock.baselineCostRequired"));
      return null;
    }

    if (
      editingProduct &&
      quantity > editingProduct.quantity &&
      unitCost === null
    ) {
      setError(t("stock.additionalCostRequired"));
      return null;
    }

    return {
      quantity,
      reorderLevel,
      unitPrice,
      unitCost,
      expiryDate: form.expiryDate,
    };

  }

async function handleSubmit(event: FormEvent<HTMLFormElement>) {

    event.preventDefault();

const values = validateForm();

    if (!values) return;

    try {

      setSaving(true);

      setError("");

      if (!editingProduct) {

await createInventoryProduct({

          name: form.name,

          category: form.category,

          quantity: values.quantity,

          reorderLevel: values.reorderLevel,

          unitPrice: values.unitPrice,
          unitCost: values.unitCost ?? undefined,
          expiryDate: values.expiryDate,

        });

      } else {

await updateInventoryProduct(editingProduct.id, {

          name: form.name,

          category: form.category,

          reorderLevel: values.reorderLevel,

          unitPrice: values.unitPrice,

          expiryDate: values.expiryDate,

        });

        if (
          editingProduct.quantity > 0 &&
          editingProduct.average_cost == null &&
          values.unitCost !== null
        ) {
          await setProductAverageCost(editingProduct.id, values.unitCost);
        }

        const difference = values.quantity - editingProduct.quantity;
        if (difference !== 0) {
          try {
            await recordInventoryMovement({
              productId: editingProduct.id,
              movementType: difference > 0 ? "stock_in" : "stock_out",
              // The stock movement RPC expects stock_out quantity to be negative.
              quantityDelta: difference,
              unitCost: difference > 0 ? values.unitCost ?? undefined : undefined,
              note: "Quantity updated from Stock Watch",
            });

          } catch (movementError) {

await loadProducts();

            throw new Error(t("stock.quantityUpdateFailure"));

          }

        }

      }

await loadProducts();

      setShowModal(false);

      setEditingProduct(null);

      setForm(emptyForm);

    } catch (err) {

      setError(t("stock.saveFailure"));

    } finally {

      setSaving(false);

    }

  }

async function handleArchive(product: InventoryProduct) {

const confirmed = window.confirm(t("stock.archiveConfirm", { name: product.name }));

    if (!confirmed) return;

    try {

      setProcessingId(product.id);

      setError("");

await archiveInventoryProduct(product.id);

await loadProducts();

    } catch (err) {

      setError(t("stock.archiveFailure"));

    } finally {

      setProcessingId(null);

    }

  }

async function handleRestore(product: InventoryProduct) {

const confirmed = window.confirm(t("stock.restoreConfirm", { name: product.name }));

    if (!confirmed) return;

    try {

      setProcessingId(product.id);

      setError("");

await restoreInventoryProduct(product.id);

await loadProducts();

    } catch (err) {

      setError(t("stock.restoreFailure"));

    } finally {

      setProcessingId(null);

    }

  }

const expiryAlerts = products

    .filter((product) => product.expiry_date)

    .map((product) => {

const today = new Date();

      today.setHours(0, 0, 0, 0);

const expiry = new Date(`${product.expiry_date}T00:00:00`);

const daysLeft = Math.round(

        (expiry.getTime() - today.getTime()) / 86400000

      );

return { ...product, daysLeft };

    })

    .filter((product) => product.daysLeft <= 7)

    .sort((a, b) => a.daysLeft - b.daysLeft);

return (

    <div className="stock-page">

      <div className="stock-heading">

        <div>

          <h1>{t("nav.stock")}</h1>

          <p>

            {t("stock.subtitle")}

          </p>

        </div>

        <button

          className="stock-primary-btn"

          onClick={openAddModal}

        >

          <Plus size={18} />

          {t("stock.addProduct")}

        </button>

      </div>

      {error && (

        <div className="stock-alert">

          <AlertTriangle size={18} />

          <span>{error}</span>

          <button

            onClick={() => setError("")}

            aria-label={t("common.dismissError")}

          >

            <X size={16} />

          </button>

        </div>

      )}

      <div className="stock-stats">

        <div className="stock-stat-card">

          <div className="stock-icon">

            <Package size={22} />

          </div>

          <div>

            <p>{t("stock.totalProducts")}</p>

            <h2>{products.length}</h2>

          </div>

        </div>

        <div className="stock-stat-card">

          <div className="stock-icon warning">

            <AlertTriangle size={22} />

          </div>

          <div>

            <p>{t("stock.lowStock")}</p>

            <h2>{lowStock}</h2>
            <ReadAloudButton text={t("speech.stockAlert", { count: lowStock })} />

          </div>

        </div>

        <div className="stock-stat-card">

          <div className="stock-icon danger">

            <TrendingDown size={22} />

          </div>

          <div>

            <p>{t("stock.outOfStock")}</p>

            <h2>{outOfStock}</h2>

          </div>

        </div>

        <div className="stock-stat-card">

          <div className="stock-icon">

            <IndianRupee size={22} />

          </div>

          <div>

            <p>{t("stock.inventoryValue")}</p>

            <h2>{currency.format(inventoryValue)}</h2>

          </div>

        </div>

      </div>

      {expiryAlerts.length > 0 && (

        <section className="stock-section">

          <div className="stock-section-heading">

            <div>

              <h2>{t("stock.expiryAlerts")}</h2>
              <ReadAloudButton text={t("speech.expiryAlert", { count: expiryAlerts.length })} />

              <p>{t("stock.expiryDescription")}</p>

            </div>

            <AlertTriangle size={22} color="#dc2626" />

          </div>

          {expiryAlerts.map((product) => (

            <div

              key={product.id}

              style={{

                padding: "12px",

                marginBottom: "8px",

                borderRadius: "8px",

                background: "#fff1f2",

                color: "#991b1b",

              }}

            >

              <strong>{product.name}</strong>

              {" — "}

              {product.daysLeft < 0

                ? t("stock.expiredDaysAgo", { count: Math.abs(product.daysLeft) })

                : product.daysLeft === 0

                  ? t("stock.expiresToday")

                  : t("stock.expiresInDays", { count: product.daysLeft })}

            </div>

          ))}

        </section>

      )}

      <InventoryForecast products={products} />

      <section className="stock-section">

        <div className="stock-section-heading">

          <div>

            <h2>{t("stock.inventory")}</h2>

            <p>{t("stock.inventoryDescription")}</p>

          </div>

          <div className="stock-search">

            <Search size={18} />

            <input

              type="text"

              placeholder={t("stock.searchProducts")}
              aria-label={t("stock.searchProducts")}

              value={search}

              onChange={(event) => setSearch(event.target.value)}

            />

          </div>

        </div>

        {loading ? (

          <div className="stock-empty">{t("stock.loading")}</div>

        ) : filteredProducts.length === 0 ? (

          <div className="stock-empty">

            {products.length === 0

              ? t("stock.noProducts")

              : t("stock.noMatches")}

          </div>

        ) : (

          <div className="stock-table-wrap">

            <table className="stock-table">

              <thead>

                <tr>

                  <th>{t("stock.product")}</th>

                  <th>{t("stock.category")}</th>

                  <th>{t("stock.quantity")}</th>

                  <th>{t("stock.reorderLevel")}</th>

                  <th>{t("stock.sellingPrice")}</th>
                <th>{t("stock.averageCost")}</th>

                  <th>{t("stock.totalValue")}</th>

                  <th>{t("stock.status")}</th>

                  <th>{t("stock.action")}</th>

                </tr>

              </thead>

              <tbody>

                {filteredProducts.map((product) => {

const status = getStockStatus(product);

return (

                    <tr key={product.id}>

                      <td>

                        <strong>{product.name}</strong>

                      </td>

                      <td>{product.category || "—"}</td>

                      <td>{product.quantity}</td>

                      <td>{product.reorder_level}</td>

                      <td>{currency.format(product.unit_price)}</td>

                      <td>
                      {product.average_cost == null
                        ? t("stock.notSet")
                        : currency.format(product.average_cost)}
                    </td>
                    <td>

                        {currency.format(

                          product.quantity * product.unit_price

                        )}

                      </td>

                      <td>

                        <span className={`stock-status ${status}`}>

                          {status === "empty"

                            ? t("stock.outOfStock")

                            : status === "low"

                              ? t("stock.lowStock")

                              : t("stock.available")}

                        </span>

                      </td>

                      <td>

                        <div className="stock-actions">

                          <button

                            className="stock-action-btn"

                            onClick={() => openEditModal(product)}

                            aria-label={t("stock.editProduct", { name: product.name })}

                            title={t("stock.editProductTitle")}

                            disabled={processingId === product.id}

                          >

                            <Pencil size={16} />

                          </button>

                          <button

                            className="stock-action-btn"

                            style={{ color: "#dc2626" }}

                            onClick={() => handleArchive(product)}

                            aria-label={t("stock.archiveProduct", { name: product.name })}

                            title={t("stock.archiveProductTitle")}

                            disabled={processingId === product.id}

                          >

                            {processingId === product.id ? (

                              "..."

                            ) : (

                              <Archive size={16} />

                            )}

                          </button>

                        </div>

                      </td>

                    </tr>

                  );

                })}

              </tbody>

            </table>

          </div>

        )}

      </section>

      <section className="stock-section">

        <div className="stock-section-heading">

          <div>

            <h2>{t("stock.archivedProducts")}</h2>

            <p>

              {t("stock.archivedDescription")}

            </p>

          </div>

          <button

            className="stock-primary-btn"

            onClick={() => setShowArchived((previous) => !previous)}

          >

            {showArchived ? t("stock.hideArchived") : t("stock.showArchived")}

            {" "}({archivedProducts.length})

          </button>

        </div>

        {showArchived && (

          loading ? (

            <div className="stock-empty">{t("stock.loadingArchived")}</div>

          ) : archivedProducts.length === 0 ? (

            <div className="stock-empty">

              {t("stock.noArchivedProducts")}

            </div>

          ) : (

            <div className="stock-table-wrap">

              <table className="stock-table">

                <thead>

                  <tr>

                    <th>{t("stock.product")}</th>

                    <th>{t("stock.category")}</th>

                    <th>{t("stock.quantity")}</th>

                    <th>{t("stock.reorderLevel")}</th>

                    <th>{t("stock.unitPrice")}</th>

                    <th>{t("stock.action")}</th>

                  </tr>

                </thead>

                <tbody>

                  {archivedProducts.map((product) => (

                    <tr key={product.id}>

                      <td>

                        <strong>{product.name}</strong>

                      </td>

                      <td>{product.category || "—"}</td>

                      <td>{product.quantity}</td>

                      <td>{product.reorder_level}</td>

                      <td>{currency.format(product.unit_price)}</td>

                      <td>

                        <div className="stock-actions">

                          <button

                            className="stock-action-btn"

                            onClick={() => handleRestore(product)}

                            aria-label={t("stock.restoreProduct", { name: product.name })}

                            title={t("stock.restoreProductTitle")}

                            disabled={processingId === product.id}

                          >

                            {processingId === product.id ? (

                              "..."

                            ) : (

                              <RotateCcw size={16} />

                            )}

                          </button>

                        </div>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )

        )}

      </section>

      {showModal && (

        <div className="stock-modal-backdrop">

          <div

            className="stock-modal"

            role="dialog"

            aria-modal="true"

            aria-labelledby="stock-modal-title"

          >

            <div className="stock-modal-heading">

              <h2 id="stock-modal-title">

                {editingProduct ? t("stock.editProductTitle") : t("stock.addNewProduct")}

              </h2>

              <button

                onClick={closeModal}

                aria-label={t("common.closeMenu")}

                disabled={saving}

              >

                <X size={20} />

              </button>

            </div>

            <form onSubmit={handleSubmit}>

              <label>

                {t("stock.productName")}

                <input

                  type="text"

                  value={form.name}

                  onChange={(event) =>

                    updateForm("name", event.target.value)

                  }

                  placeholder={t("stock.enterProductName")}

                  required

                />

              </label>

              <label>

                {t("stock.category")}

                <input

                  type="text"

                  value={form.category}

                  onChange={(event) =>

                    updateForm("category", event.target.value)

                  }

                  placeholder={t("stock.categoryPlaceholder")}

                />

              </label>

              <label>

                {t("stock.availableQuantity")}

                <input

                  type="number"

                  min="0"

                  step="1"

                  value={form.quantity}

                  onChange={(event) =>

                    updateForm("quantity", event.target.value)

                  }

                  required

                />

              </label>

              <label>

                {t("stock.reorderLevel")}

                <input

                  type="number"

                  min="0"

                  step="1"

                  value={form.reorderLevel}

                  onChange={(event) =>

                    updateForm("reorderLevel", event.target.value)

                  }

                  required

                />

              </label>

              <label>

                {t("stock.sellingPriceRupees")}

                <input

                  type="number"

                  min="0.01"

                  step="0.01"

                  value={form.unitPrice}

                  onChange={(event) =>

                    updateForm("unitPrice", event.target.value)

                  }

                  required

                />

              </label>

              <label>
                {editingProduct && editingProduct.average_cost == null && editingProduct.quantity > 0
                  ? t("stock.baselinePurchaseCost")
                  : t("stock.purchaseCostPerUnit")}
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.unitCost}
                  onChange={(event) => updateForm("unitCost", event.target.value)}
                  placeholder={t("stock.purchaseCostPlaceholder")}
                  required={
                    (!editingProduct && Number(form.quantity) > 0) ||
                    Boolean(editingProduct && editingProduct.quantity > 0 && editingProduct.average_cost == null) ||
                    Boolean(editingProduct && Number(form.quantity) > editingProduct.quantity)
                  }
                />
                <small>
                  {t("stock.purchaseCostHelp")}
                </small>
              </label>

              <label>
                {t("stock.expiryDateOptional")}

                <input

                  type="date"

                  value={form.expiryDate}

                  onChange={(event) =>

                    updateForm("expiryDate", event.target.value)

                  }

                />

              </label>

              <div className="stock-actions">

                <button

                  type="button"

                  className="stock-cancel-btn"

                  onClick={closeModal}

                  disabled={saving}

                >

                  {t("common.cancel")}

                </button>

                <button

                  type="submit"

                  className="stock-submit"

                  disabled={saving}

                >

                  {saving

                    ? t("stock.saving")

                    : editingProduct

                      ? t("stock.saveChanges")

                      : t("stock.addProduct")}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>

  );

}

