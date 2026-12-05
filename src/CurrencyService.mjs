export async function getExchangeRate(fromCurrency, toCurrency) {
  if (fromCurrency === toCurrency) {
    return 1;
  }

  const url = `https://api.frankfurter.dev/v2/rate/${fromCurrency}/${toCurrency}`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Could not retrieve the exchange rate.");
  }

  const data = await response.json();

  if (!Number.isFinite(data.rate) || data.rate <= 0) {
    throw new Error("Invalid exchange rate received.");
  }

  return data.rate;
}
