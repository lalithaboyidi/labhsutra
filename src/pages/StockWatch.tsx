
import { useMemo, useState } from "react";
import { Search, Plus, Package, AlertTriangle, X, Boxes } from "lucide-react";
import { useTranslation } from "react-i18next";
import ReadAloudButton from "../components/ReadAloudButton";
import "./StockWatch.css";

type Product = {
  id: number;
  name: string;
  category: string;
  quantity: number;
  reorderLevel: number;
  price: number;
};

function StockWatch() {
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>([
    { id: 1, name: "Rice 25kg", category: "Grains", quantity: 8, reorderLevel: 10, price: 1250 },
    { id: 2, name: "Sugar 1kg", category: "Essentials", quantity: 35, reorderLevel: 15, price: 48 },
    { id: 3, name: "Sunflower Oil 1L", category: "Oil", quantity: 4, reorderLevel: 10, price: 145 },
    { id: 4, name: "Toor Dal 1kg", category: "Pulses", quantity: 0, reorderLevel: 8, price: 160 },
    { id: 5, name: "Wheat Flour 5kg", category: "Grains", quantity: 18, reorderLevel: 8, price: 240 },
  ]);

  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState("");
  const [quantity, setQuantity] = useState("");
  const [reorderLevel, setReorderLevel] = useState("");
  const [price, setPrice] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [newQuantity, setNewQuantity] = useState("");

  const formatCurrency = (value: number) =>
    `₹${value.toLocaleString("en-IN")}`;

  const lowStock = products.filter(
    (product) => product.quantity > 0 && product.quantity <= product.reorderLevel
  );

  const outOfStock = products.filter((product) => product.quantity === 0);

  const inventoryValue = useMemo(
    () => products.reduce((total, product) => total + product.quantity * product.price, 0),
    [products]
  );

  const filteredProducts = products.filter((product) =>
    `${product.name} ${product.category}`.toLowerCase().includes(search.toLowerCase())
  );

  function addProduct() {
    const qty = Number(quantity);
    const reorder = Number(reorderLevel);
    const cost = Number(price);

    if (!productName.trim() || !category.trim() ||
        quantity === "" || reorderLevel === "" || price === "" ||
        !Number.isInteger(qty) || qty < 0 ||
        !Number.isInteger(reorder) || reorder < 0 ||
        !Number.isFinite(cost) || cost <= 0) {
      alert(t("demoStock.invalidProduct"));
      return;
    }

    setProducts((previous) => [
      ...previous,
      {
        id: Date.now(),
        name: productName.trim(),
        category: category.trim(),
        quantity: qty,
        reorderLevel: reorder,
        price: cost,
      },
    ]);

    setProductName("");
    setCategory("");
    setQuantity("");
    setReorderLevel("");
    setPrice("");
    setShowForm(false);
  }

  function updateQuantity(id: number) {
    const qty = Number(newQuantity);

    if (newQuantity === "" || !Number.isInteger(qty) || qty < 0) {
      alert(t("demoStock.invalidQuantity"));
      return;
    }

    setProducts((previous) =>
      previous.map((product) =>
        product.id === id ? { ...product, quantity: qty } : product
      )
    );

    setEditingId(null);
    setNewQuantity("");
  }

  function getStatus(product: Product) {
    if (product.quantity === 0) return t("demoStock.outOfStock");
    if (product.quantity <= product.reorderLevel) return t("demoStock.lowStock");
    return t("demoStock.inStock");
  }

  return (
    <div className="stock-page">
      <div className="stock-heading">
        <div>
          <h2>{t("nav.stock")}</h2>
          <p>{t("demoStock.subtitle")}</p>
        </div>
        <button className="stock-primary-btn" onClick={() => setShowForm(true)}>
          <Plus size={17} /> {t("demoStock.addProduct")}
        </button>
      </div>

      <div className="stock-stats">
        <div className="stock-stat-card">
          <div className="stock-icon"><Package size={20} /></div>
          <span>{t("demoStock.totalProducts")}</span>
          <h3>{products.length}</h3>
          <small>{t("demoStock.productsInInventory")}</small>
        </div>

        <div className="stock-stat-card">
          <div className="stock-icon warning"><AlertTriangle size={20} /></div>
          <span>{t("demoStock.lowStock")}</span>
          <h3>{lowStock.length}</h3>
          <small>{t("demoStock.needRestocking")}</small>
        </div>

        <div className="stock-stat-card">
          <div className="stock-icon danger"><Boxes size={20} /></div>
          <span>{t("demoStock.outOfStock")}</span>
          <h3>{outOfStock.length}</h3>
          <small>{t("demoStock.productsUnavailable")}</small>
        </div>

        <div className="stock-stat-card">
          <div className="stock-icon"><Package size={20} /></div>
          <span>{t("demoStock.inventoryValue")}</span>
          <h3>{formatCurrency(inventoryValue)}</h3>
          <small>{t("demoStock.valueDescription")}</small>
        </div>
      </div>

      {(lowStock.length > 0 || outOfStock.length > 0) && (
        <div className="stock-alert">
          <AlertTriangle size={20} />
          <div>
            <strong>{t("demoStock.restockAttention")}</strong>
            <p>
              {t("demoStock.restockAlert", { low: lowStock.length, out: outOfStock.length })}
            </p>
            <ReadAloudButton text={t("speech.stockAlert", { count: lowStock.length + outOfStock.length })} />
          </div>
        </div>
      )}

      <div className="stock-section">
        <div className="stock-section-heading">
          <div>
            <h3>{t("demoStock.inventory")}</h3>
            <p>{t("demoStock.inventoryDescription")}</p>
          </div>
          <div className="stock-search">
            <Search size={17} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("demoStock.searchProducts")}
              aria-label={t("demoStock.searchProducts")}
            />
          </div>
        </div>

        <div className="stock-table-wrap">
          <table className="stock-table">
            <thead>
              <tr>
                <th>{t("demoStock.product")}</th>
                <th>{t("demoStock.category")}</th>
                <th>{t("demoStock.quantity")}</th>
                <th>{t("demoStock.reorderLevel")}</th>
                <th>{t("demoStock.unitPrice")}</th>
                <th>{t("demoStock.status")}</th>
                <th>{t("demoStock.action")}</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((product) => {
                const status = getStatus(product);

                return (
                  <tr key={product.id}>
                    <td><strong>{product.name}</strong></td>
                    <td>{product.category}</td>
                    <td>
                      {editingId === product.id ? (
                        <input
                          className="stock-quantity-input"
                          type="number"
                          min="0"
                          step="1"
                          value={newQuantity}
                          onChange={(event) => setNewQuantity(event.target.value)}
                        />
                      ) : (
                        <strong>{product.quantity}</strong>
                      )}
                    </td>
                    <td>{product.reorderLevel}</td>
                    <td>{formatCurrency(product.price)}</td>
                    <td>
                      <span className={`stock-status ${
                        status === t("demoStock.inStock") ? "available" :
                        status === t("demoStock.lowStock") ? "low" : "empty"
                      }`}>
                        {status}
                      </span>
                    </td>
                    <td>
                      {editingId === product.id ? (
                        <div className="stock-actions">
                          <button className="stock-save-btn" onClick={() => updateQuantity(product.id)}>
                            {t("common.save")}
                          </button>
                          <button className="stock-cancel-btn" onClick={() => setEditingId(null)}>
                            {t("common.cancel")}
                          </button>
                        </div>
                      ) : (
                        <button
                          className="stock-action-btn"
                          onClick={() => {
                            setEditingId(product.id);
                            setNewQuantity(String(product.quantity));
                          }}
                        >
                          {t("demoStock.update")}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {filteredProducts.length === 0 && (
                <tr><td colSpan={7} className="stock-empty">{t("demoStock.noProducts")}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showForm && (
        <div className="stock-modal-backdrop">
          <div className="stock-modal">
            <div className="stock-modal-heading">
              <h3>{t("demoStock.addProduct")}</h3>
              <button aria-label={t("common.closeMenu")} onClick={() => setShowForm(false)}><X size={19} /></button>
            </div>

            <label htmlFor="demo-product-name">{t("demoStock.productName")}</label>
            <input id="demo-product-name" value={productName} onChange={(event) => setProductName(event.target.value)} placeholder={t("demoStock.productExample")} />

            <label htmlFor="demo-product-category">{t("demoStock.category")}</label>
            <input id="demo-product-category" value={category} onChange={(event) => setCategory(event.target.value)} placeholder={t("demoStock.categoryExample")} />

            <label htmlFor="demo-product-quantity">{t("demoStock.currentQuantity")}</label>
            <input id="demo-product-quantity" type="number" min="0" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} placeholder={t("demoStock.enterQuantity")} />

            <label htmlFor="demo-product-reorder">{t("demoStock.reorderLevel")}</label>
            <input id="demo-product-reorder" type="number" min="0" step="1" value={reorderLevel} onChange={(event) => setReorderLevel(event.target.value)} placeholder={t("demoStock.minimumStock")} />

            <label htmlFor="demo-product-price">{t("demoStock.unitPriceRupees")}</label>
            <input id="demo-product-price" type="number" min="0.01" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} placeholder={t("demoStock.enterUnitPrice")} />

            <button className="stock-primary-btn stock-submit" onClick={addProduct}>{t("demoStock.saveProduct")}</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default StockWatch;
