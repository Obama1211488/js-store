import { formatMoney } from "./pricing.js";

const CATEGORY_LABELS = { books: "Книги", stationery: "Канцелярия" };

export const refs = {
  status: document.querySelector("#status"),
  search: document.querySelector("#search"),
  category: document.querySelector("#category"),
  sort: document.querySelector("#sort"),
  onlyAvailable: document.querySelector("#only-available"),
  products: document.querySelector("#products"),
  productsCount: document.querySelector("#products-count"),
  cart: document.querySelector("#cart"),
  cartCount: document.querySelector("#cart-count"),
  promo: document.querySelector("#promo"),
  vip: document.querySelector("#vip"),
  totals: document.querySelector("#totals"),
  checkout: document.querySelector("#checkout"),
  failPayment: document.querySelector("#fail-payment"),
  name: document.querySelector("#name"),
  email: document.querySelector("#email"),
  phone: document.querySelector("#phone"),
  receipt: document.querySelector("#receipt"),
  receiptBox: document.querySelector("#receipt-box"),
  cartBox: document.querySelector("#cart-box"),
};

let statusTimer;

export function setStatus(message, tone = "info") {
  clearTimeout(statusTimer);
  refs.status.textContent = message;
  refs.status.dataset.tone = tone;
  refs.status.hidden = message === "";
  if (message !== "") {
    statusTimer = setTimeout(() => {
      refs.status.hidden = true;
    }, 6000);
  }
}

export function renderProducts(products, cartItems, { onAdd }) {
  refs.productsCount.textContent = String(products.length);
  refs.products.replaceChildren();

  if (products.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "Ничего не нашлось. Измените запрос или фильтр.";
    refs.products.append(empty);
    return;
  }

  const inCart = new Map(cartItems.map((item) => [item.productId, item.quantity]));

  for (const product of products) {
    const card = document.createElement("article");
    card.className = "card";
    if (product.stock === 0) card.classList.add("card--out");

    const title = document.createElement("h3");
    title.className = "card__title";
    title.textContent = product.title;

    const meta = document.createElement("p");
    meta.className = "card__meta";
    meta.textContent = CATEGORY_LABELS[product.category] ?? product.category;

    const price = document.createElement("p");
    price.className = "card__price";
    price.textContent = formatMoney(product.price);

    const stock = document.createElement("p");
    stock.className = "card__stock";
    stock.textContent =
      product.stock === 0
        ? "Нет в наличии"
        : `В наличии: ${product.stock} шт.` + (inCart.has(product.id) ? ` · в корзине: ${inCart.get(product.id)}` : "");

    const button = document.createElement("button");
    button.type = "button";
    button.className = "button";
    button.textContent = "В корзину";
    button.disabled = product.stock === 0;
    button.addEventListener("click", () => onAdd(product.id));

    card.append(title, meta, price, stock, button);
    refs.products.append(card);
  }
}

export function renderCart(items, { onIncrease, onDecrease, onRemove }) {
  refs.cartCount.textContent = String(items.reduce((sum, item) => sum + item.quantity, 0));
  refs.cart.replaceChildren();

  if (items.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "Корзина пуста. Добавьте что-нибудь из каталога.";
    refs.cart.append(empty);
    return;
  }

  for (const item of items) {
    const row = document.createElement("div");
    row.className = "line";

    const title = document.createElement("p");
    title.className = "line__title";
    title.textContent = item.title;

    const sum = document.createElement("p");
    sum.className = "line__sum";
    sum.textContent = formatMoney(item.price * item.quantity);

    const controls = document.createElement("div");
    controls.className = "stepper";

    const minus = document.createElement("button");
    minus.type = "button";
    minus.className = "stepper__button";
    minus.textContent = "−";
    minus.setAttribute("aria-label", `Убрать одну единицу: ${item.title}`);
    minus.addEventListener("click", () => onDecrease(item.productId));

    const count = document.createElement("span");
    count.className = "stepper__value";
    count.textContent = String(item.quantity);

    const plus = document.createElement("button");
    plus.type = "button";
    plus.className = "stepper__button";
    plus.textContent = "+";
    plus.setAttribute("aria-label", `Добавить одну единицу: ${item.title}`);
    plus.addEventListener("click", () => onIncrease(item.productId));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "link-button";
    remove.textContent = "Удалить";
    remove.addEventListener("click", () => onRemove(item.productId));

    controls.append(minus, count, plus, remove);
    row.append(title, sum, controls);
    refs.cart.append(row);
  }
}

export function renderTotals(totals) {
  refs.totals.replaceChildren();

  const rows = [
    ["Товары", formatMoney(totals.subtotal)],
    [
      totals.discountPercent > 0 ? `Скидка ${totals.discountPercent}%` : "Скидка",
      totals.discountAmount > 0 ? `−${formatMoney(totals.discountAmount)}` : "—",
    ],
    ["Доставка", totals.subtotal === 0 ? "—" : totals.delivery === 0 ? "бесплатно" : formatMoney(totals.delivery)],
  ];

  for (const [label, value] of rows) {
    const row = document.createElement("div");
    row.className = "totals__row";
    const dt = document.createElement("span");
    dt.textContent = label;
    const dd = document.createElement("span");
    dd.textContent = value;
    row.append(dt, dd);
    refs.totals.append(row);
  }

  const total = document.createElement("div");
  total.className = "totals__row totals__row--total";
  const totalLabel = document.createElement("span");
  totalLabel.textContent = "Итого";
  const totalValue = document.createElement("span");
  totalValue.textContent = formatMoney(totals.total);
  total.append(totalLabel, totalValue);
  refs.totals.append(total);

  const hint = document.createElement("p");
  hint.className = "hint";
  hint.textContent = totals.appliedPromoCode
    ? `Применён промокод ${totals.appliedPromoCode}.`
    : totals.discountPercent > 0
      ? "Скидка покупателя. Промокод не дал больше."
      : "Промокод не применён.";
  refs.totals.append(hint);
}

export function renderReceipt(order) {
  refs.receipt.textContent = order;
  refs.receiptBox.hidden = order === "";
}

export function setProcessing(isProcessing) {
  refs.checkout.disabled = isProcessing;
  refs.checkout.textContent = isProcessing ? "Оформляем…" : "Оформить заказ";
  refs.cartBox.toggleAttribute("aria-busy", isProcessing);
}
