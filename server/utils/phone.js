export function normalizeBrazilianPhone(value = '') {
  let digits = String(value).replace(/\D/g, '').replace(/^0+/, '')
  if (digits.length === 10 || digits.length === 11) digits = `55${digits}`
  return digits
}

export function isValidBrazilianPhone(value = '') {
  return /^55\d{10,11}$/.test(normalizeBrazilianPhone(value))
}
