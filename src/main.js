import { loadProducts, searchProducts, filterProducts, sortProductsByPrice } from "./catalog.js";
import { prepareCustomer } from "./customer.js";
import { createCart } from "./cart.js";
import { calculateTotals } from "./pricing.js";
import { checkout, checkoutState, createReceipt } from "./orders.js";
import {
  refs,
  setStatus,
  renderProducts,
  renderCart,
  renderTotals,
  renderReceipt,
  setProcessing,
} from "./ui.js";

const PRODUCTS_URL = new URL("../products.json", import.meta.url);

const state = {
  products: [],
  query: "",
  category: "all",
  sort: "none",
  onlyAvailable: false,
};

let cart;

function readCustomer() {
  return prepareCustomer({
    name: refs.name.value,
    email: refs.email.value,
    phone: refs.phone.value,
    isVip: refs.vip.checked,
  });
}

function visibleProducts() {
  let list = searchProducts(state.products, state.query);
  list = filterProducts(list, {
    category: state.category === "all" ? undefined : state.category,
    onlyAvailable: state.onlyAvailable,
  });
  if (state.sort !== "none") list = sortProductsByPrice(list, state.sort);
  return list;
}

function currentTotals() {
  return calculateTotals(cart.getItems(), readCustomer(), refs.promo.value);
}

function refresh() {
  const items = cart.getItems();
  renderProducts(visibleProducts(), items, { onAdd: handleAdd });
  renderCart(items, {
    onIncrease: (id) => handleAdd(id),
    onDecrease: handleDecrease,
    onRemove: handleRemove,
  });
  renderTotals(currentTotals());
  refs.checkout.disabled = checkoutState.isProcessing || items.length === 0;
}

function handleAdd(productId) {
  try {
    cart.add(productId, 1);
    refresh();
  } catch (error) {
    setStatus(error.message, "error");
  }
}

function handleDecrease(productId) {
  const item = cart.getItems().find((candidate) => candidate.productId === productId);
  if (item === undefined) return;
  try {
    if (item.quantity === 1) {
      cart.remove(productId);
    } else {
      cart.setQuantity(productId, item.quantity - 1);
    }
    refresh();
  } catch (error) {
    setStatus(error.message, "error");
  }
}

function handleRemove(productId) {
  try {
    cart.remove(productId);
    refresh();
  } catch (error) {
    setStatus(error.message, "error");
  }
}

async function handleCheckout() {
  const items = cart.getItems();
  if (items.length === 0) {
    setStatus("Корзина пуста, оформлять нечего.", "error");
    return;
  }

  const customer = readCustomer();
  if (customer.name === "") {
    setStatus("Укажите имя покупателя.", "error");
    refs.name.focus();
    return;
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(customer.email)) {
    setStatus("Укажите корректный email.", "error");
    refs.email.focus();
    return;
  }

  setProcessing(true);
  setStatus("Оформляем заказ…", "info");
  try {
    const order = await checkout({
      cart,
      products: state.products,
      customer,
      promoCode: refs.promo.value,
      failPayment: refs.failPayment.checked,
    });
    renderReceipt(createReceipt(order));
    setStatus(`Заказ ${order.id} оформлен.`, "success");
  } catch (error) {
    setStatus(error.message, "error");
  } finally {
    setProcessing(false);
    refresh();
    refs.checkout.disabled = cart.getItems().length === 0;
  }
}

function bindEvents() {
  refs.search.addEventListener("input", () => {
    state.query = refs.search.value;
    refresh();
  });
  refs.category.addEventListener("change", () => {
    state.category = refs.category.value;
    refresh();
  });
  refs.sort.addEventListener("change", () => {
    state.sort = refs.sort.value;
    refresh();
  });
  refs.onlyAvailable.addEventListener("change", () => {
    state.onlyAvailable = refs.onlyAvailable.checked;
    refresh();
  });
  refs.promo.addEventListener("input", refresh);
  refs.vip.addEventListener("change", refresh);
  refs.checkout.addEventListener("click", handleCheckout);
}

async function main() {
  try {
    state.products = await loadProducts(PRODUCTS_URL);
  } catch (error) {
    setStatus(`${error.message}. Каталог не загрузился.`, "error");
    refs.products.replaceChildren();
    return;
  }

  cart = createCart(state.products);
  bindEvents();
  refresh();
  setStatus("");
}

main();
