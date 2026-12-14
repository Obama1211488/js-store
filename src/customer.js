export function prepareCustomer(customer) {
  const phone = customer.phone?.trim() ?? "";
  return {
    name: customer.name.trim(),
    email: customer.email.trim().toLowerCase(),
    phone: phone === "" ? "Не указан" : phone,
    isVip: customer.isVip === true,
  };
}
