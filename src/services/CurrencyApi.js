
const API_BASE = "https://api.frankfurter.dev/v2";

// Get the latest available rate for a currency pair.
export async function getExchangeRate(base, quote) {
  const response = await fetch(
    `${API_BASE}/rate/${encodeURIComponent(base)}/${encodeURIComponent(quote)}`
  );

  if (!response.ok) {
    throw new Error("Unable to fetch exchange rate.");
  }

  const data = await response.json();

  return {
    base: data.base,
    quote: data.quote,
    rate: Number(data.rate),
    date: data.date,
  };
}

// Get historical rates for the selected currency pair.
export async function getHistoricalRates(base, quote, from, to) {
  const params = new URLSearchParams({
    base,
    quotes: quote,
    from,
    to,
  });

  const response = await fetch(`${API_BASE}/rates?${params}`);

  if (!response.ok) {
    throw new Error("Unable to fetch historical rates.");
  }

  const data = await response.json();

  return data
    .map((item) => ({
      date: item.date,
      rate: Number(item.rate),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}
