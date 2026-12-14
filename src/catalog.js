const isNonNegativeInteger = (value) => Number.isInteger(value) && value >= 0;
const isFilledString = (value) => typeof value === "string" && value.trim() !== "";

function validateProduct(raw, index) {
  const label = `Товар №${index + 1}`;
  if (typeof raw !== "object" || raw === null) {
    throw new Error(`${label}: ожидался объект`);
  }
  const { id, title, category, price, stock } = raw;
  if (!Number.isInteger(id) || id <= 0) throw new Error(`${label}: некорректный id`);
  if (!isFilledString(title)) throw new Error(`${label}: пустое название`);
  if (!isFilledString(category)) throw new Error(`${label}: пустая категория`);
  if (!isNonNegativeInteger(price)) throw new Error(`${label}: цена должна быть целым числом копеек`);
  if (!isNonNegativeInteger(stock)) throw new Error(`${label}: остаток должен быть целым числом`);
  return { id, title: title.trim(), category: category.trim(), price, stock };
}

export async function loadProducts(url) {
  let response;
  try {
    response = await fetch(url);
  } catch (error) {
    throw new Error(`Не удалось загрузить каталог: ${url}`, { cause: error });
  }
  if (!response.ok) {
    throw new Error(`Каталог недоступен: HTTP ${response.status}`);
  }

  let payload;
  try {
    payload = await response.json();
  } catch (error) {
    throw new Error("Каталог содержит некорректный JSON", { cause: error });
  }
  if (!Array.isArray(payload)) {
    throw new Error("Каталог должен быть массивом товаров");
  }
  return payload.map(validateProduct);
}

export function searchProducts(products, query) {
  const needle = query.trim().toLowerCase();
  if (needle === "") return [...products];
  return products.filter((product) => product.title.toLowerCase().includes(needle));
}

export function filterProducts(products, { category, onlyAvailable } = {}) {
  return products.filter(
    (product) =>
      (category === undefined || product.category === category) &&
      (onlyAvailable !== true || product.stock > 0),
  );
}

export function sortProductsByPrice(products, direction = "asc") {
  if (direction !== "asc" && direction !== "desc") {
    throw new Error(`Неизвестное направление сортировки: ${direction}`);
  }
  const sign = direction === "asc" ? 1 : -1;
  return products.toSorted((a, b) => (a.price - b.price) * sign);
}
