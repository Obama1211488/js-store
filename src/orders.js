import { calculateTotals, formatMoney } from "./pricing.js";

export function createOrderIdGenerator(prefix = "ORD") {
  let counter = 0;
  return () => `${prefix}-${String(++counter).padStart(3, "0")}`;
}

const nextOrderId = createOrderIdGenerator("ORD");

export const checkoutState = { isProcessing: false };

export const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function checkAvailability(items, products) {
  await delay(300);
  for (const { productId, title, quantity } of items) {
    const product = products.find((candidate) => candidate.id === productId);
    if (product === undefined || quantity > product.stock) {
      throw new Error(`«${title}» недоступен в нужном количестве`);
    }
  }
}

async function processPayment(amount, { failPayment }) {
  await delay(500);
  if (failPayment) throw new Error("Платёж отклонён банком");
  return { paid: true, amount };
}

async function createOrder(customer, items, totals) {
  await delay(300);
  return { id: nextOrderId(), customerName: customer.name, items, totals, status: "paid" };
}

export async function checkout({ cart, products, customer, promoCode, failPayment = false }) {
  if (checkoutState.isProcessing) throw new Error("Оформление уже идёт");

  const items = cart.getItems();
  if (items.length === 0) throw new Error("Нельзя оформить заказ: корзина пуста");

  checkoutState.isProcessing = true;
  const spinner = setInterval(() => console.log("Оформляем заказ…"), 200);
  try {
    await checkAvailability(items, products);
    const totals = calculateTotals(items, customer, promoCode);
    await processPayment(totals.total, { failPayment });
    const order = await createOrder(customer, items, totals);
    cart.clear();
    return order;
  } finally {
    clearInterval(spinner);
    checkoutState.isProcessing = false;
  }
}

const STATUS_LABELS = { paid: "оплачен" };

export function createReceipt(order) {
  const { totals } = order;
  const lines = [
    `Заказ ${order.id}`,
    `Покупатель: ${order.customerName}`,
    "",
    ...order.items.map(
      ({ title, price, quantity }) => `${title} × ${quantity} — ${formatMoney(price * quantity)}`,
    ),
    "",
    `Товары: ${formatMoney(totals.subtotal)}`,
    `Скидка ${totals.discountPercent}%: −${formatMoney(totals.discountAmount)}`,
    `Доставка: ${formatMoney(totals.delivery)}`,
    `Итого: ${formatMoney(totals.total)}`,
    `Статус: ${STATUS_LABELS[order.status] ?? order.status}`,
  ];
  return lines.join("\n");
}
