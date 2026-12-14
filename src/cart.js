import { formatMoney } from "./pricing.js";

function parseQuantity(value) {
  const quantity = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof quantity !== "number" || !Number.isInteger(quantity) || quantity <= 0) {
    throw new Error(`Количество должно быть положительным целым числом, получено: ${value}`);
  }
  return quantity;
}

export function createCart(products) {
  const findProduct = (productId) => {
    const product = products.find((candidate) => candidate.id === productId);
    if (product === undefined) throw new Error(`Товар ${productId} не найден в каталоге`);
    return product;
  };

  const assertInStock = (product, quantity) => {
    if (quantity > product.stock) {
      throw new Error(`«${product.title}»: доступно не более ${product.stock} шт., запрошено ${quantity}`);
    }
  };

  return {
    items: [],

    add(productId, quantity = 1) {
      const product = findProduct(productId);
      const amount = parseQuantity(quantity);
      const existing = this.items.find((item) => item.productId === productId);
      const total = (existing?.quantity ?? 0) + amount;
      assertInStock(product, total);

      if (existing === undefined) {
        this.items.push({ productId, title: product.title, price: product.price, quantity: total });
      } else {
        existing.quantity = total;
      }
    },

    remove(productId) {
      const index = this.items.findIndex((item) => item.productId === productId);
      if (index === -1) throw new Error(`Товара ${productId} нет в корзине`);
      this.items.splice(index, 1);
    },

    setQuantity(productId, quantity) {
      const amount = parseQuantity(quantity);
      const existing = this.items.find((item) => item.productId === productId);
      if (existing === undefined) throw new Error(`Товара ${productId} нет в корзине`);
      assertInStock(findProduct(productId), amount);
      existing.quantity = amount;
    },

    getItems() {
      return this.items.map((item) => ({ ...item }));
    },

    clear() {
      this.items.length = 0;
    },

    print() {
      if (this.items.length === 0) {
        console.log("Корзина пуста");
        return;
      }
      console.table(
        this.items.map(({ title, price, quantity }) => ({
          Товар: title,
          Цена: formatMoney(price),
          "Кол-во": quantity,
          Сумма: formatMoney(price * quantity),
        })),
      );
    },
  };
}
