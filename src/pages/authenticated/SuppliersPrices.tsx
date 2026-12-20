import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Search,
  Package,
  MapPin,
  Clock,
  Phone,
  Tag,
  AlertCircle,
} from "lucide-react";

import {
  getSupplierOffers,
  type SupplierOffer,
} from "../../services/supplierService";

import "./SuppliersPrices.css";

function SuppliersPrices() {
  const { t } = useTranslation();
  const [offers, setOffers] = useState<SupplierOffer[]>([]);
  const [search, setSearch] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("All Products");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadOffers() {
      try {
        setLoading(true);
        setError("");

        const data = await getSupplierOffers();

        if (active) {
          setOffers(data);
        }
      } catch (err) {
        if (active) {
          setError(
              t("supplierScreen.loadFailure")
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadOffers();

    return () => {
      active = false;
    };
  }, [t]);

  const products = useMemo(
    () => [
      "All Products",
      ...new Set(offers.map((offer) => offer.product)),
    ],
    [offers]
  );

  const filteredOffers = useMemo(() => {
    return offers.filter((offer) => {
      const matchesSearch = [
        offer.supplier,
        offer.product,
        offer.location,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesProduct =
        selectedProduct === "All Products" ||
        offer.product === selectedProduct;

      return matchesSearch && matchesProduct;
    });
  }, [offers, search, selectedProduct]);

  const formatCurrency = (value: number) =>
    `₹${value.toLocaleString("en-IN")}`;

  return (
    <div className="auth-suppliers-page">
      <div className="auth-suppliers-heading">
        <div>
          <h2>{t("nav.suppliers")}</h2>
          <p>{t("supplierScreen.subtitle")}</p>
        </div>

        <span className="auth-suppliers-badge">
          {t("supplierScreen.sampleBadge")}
        </span>
      </div>

      <div className="auth-suppliers-notice">
        <Tag size={19} />
        <div>
          <strong>{t("supplierScreen.simulatedTitle")}</strong>
          <p>
            {t("supplierScreen.notice")}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="auth-suppliers-state">
          {t("supplierScreen.loading")}
        </div>
      ) : error ? (
        <div className="auth-suppliers-state auth-suppliers-error">
          <AlertCircle size={20} />
          <div>
            <strong>{t("supplierScreen.loadFailureTitle")}</strong>
            <p>{t("supplierScreen.loadFailure")}</p>
          </div>
        </div>
      ) : (
        <>
          <div className="auth-suppliers-summary">
            <div className="auth-supplier-card">
              <Package size={20} />
              <span>{t("supplierScreen.availableOffers")}</span>
              <h3>{offers.length}</h3>
            </div>

            <div className="auth-supplier-card">
              <MapPin size={20} />
              <span>{t("supplierScreen.sampleSuppliers")}</span>
              <h3>
                {new Set(offers.map((offer) => offer.supplier)).size}
              </h3>
            </div>

            <div className="auth-supplier-card">
              <Tag size={20} />
              <span>{t("supplierScreen.productsCovered")}</span>
              <h3>{products.length - 1}</h3>
            </div>
          </div>

          <section className="auth-suppliers-section">
            <div className="auth-suppliers-section-heading">
              <div>
                <h3>{t("supplierScreen.compareOffers")}</h3>
                <p>
                  {t("supplierScreen.compareDescription")}
                </p>
              </div>
            </div>

            <div className="auth-suppliers-filters">
              <div className="auth-suppliers-search">
                <Search size={17} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t("supplierScreen.search")}
                  aria-label={t("supplierScreen.search")}
                />
              </div>

              <select
                aria-label={t("supplierScreen.filter")}
                value={selectedProduct}
                onChange={(event) => setSelectedProduct(event.target.value)}
              >
                {products.map((product) => (
                  <option key={product} value={product}>
                    {product === "All Products" ? t("supplierScreen.allProducts") : product}
                  </option>
                ))}
              </select>
            </div>

            <div className="auth-suppliers-table-wrap">
              <table className="auth-suppliers-table">
                <thead>
                  <tr>
                    <th>{t("supplierScreen.supplier")}</th>
                    <th>{t("supplierScreen.product")}</th>
                    <th>{t("supplierScreen.priceUnit")}</th>
                    <th>{t("supplierScreen.minimumOrder")}</th>
                    <th>{t("supplierScreen.delivery")}</th>
                    <th>{t("supplierScreen.contact")}</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredOffers.map((offer) => (
                    <tr key={offer.id}>
                      <td>
                        <strong>{offer.supplier}</strong>
                        <small>
                          <MapPin size={12} />
                          {offer.location}
                        </small>
                      </td>

                      <td>{offer.product}</td>

                      <td>
                        <strong>{formatCurrency(offer.price)}</strong>
                        {" / "}
                        {offer.unit}
                      </td>

                      <td>
                        {offer.moq} {offer.unit}
                        {offer.moq > 1 ? "s" : ""}
                      </td>

                      <td>
                        <span className="auth-supplier-delivery">
                          <Clock size={13} />
                          {offer.delivery}
                        </span>
                      </td>

                      <td>
                        {offer.phone ? (
                          <a
                            className="auth-supplier-contact"
                            href={`tel:${offer.phone}`}
                          >
                            <Phone size={13} />
                            {t("supplierScreen.contact")}
                          </a>
                        ) : (
                          <span>{t("supplierScreen.notAvailable")}</span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {filteredOffers.length === 0 && (
                    <tr>
                      <td colSpan={6} className="auth-suppliers-empty">
                        {offers.length === 0
                          ? t("supplierScreen.noOffers")
                          : t("supplierScreen.noMatches")}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default SuppliersPrices;
