// Anonymous funnel tracking — counts events per day in Netlify Blobs.
// No cookies, no IP, no personal data: just how many times each step happened.
import { getStore } from '@netlify/blobs';

export const config = { path: '/.netlify/functions/track' };

const EVENTS = ['view', 'atc', 'checkout', 'pay', 'purchase'];

export default async (req) => {
  if (req.method !== 'POST') return new Response('', { status: 405 });
  const ua = (req.headers.get('user-agent') || '').toLowerCase();
  if (/bot|crawl|spider|slurp|facebookexternalhit|bytespider|headless|phantom|puppeteer|playwright|python-requests|curl|wget|axios|go-http|preview|scan|lighthouse|pingdom|uptimerobot|monitor/.test(ua)) return new Response('', { status: 204 });
  let body = {};
  try { body = await req.json(); } catch {}
  const e = String(body.e || '');
  if (!EVENTS.includes(e)) return new Response('', { status: 204 });
  try {
    const store = getStore('funnel');
    const day = new Date().toISOString().slice(0, 10);
    const key = `d_${day}`;
    const cur = (await store.get(key, { type: 'json' })) || {};
    cur[e] = (cur[e] || 0) + 1;
    await store.setJSON(key, cur);
  } catch {}
  return new Response('', { status: 204 });
};
