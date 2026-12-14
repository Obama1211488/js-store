import { loadProducts, searchProducts, filterProducts, sortProductsByPrice } from "./catalog.js";
import { prepareCustomer } from "./customer.js";
import { createCart } from "./cart.js";
import { calculateTotals, formatMoney } from "./pricing.js";
import { checkout, checkoutState, createOrderIdGenerator, createReceipt, delay } from "./orders.js";

const PRODUCTS_URL = new URL("../products.json", import.meta.url);

const rawCustomer = {
  name: "  Анна Смирнова ",
  email: "  Anna.Smirnova@Example.COM ",
  isVip: true,
};

const priceTable = (products) =>
  products.map(({ id, title, category, price, stock }) => ({
    id,
    title,
    category,
    price: formatMoney(price),
    stock,
  }));

function printTotals(totals) {
  console.table({
    "Товары": formatMoney(totals.subtotal),
    [`Скидка ${totals.discountPercent}%`]: formatMoney(totals.discountAmount),
    "После скидки": formatMoney(totals.subtotalAfterDiscount),
    "Доставка": formatMoney(totals.delivery),
    "Итого": formatMoney(totals.total),
    "Промокод": totals.appliedPromoCode ?? "не применён",
  });
}

async function runExperiments(cart) {
  console.group("Эксперименты");

  const { print } = cart;
  try {
    print();
  } catch (error) {
    console.log("this потерян при деструктуризации:", error.message);
  }
  const boundPrint = cart.print.bind(cart);
  boundPrint();

  const first = createOrderIdGenerator("A");
  const second = createOrderIdGenerator("B");
  console.log("Замыкания:", first(), first(), second(), "| счётчик снаружи:", first.counter);

  console.log("Event Loop: 1 (синхронно)");
  setTimeout(() => console.log("Event Loop: 4 (макрозадача, setTimeout 0)"), 0);
  Promise.resolve().then(() => console.log("Event Loop: 3 (микрозадача, then)"));
  console.log("Event Loop: 2 (синхронно)");
  await delay(20);

  console.groupEnd();
}

async function main() {
  console.group("1. Загрузка каталога");
  let products;
  try {
    products = await loadProducts(PRODUCTS_URL);
  } catch (error) {
    console.error(error.message, error.cause ?? "");
    return;
  } finally {
    console.groupEnd();
  }

  const customer = prepareCustomer(rawCustomer);
  console.log("2. Покупатель:", customer);
  console.table(priceTable(products));

  console.log("3. Поиск «  JAVASCRIPT »:");
  console.table(priceTable(searchProducts(products, "  JAVASCRIPT ")));

  console.log("4. Доступные книги по возрастанию цены:");
  const books = filterProducts(products, { category: "books", onlyAvailable: true });
  console.table(priceTable(sortProductsByPrice(books, "asc")));

  const cart = createCart(products);
  cart.add(1, 2);
  cart.add(2, 1);
  console.log("5. Корзина:");
  cart.print();

  console.log("6. Стоимость с промокодом «  js10 »:");
  const totals = calculateTotals(cart.getItems(), customer, "  js10 ");
  printTotals(totals);

  console.log("7. Оформление с отклонённым платежом:");
  try {
    await checkout({ cart, products, customer, promoCode: "js10", failPayment: true });
  } catch (error) {
    console.error("Ошибка оформления:", error.message);
    console.log("Корзина сохранилась:");
    cart.print();
  }

  console.log("8. Повторное оформление:");
  const order = await checkout({ cart, products, customer, promoCode: "js10", failPayment: false });

  console.log("9. Чек:\n" + createReceipt(order));
  cart.print();
  console.log("isProcessing:", checkoutState.isProcessing);

  await runExperiments(cart);
}

main().catch((error) => console.error("Неожиданная ошибка:", error));
