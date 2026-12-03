// Funnel stats — protected by the DASH_KEY env var. Returns daily + total counts.
import { getStore } from '@netlify/blobs';

export const config = { path: '/.netlify/functions/stats' };

export default async (req) => {
  const url = new URL(req.url);
  const key = url.searchParams.get('key') || '';
  if (!process.env.DASH_KEY || key !== process.env.DASH_KEY) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  }
  const days = Math.min(Math.max(parseInt(url.searchParams.get('days') || '14', 10) || 14, 1), 90);
  const store = getStore('funnel');
  const totals = { view: 0, atc: 0, checkout: 0, pay: 0, purchase: 0 };
  const out = [];
  const today = new Date();
  for (let i = 0; i < days; i++) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const day = d.toISOString().slice(0, 10);
    let rec = {};
    try { rec = (await store.get(`d_${day}`, { type: 'json' })) || {}; } catch {}
    const row = { day, view: rec.view || 0, atc: rec.atc || 0, checkout: rec.checkout || 0, pay: rec.pay || 0, purchase: rec.purchase || 0 };
    out.push(row);
    for (const k of Object.keys(totals)) totals[k] += row[k];
  }
  return new Response(JSON.stringify({ totals, days: out }), { headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
};
