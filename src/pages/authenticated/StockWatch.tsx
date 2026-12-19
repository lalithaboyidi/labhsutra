
import { useEffect, useMemo, useState, type FormEvent } from "react";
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
  updateInventoryProduct,
  type InventoryProduct,
} from "../../services/inventoryService";
import InventoryForecast from "../../components/InventoryForecast";
import "./StockWatch.css";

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
};

const emptyForm: ProductForm = {
  name: "",
  category: "",
  quantity: "",
  reorderLevel: "",
  unitPrice: "",
  expiryDate: "",
};

function getStockStatus(product: InventoryProduct) {
  if (product.quantity === 0) return "empty";
  if (product.quantity <= product.reorder_level) return "low";
  return "available";
}

export default function StockWatch() {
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
        err instanceof Error ? err.message : "Unable to load inventory."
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
    });

    setShowModal(true);
  }

  function validateForm() {
    const quantity = Number(form.quantity);
    const reorderLevel = Number(form.reorderLevel);
    const unitPrice = Number(form.unitPrice);

    if (!form.name.trim()) {
      setError("Product name is required.");
      return null;
    }

    if (!Number.isInteger(quantity) || quantity < 0) {
      setError("Quantity must be a non-negative whole number.");
      return null;
    }

    if (!Number.isInteger(reorderLevel) || reorderLevel < 0) {
      setError("Reorder level must be a non-negative whole number.");
      return null;
    }

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      setError("Unit price must be greater than zero.");
      return null;
    }

    return { quantity, reorderLevel, unitPrice, expiryDate: form.expiryDate };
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

        const difference =
          values.quantity - editingProduct.quantity;

        if (difference !== 0) {
          try {
            await recordInventoryMovement({
              productId: editingProduct.id,
              movementType:
                difference > 0 ? "stock_in" : "stock_out",
              quantityDelta: Math.abs(difference),
              note: "Quantity updated from Stock Watch",
            });
          } catch (movementError) {
            await loadProducts();

            throw new Error(
              "Product details were saved, but quantity could not be updated. Please refresh and check stock before trying again. " +
                (movementError instanceof Error
                  ? movementError.message
                  : "")
            );
          }
        }
      }

      await loadProducts();

      setShowModal(false);
      setEditingProduct(null);
      setForm(emptyForm);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save product."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive(product: InventoryProduct) {
    const confirmed = window.confirm(
      `Archive "${product.name}"? It will disappear from active inventory. Historical bills will be preserved.`
    );

    if (!confirmed) return;

    try {
      setProcessingId(product.id);
      setError("");

      await archiveInventoryProduct(product.id);
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to archive product."
      );
    } finally {
      setProcessingId(null);
    }
  }

  async function handleRestore(product: InventoryProduct) {
    const confirmed = window.confirm(
      `Restore "${product.name}" to active inventory?`
    );

    if (!confirmed) return;

    try {
      setProcessingId(product.id);
      setError("");

      await restoreInventoryProduct(product.id);
      await loadProducts();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to restore product."
      );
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
          <h1>Stock Watch</h1>
          <p>
            Monitor your inventory and keep track of stock levels.
          </p>
        </div>

        <button
          className="stock-primary-btn"
          onClick={openAddModal}
        >
          <Plus size={18} />
          Add Product
        </button>
      </div>

      {error && (
        <div className="stock-alert">
          <AlertTriangle size={18} />
          <span>{error}</span>
          <button
            onClick={() => setError("")}
            aria-label="Dismiss error"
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
            <p>Total Products</p>
            <h2>{products.length}</h2>
          </div>
        </div>

        <div className="stock-stat-card">
          <div className="stock-icon warning">
            <AlertTriangle size={22} />
          </div>
          <div>
            <p>Low Stock</p>
            <h2>{lowStock}</h2>
          </div>
        </div>

        <div className="stock-stat-card">
          <div className="stock-icon danger">
            <TrendingDown size={22} />
          </div>
          <div>
            <p>Out of Stock</p>
            <h2>{outOfStock}</h2>
          </div>
        </div>

        <div className="stock-stat-card">
          <div className="stock-icon">
            <IndianRupee size={22} />
          </div>
          <div>
            <p>Inventory Value</p>
            <h2>{currency.format(inventoryValue)}</h2>
          </div>
        </div>
      </div>

      {expiryAlerts.length > 0 && (
        <section className="stock-section">
          <div className="stock-section-heading">
            <div>
              <h2>Expiry Alerts</h2>
              <p>Products expired or expiring within 7 days</p>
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
                ? `Expired ${Math.abs(product.daysLeft)} day(s) ago`
                : product.daysLeft === 0
                  ? "Expires today"
                  : `Expires in ${product.daysLeft} day(s)`}
            </div>
          ))}
        </section>
      )}
      <InventoryForecast products={products} />

      <section className="stock-section">
        <div className="stock-section-heading">
          <div>
            <h2>Inventory</h2>
            <p>Products stored in your shop</p>
          </div>

          <div className="stock-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search products..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="stock-empty">Loading inventory...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="stock-empty">
            {products.length === 0
              ? "No products found. Add your first product."
              : "No products match your search."}
          </div>
        ) : (
          <div className="stock-table-wrap">
            <table className="stock-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Quantity</th>
                  <th>Reorder Level</th>
                  <th>Unit Price</th>
                  <th>Total Value</th>
                  <th>Status</th>
                  <th>Action</th>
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
                      <td>{product.category || "â€”"}</td>
                      <td>{product.quantity}</td>
                      <td>{product.reorder_level}</td>
                      <td>{currency.format(product.unit_price)}</td>
                      <td>
                        {currency.format(
                          product.quantity * product.unit_price
                        )}
                      </td>
                      <td>
                        <span className={`stock-status ${status}`}>
                          {status === "empty"
                            ? "Out of Stock"
                            : status === "low"
                              ? "Low Stock"
                              : "Available"}
                        </span>
                      </td>
                      <td>
                        <div className="stock-actions">
                          <button
                            className="stock-action-btn"
                            onClick={() => openEditModal(product)}
                            aria-label={`Edit ${product.name}`}
                            title="Edit product"
                            disabled={processingId === product.id}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            className="stock-action-btn"
                            style={{ color: "#dc2626" }}
                            onClick={() => handleArchive(product)}
                            aria-label={`Archive ${product.name}`}
                            title="Archive product"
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
            <h2>Archived Products</h2>
            <p>
              Archived products are hidden from active inventory.
            </p>
          </div>

          <button
            className="stock-primary-btn"
            onClick={() => setShowArchived((previous) => !previous)}
          >
            {showArchived ? "Hide Archived" : "Show Archived"}
            {" "}({archivedProducts.length})
          </button>
        </div>

        {showArchived && (
          loading ? (
            <div className="stock-empty">Loading archived products...</div>
          ) : archivedProducts.length === 0 ? (
            <div className="stock-empty">
              No archived products found.
            </div>
          ) : (
            <div className="stock-table-wrap">
              <table className="stock-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Quantity</th>
                    <th>Reorder Level</th>
                    <th>Unit Price</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {archivedProducts.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <strong>{product.name}</strong>
                      </td>
                      <td>{product.category || "â€”"}</td>
                      <td>{product.quantity}</td>
                      <td>{product.reorder_level}</td>
                      <td>{currency.format(product.unit_price)}</td>
                      <td>
                        <div className="stock-actions">
                          <button
                            className="stock-action-btn"
                            onClick={() => handleRestore(product)}
                            aria-label={`Restore ${product.name}`}
                            title="Restore product"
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
                {editingProduct ? "Edit Product" : "Add New Product"}
              </h2>

              <button
                onClick={closeModal}
                aria-label="Close modal"
                disabled={saving}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>
                Product Name
                <input
                  type="text"
                  value={form.name}
                  onChange={(event) =>
                    updateForm("name", event.target.value)
                  }
                  placeholder="Enter product name"
                  required
                />
              </label>

              <label>
                Category
                <input
                  type="text"
                  value={form.category}
                  onChange={(event) =>
                    updateForm("category", event.target.value)
                  }
                  placeholder="e.g. Grains, Essentials"
                />
              </label>

              <label>
                Available Quantity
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
                Reorder Level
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
                Unit Selling Price (â‚¹)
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
                Expiry Date (optional)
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
                  Cancel
                </button>

                <button
                  type="submit"
                  className="stock-submit"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingProduct
                      ? "Save Changes"
                      : "Add Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

