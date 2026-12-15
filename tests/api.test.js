import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import catalog from '../lib/catalog.json' with { type: 'json' };
import { allowCheckout, api } from '../lib/api.js';

const env = {
  SUPABASE_URL: 'https://db.example.test',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-test',
  STRIPE_SECRET_KEY: 'sk_test_123',
  STRIPE_WEBHOOK_SECRET: 'whsec_test',
  SITE_URL: 'https://tienda.example.test',
};

const realFetch = globalThis.fetch;
let stripeRequests;

// Supabase devuelve el catálogo de muestra; Stripe devuelve una sesión ficticia.
function fakeFetch(input, init = {}) {
  const url = typeof input === 'string' ? input : input.url;
  if (url.startsWith(env.SUPABASE_URL)) return Promise.resolve(Response.json(catalog));
  if (url.includes('api.stripe.com')) {
    stripeRequests.push({ url, body: String(init.body ?? '') });
    return Promise.resolve(
      Response.json({ id: 'cs_test_abc123', object: 'checkout.session', url: 'https://checkout.stripe.com/c/pay/cs_test_abc123' }),
    );
  }
  return Promise.reject(new Error(`URL inesperada en la prueba: ${url}`));
}

const post = (path, body, headers = {}) =>
  new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

let ipCounter = 0;
const freshIp = () => ({ 'x-real-ip': `10.0.0.${++ipCounter}` });

beforeEach(() => {
  stripeRequests = [];
  globalThis.fetch = fakeFetch;
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('catálogo', () => {
  it('sin credenciales sirve el catálogo de muestra', async () => {
    const res = await api(new Request('http://localhost/api/products'), {});
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await res.json(), catalog);
  });

  it('los pagos responden 503 si falta configuración', async () => {
    const res = await api(post('/api/checkout', { items: [] }), {});
    assert.equal(res.status, 503);
  });
});

describe('checkout', () => {
  it('rechaza una bolsa vacía o malformada', async () => {
    for (const body of [{}, { items: [] }, 'no-json', { items: Array(51).fill({}) }]) {
      const res = await api(post('/api/checkout', body, freshIp()), env);
      assert.equal(res.status, 400, JSON.stringify(body));
    }
  });

  it('rechaza cantidades fuera de rango y tallas inexistentes', async () => {
    const bad = [
      { id: 'hoodie', size: 'M', quantity: 0 },
      { id: 'hoodie', size: 'M', quantity: 11 },
      { id: 'hoodie', size: 'M', quantity: 1.5 },
    ];
    for (const item of bad) {
      const res = await api(post('/api/checkout', { items: [item] }, freshIp()), env);
      assert.equal(res.status, 400, JSON.stringify(item));
    }
    const missing = await api(post('/api/checkout', { items: [{ id: 'hoodie', size: 'XXXL', quantity: 1 }] }, freshIp()), env);
    assert.equal(missing.status, 409);
    const unknown = await api(post('/api/checkout', { items: [{ id: 'nope', size: 'M', quantity: 1 }] }, freshIp()), env);
    assert.equal(unknown.status, 409);
  });

  it('rechaza la misma prenda y talla repetidas', async () => {
    const item = { id: 'hoodie', size: 'M', quantity: 1 };
    const res = await api(post('/api/checkout', { items: [item, item] }, freshIp()), env);
    assert.equal(res.status, 400);
  });

  it('cobra con el precio del catálogo, no con el que envía el cliente', async () => {
    const hoodie = catalog.find((p) => p.id === 'hoodie');
    const res = await api(
      post('/api/checkout', { items: [{ id: 'hoodie', size: 'M', quantity: 2, price: 1 }] }, freshIp()),
      env,
    );
    assert.equal(res.status, 200);
    assert.equal((await res.json()).id, 'cs_test_abc123');
    assert.equal(stripeRequests.length, 1);
    const sent = new URLSearchParams(stripeRequests[0].body);
    assert.equal(sent.get('line_items[0][price_data][unit_amount]'), String(hoodie.price));
    assert.equal(sent.get('line_items[0][quantity]'), '2');
    assert.equal(sent.get('line_items[0][price_data][currency]'), 'mxn');
    assert.equal(sent.get('success_url'), `${env.SITE_URL}/?pedido={CHECKOUT_SESSION_ID}`);
  });

  it('limita los intentos por IP', async () => {
    const ip = { 'x-real-ip': '192.0.2.200' };
    let last;
    for (let i = 0; i < 11; i++) last = await api(post('/api/checkout', { items: [] }, ip), env);
    assert.equal(last.status, 429);
  });

  it('la ventana del límite se reinicia', () => {
    const t = 1_000_000;
    for (let i = 0; i < 10; i++) assert.equal(allowCheckout('198.51.100.1', t), true);
    assert.equal(allowCheckout('198.51.100.1', t), false);
    assert.equal(allowCheckout('198.51.100.1', t + 61_000), true);
  });
});

describe('webhook y pedidos', () => {
  it('rechaza un webhook sin firma válida', async () => {
    const res = await api(post('/api/webhook', '{"type":"checkout.session.completed"}', { 'stripe-signature': 't=1,v1=bad' }), env);
    assert.equal(res.status, 400);
  });

  it('valida el formato del id de pedido', async () => {
    const res = await api(new Request('http://localhost/api/order?id=../../etc'), env);
    assert.equal(res.status, 400);
  });

  it('responde 404 en rutas desconocidas', async () => {
    const res = await api(new Request('http://localhost/api/otra'), env);
    assert.equal(res.status, 404);
  });
});
