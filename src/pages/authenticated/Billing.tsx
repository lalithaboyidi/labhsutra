
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Mic,
  MicOff,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Receipt,
  RefreshCw,
} from "lucide-react";
import { supabase } from "../../lib/supabase";
import ReadAloudButton from "../../components/ReadAloudButton";
import "./Billing.css";

type Product = {
  id: string;
  name: string;
  quantity: number;
  unit_price: number;
};

type Customer = {
  id: string;
  name: string;
  phone: string;
};

type CartItem = {
  product: Product;
  quantity: number;
};

type SpeechRecognitionResultEvent = {
  results: ArrayLike<
    ArrayLike<{
      transcript: string;
    }>
  >;
};

type SpeechRecognitionInstance = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

type SpeechWindow = Window & {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
};

const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
  a: 1,
  an: 1,
};

const UNIT_WORDS = new Set([
  "of",
  "piece",
  "pieces",
  "unit",
  "units",
  "packet",
  "packets",
  "pack",
  "packs",
  "kg",
  "kgs",
  "kilo",
  "kilos",
  "kilogram",
  "kilograms",
  "gram",
  "grams",
  "g",
  "litre",
  "litres",
  "liter",
  "liters",
  "l",
  "bottle",
  "bottles",
  "bag",
  "bags",
  "box",
  "boxes",
  "dozen",
]);

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[.,!?;:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanProductPhrase(value: string): string {
  return normalizeText(value)
    .split(" ")
    .filter((word) => !UNIT_WORDS.has(word))
    .join(" ")
    .trim();
}

export default function Billing() {
  const { t } = useTranslation();
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);

  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  const [voiceText, setVoiceText] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [lastBillId, setLastBillId] = useState("");

  const total = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + item.product.unit_price * item.quantity,
        0
      ),
    [cart]
  );

  const paid = Number(paidAmount) || 0;
  const balance = Math.max(0, total - paid);

  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(search.toLowerCase())
  );

  async function loadData() {
    setLoading(true);
    setError("");

    try {
      const [productResult, customerResult] = await Promise.all([
        supabase
          .from("products")
          .select("id, name, quantity, unit_price")
          .eq("is_active", true)
          .order("name"),

        supabase
          .from("customers")
          .select("id, name, phone")
          .order("name"),
      ]);

      if (productResult.error) throw productResult.error;
      if (customerResult.error) throw customerResult.error;

      setProducts(
        (productResult.data ?? []).map((item) => ({
          ...item,
          quantity: Number(item.quantity),
          unit_price: Number(item.unit_price),
        }))
      );

      setCustomers(customerResult.data ?? []);
    } catch (err) {
      setError(
        t("billing.loadFailure")
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  function addToCart(product: Product) {
    setError("");
    setMessage("");

    if (product.quantity <= 0) {
      setError(t("billing.productOutOfStock", { product: product.name }));
      return;
    }

    setCart((current) => {
      const existing = current.find(
        (item) => item.product.id === product.id
      );

      if (existing) {
        if (existing.quantity >= product.quantity) {
          setError(
            t("billing.onlyUnitsProduct", { quantity: product.quantity, product: product.name })
          );
          return current;
        }

        return current.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { product, quantity: 1 }];
    });
  }

  function changeQuantity(productId: string, change: number) {
    setCart((current) =>
      current
        .map((item) => {
          if (item.product.id !== productId) return item;

          const nextQuantity = item.quantity + change;

          if (nextQuantity > item.product.quantity) {
            setError(
              t("billing.onlyUnits", { quantity: item.product.quantity })
            );
            return item;
          }

          return {
            ...item,
            quantity: nextQuantity,
          };
        })
        .filter((item) => item.quantity > 0)
    );
  }

  function removeFromCart(productId: string) {
    setCart((current) =>
      current.filter((item) => item.product.id !== productId)
    );
  }

  function findProduct(productText: string): Product | undefined {
    const phrase = cleanProductPhrase(productText);

    if (!phrase) return undefined;

    const normalizedProducts = products.map((product) => ({
      product,
      name: normalizeText(product.name),
    }));

    const exactMatch = normalizedProducts.find(
      (item) => item.name === phrase
    );

    if (exactMatch) return exactMatch.product;

    const matches = normalizedProducts
      .filter(
        (item) =>
          phrase.endsWith(` ${item.name}`) ||
          phrase.startsWith(`${item.name} `)
      )
      .sort((a, b) => b.name.length - a.name.length);

    if (matches.length === 0) return undefined;

    if (
      matches.length > 1 &&
      matches[0].name.length === matches[1].name.length
    ) {
      return undefined;
    }

    return matches[0].product;
  }

  function parseVoiceOrder(text: string) {
    setError("");
    setMessage("");

    const normalized = normalizeText(text);

    if (!normalized) {
      setError(t("billing.enterOrder"));
      return;
    }

    const segments = normalized
      .split(/\s+(?:and|plus)\s+|\s*,\s*/)
      .map((part) =>
        part
          .replace(/^(please\s+)?(add|give|want|need)\s+/i, "")
          .replace(/^me\s+/i, "")
          .trim()
      )
      .filter(Boolean);

    const requested = new Map<string, number>();
    const unmatched: string[] = [];

    for (const segment of segments) {
      const quantityMatch = segment.match(
        /^(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|a|an|\d+)\s+(.+)$/i
      );

      if (!quantityMatch) {
        unmatched.push(segment);
        continue;
      }

      const quantityText = quantityMatch[1].toLowerCase();

      const quantity = NUMBER_WORDS[quantityText] ??
        Number(quantityText);

      if (!Number.isInteger(quantity) || quantity <= 0) {
        unmatched.push(segment);
        continue;
      }

      const productText = quantityMatch[2].trim();
      const product = findProduct(productText);

      if (!product) {
        unmatched.push(segment);
        continue;
      }

      requested.set(
        product.id,
        (requested.get(product.id) ?? 0) + quantity
      );
    }

    if (requested.size === 0) {
      setError(
        t("billing.noProductsMatched")
      );
      return;
    }

    const currentCart = new Map(
      cart.map((item) => [item.product.id, item.quantity])
    );

    const validItems: CartItem[] = [];

    for (const [productId, quantity] of requested) {
      const product = products.find((item) => item.id === productId);

      if (!product) continue;

      const existingQuantity = currentCart.get(productId) ?? 0;

      if (existingQuantity + quantity > product.quantity) {
        unmatched.push(
          t("billing.requestedUnavailable", { quantity, product: product.name, available: product.quantity - existingQuantity })
        );
        continue;
      }

      validItems.push({ product, quantity });
    }

    if (validItems.length > 0) {
      setCart((current) => {
        const updated = [...current];

        for (const newItem of validItems) {
          const existingIndex = updated.findIndex(
            (item) => item.product.id === newItem.product.id
          );

          if (existingIndex >= 0) {
            updated[existingIndex] = {
              ...updated[existingIndex],
              quantity:
                updated[existingIndex].quantity + newItem.quantity,
            };
          } else {
            updated.push(newItem);
          }
        }

        return updated;
      });

      setMessage(
        t("billing.productsAdded", { count: validItems.length })
      );
    }

    if (unmatched.length > 0) {
      setError(
        t("billing.unmatchedProducts", { products: unmatched.join(", ") })
      );
    }
  }

  function startVoiceInput() {
    const speechWindow = window as SpeechWindow;

    const Recognition =
      speechWindow.SpeechRecognition ||
      speechWindow.webkitSpeechRecognition;

    if (!Recognition) {
      setError(
        t("billing.voiceUnsupported")
      );
      return;
    }

    const recognition = new Recognition();

    recognition.lang = "en-IN";
    recognition.continuous = false;
    recognition.interimResults = false;

    setError("");
    setMessage("");
    setListening(true);

    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";

      setVoiceText(transcript);
      setListening(false);
    };

    recognition.onerror = () => {
      setListening(false);
      setError(
        t("billing.voiceFailed")
      );
    };

    recognition.onend = () => {
      setListening(false);
    };

    try {
      recognition.start();
    } catch {
      setListening(false);
      setError(t("billing.microphoneFailed"));
    }
  }

  async function createBill() {
    setError("");
    setMessage("");
    setLastBillId("");

    if (cart.length === 0) {
      setError(t("billing.emptyBill"));
      return;
    }

    if (!Number.isFinite(paid) || paid < 0) {
      setError(t("billing.invalidPayment"));
      return;
    }

    if (paid > total) {
      setError(t("billing.paymentExceedsTotal"));
      return;
    }

    if (balance > 0 && !selectedCustomer) {
      setError(t("billing.customerRequiredForCredit"));
      return;
    }

    setSaving(true);

    try {
      const { data, error: billError } = await supabase.rpc(
        "create_bill",
        {
          p_customer_id: selectedCustomer || null,
          p_paid_amount: paid,
          p_items: cart.map((item) => ({
            product_id: item.product.id,
            quantity: item.quantity,
          })),
          p_note: note.trim() || null,
        }
      );

      if (billError) throw billError;

      setLastBillId(String(data));
      setMessage(
        t("speech.billSuccess")
      );

      setCart([]);
      setSelectedCustomer("");
      setPaidAmount("");
      setNote("");
      setVoiceText("");

      await loadData();
    } catch (err) {
      setError(
        t("billing.createFailure")
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="billing-page">
        <p>{t("billing.loading")}</p>
      </div>
    );
  }

  return (
    <div className="billing-page">
      <div className="billing-heading">
        <div>
          <h2>{t("billing.title")}</h2>
          <p>{t("billing.subtitle")}</p>
        </div>

        <button
          className="billing-refresh"
          onClick={() => void loadData()}
        >
          <RefreshCw size={16} />
          {t("common.refresh")}
        </button>
      </div>

      {error && (
        <div className="billing-alert error">{error}</div>
      )}

      {message && (
        <div className="billing-alert success">
          <span>{message}</span>
          <ReadAloudButton text={t("speech.billSuccess")} />
        </div>
      )}

      {lastBillId && (
        <div className="billing-success">
          <Receipt size={20} />
          <div>
            <strong>{t("billing.billSaved")}</strong>
            <p>{t("billing.billReference", { reference: lastBillId })}</p>
          </div>
          <ReadAloudButton text={t("speech.billSaved", { reference: lastBillId })} />
        </div>
      )}

      <section className="voice-billing">
        <div>
          <h3>
            <Mic size={19} /> {t("billing.voiceText")}
          </h3>
          <p>{t("billing.voiceExamples")}</p>
          <p>{t("billing.voiceEnglishOnly")}</p>
        </div>

        <div className="voice-input-row">
          <input
            value={voiceText}
            onChange={(event) => setVoiceText(event.target.value)}
            placeholder={t("billing.orderPlaceholder")}
          />

          <button
            className="voice-button"
            onClick={startVoiceInput}
            disabled={listening}
          >
            {listening ? <MicOff size={17} /> : <Mic size={17} />}
            {listening ? t("billing.listening") : t("billing.speak")}
          </button>

          <button
            className="voice-add-button"
            onClick={() => parseVoiceOrder(voiceText)}
          >
            {t("billing.addItems")}
          </button>
        </div>
      </section>

      <div className="billing-layout">
        <section className="product-section">
          <div className="billing-section-heading">
            <h3>{t("billing.chooseProducts")}</h3>
            <span>{t("billing.productCount", { count: products.length })}</span>
          </div>

          <input
            className="product-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t("billing.searchProducts")}
            aria-label={t("billing.searchProducts")}
          />

          <div className="billing-product-grid">
            {filteredProducts.map((product) => (
              <button
                className="billing-product-card"
                key={product.id}
                onClick={() => addToCart(product)}
                disabled={product.quantity <= 0}
              >
                <strong>{product.name}</strong>
                <span>₹{product.unit_price.toFixed(2)}</span>
                <small>
                  {product.quantity > 0
                    ? t("billing.inStock", { count: product.quantity })
                    : t("billing.outOfStock")}
                </small>
                <span className="add-product">
                  <Plus size={15} /> {t("common.add")}
                </span>
              </button>
            ))}

            {filteredProducts.length === 0 && (
              <p>{t("billing.noMatchingProducts")}</p>
            )}
          </div>
        </section>

        <section className="cart-section">
          <div className="billing-section-heading">
            <h3>
              <ShoppingCart size={19} /> {t("billing.currentBill")}
            </h3>
            <span>{t("billing.cartItems", { count: cart.length })}</span>
          </div>

          {cart.length === 0 ? (
            <div className="empty-cart">
              <ShoppingCart size={32} />
              <p>{t("billing.billEmpty")}</p>
              <small>{t("billing.addProductsToStart")}</small>
            </div>
          ) : (
            <div className="cart-items">
              {cart.map((item) => (
                <div className="cart-item" key={item.product.id}>
                  <div className="cart-item-info">
                    <strong>{item.product.name}</strong>
                    <small>
                      {t("billing.priceEach", { price: `₹${item.product.unit_price.toFixed(2)}` })}
                    </small>
                  </div>

                  <div className="cart-quantity">
                    <button
                      onClick={() =>
                        changeQuantity(item.product.id, -1)
                      }
                      aria-label={t("billing.decreaseProduct", { product: item.product.name })}
                    >
                      <Minus size={14} />
                    </button>

                    <span>{item.quantity}</span>

                    <button
                      onClick={() =>
                        changeQuantity(item.product.id, 1)
                      }
                      disabled={
                        item.quantity >= item.product.quantity
                      }
                      aria-label={t("billing.increaseProduct", { product: item.product.name })}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <strong>
                    ₹
                    {(
                      item.product.unit_price * item.quantity
                    ).toFixed(2)}
                  </strong>

                  <button
                    className="remove-cart-item"
                    onClick={() =>
                      removeFromCart(item.product.id)
                    }
                    aria-label={t("billing.removeProduct", { product: item.product.name })}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="bill-form">
            <label htmlFor="billing-customer">{t("billing.customer")}</label>

            <select
              id="billing-customer"
              value={selectedCustomer}
              onChange={(event) =>
                setSelectedCustomer(event.target.value)
              }
            >
              <option value="">
                {t("billing.walkInCustomer")}
              </option>

              {customers.map((customer) => (
                <option value={customer.id} key={customer.id}>
                  {customer.name}
                  {customer.phone ? ` (${customer.phone})` : ""}
                </option>
              ))}
            </select>

            <label htmlFor="billing-paid">{t("billing.amountPaid")}</label>

            <input
              id="billing-paid"
              type="number"
              min="0"
              max={total}
              step="0.01"
              value={paidAmount}
              onChange={(event) =>
                setPaidAmount(event.target.value)
              }
              placeholder={t("billing.fullPaymentPlaceholder", { amount: `₹${total.toFixed(2)}` })}
            />

            <label htmlFor="billing-note">{t("billing.noteOptional")}</label>

            <input
              id="billing-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t("billing.billNotePlaceholder")}
            />

            <div className="bill-summary">
              <div>
                <span>{t("billing.subtotal")}</span>
                <strong>₹{total.toFixed(2)}</strong>
              </div>

              <div>
                <span>{t("billing.paid")}</span>
                <strong>₹{paid.toFixed(2)}</strong>
              </div>

              <div className="bill-due">
                <span>{t("billing.balanceDue")}</span>
                <strong>₹{balance.toFixed(2)}</strong>
              </div>
            </div>

            <button
              className="create-bill-button"
              onClick={createBill}
              disabled={saving || cart.length === 0}
            >
              <Receipt size={18} />
              {saving ? t("billing.creatingBill") : t("billing.createBill")}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
