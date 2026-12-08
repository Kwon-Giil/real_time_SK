const ALLOWED_SYMBOLS = new Set([
  "^KS11",
  "^KQ11",
  "005930.KS",
  "000660.KS",
  "^IXIC",
  "^DJI",
  "KRW=X"
]);

async function handleMarketRequest(url) {
  const symbol = url.searchParams.get("symbol") || "";
  if (!ALLOWED_SYMBOLS.has(symbol)) {
    return Response.json({ error: "unsupported_symbol" }, { status: 400 });
  }

  const upstream = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=2d`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const res = await fetch(upstream, {
      signal: controller.signal,
      headers: {
        "User-Agent": "CardFrame-T04-Monitor/1.0"
      }
    });
    clearTimeout(timer);

    if (res.status === 401 || res.status === 403 || res.status === 429) {
      return Response.json({ error: "upstream_status", status: res.status }, { status: res.status });
    }
    if (!res.ok) {
      return Response.json({ error: "upstream_error", status: res.status }, { status: 502 });
    }

    const data = await res.json();
    const meta = data && data.chart && Array.isArray(data.chart.result) && data.chart.result[0]
      ? data.chart.result[0].meta
      : null;

    if (!meta || typeof meta.regularMarketPrice !== "number") {
      return Response.json({ error: "schema_error" }, { status: 502 });
    }

    const sourceTime = typeof meta.regularMarketTime === "number"
      ? new Date(meta.regularMarketTime * 1000).toISOString()
      : null;

    return Response.json({
      symbol: meta.symbol || symbol,
      price: meta.regularMarketPrice,
      unit: meta.currency === "KRW" ? "KRW" : "pt",
      source_time: sourceTime
    }, {
      headers: {
        "Cache-Control": "no-store"
      }
    });
  } catch (err) {
    clearTimeout(timer);
    if (err && err.name === "AbortError") {
      return Response.json({ error: "timeout" }, { status: 504 });
    }
    return Response.json({ error: "upstream_fetch_failed" }, { status: 502 });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/market") {
      return handleMarketRequest(url);
    }
    return env.ASSETS.fetch(request);
  }
};
