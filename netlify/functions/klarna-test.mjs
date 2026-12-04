export const config = { path: '/.netlify/functions/klarna-test' };

// One-off diagnostic: asks Klarna which payment methods it offers a German (DE/EUR)
// shopper, using the Playground credentials in env. Gated by DASH_KEY so it isn't public.
export default async (req) => {
  const url = new URL(req.url);
  const key = url.searchParams.get('key');
  if (!process.env.DASH_KEY || key !== process.env.DASH_KEY) {
    return json({ error: 'unauthorized' }, 401);
  }
  const user = process.env.KLARNA_USERNAME, pass = process.env.KLARNA_PASSWORD;
  if (!user || !pass) {
    return json({ error: 'Missing KLARNA_USERNAME / KLARNA_PASSWORD environment variables in Netlify.' }, 400);
  }

  const amount = 19900;              // €199.00 in cents
  const taxRate = 1900;              // 19% German VAT, in Klarna units (percent * 100)
  const taxAmount = amount - Math.round((amount * 10000) / (10000 + taxRate));

  // Live by default (?env=test uses Playground). US accounts use the North America
  // base; ?region=eu tries the European base as a fallback.
  const live = url.searchParams.get('env') !== 'test';
  const eu = url.searchParams.get('region') === 'eu';
  const base = eu
    ? (live ? 'https://api.klarna.com' : 'https://api.playground.klarna.com')
    : (live ? 'https://api-na.klarna.com' : 'https://api-na.playground.klarna.com');

  const payload = {
    purchase_country: 'DE',
    purchase_currency: 'EUR',
    locale: 'de-DE',
    order_amount: amount,
    order_tax_amount: taxAmount,
    order_lines: [{
      type: 'physical',
      name: 'MotoVeyra Pro Smart-Helm',
      quantity: 1,
      unit_price: amount,
      tax_rate: taxRate,
      total_amount: amount,
      total_tax_amount: taxAmount
    }]
  };

  const auth = 'Basic ' + Buffer.from(`${user}:${pass}`).toString('base64');
  let r, data;
  try {
    r = await fetch(base + '/payments/v1/sessions', {
      method: 'POST',
      headers: { Authorization: auth, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    data = await r.json().catch(() => ({}));
  } catch (e) {
    return json({ error: 'Request to Klarna failed', detail: String(e), base }, 502);
  }

  const methods = (data.payment_method_categories || []).map(c => ({ id: c.identifier, name: c.name }));
  return json({
    http_status: r.status,
    base,
    works_for_germany: r.ok && methods.length > 0,
    available_methods_for_DE: methods,
    klarna_error: r.ok ? undefined : data
  }, 200);
};

function json(obj, status) {
  return new Response(JSON.stringify(obj, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}
