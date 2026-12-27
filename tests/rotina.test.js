'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rotina-test-'));
process.env.NODE_ENV = 'test';
process.env.DATA_DIR = dataDir;
process.env.SECRET = 'rotina-test-secret-32-characters-minimum';
process.env.CRON_SECRET = 'rotina-test-cron-secret-32-characters';
process.env.SMTP_HOST = '';
delete process.env.DATABASE_URL;
delete process.env.VERCEL;

const app = require('../server');
const db = require('../db');
let server;
let base;

before(async () => {
  server = http.createServer(app);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  const closed = new Promise(resolve => server.close(resolve));
  server.closeAllConnections();
  await closed;
  db.close();
  fs.rmSync(dataDir, { recursive: true, force: true });
});

async function request(route, options = {}, cookie) {
  const headers = { ...(options.headers || {}) };
  if (cookie) headers.cookie = cookie;
  const response = await fetch(`${base}${route}`, { ...options, headers });
  const body = await response.json();
  return { response, body };
}

test('serve o painel e mantém os cabeçalhos de segurança', async () => {
  const response = await fetch(base);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-frame-options'), 'DENY');
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
});

test('cadastro valida dados, cria sessão e permite consultar as notas', async () => {
  const nullBody = await request('/api/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: 'null',
  });
  assert.equal(nullBody.response.status, 400);

  const invalid = await request('/api/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'ruim', password: '12345678' }),
  });
  assert.equal(invalid.response.status, 400);

  const created = await request('/api/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: ' pessoa@example.com ', name: 'Pessoa', password: 'Senha-forte-123' }),
  });
  assert.equal(created.response.status, 200);
  assert.deepEqual(created.body.user, { email: 'pessoa@example.com', name: 'Pessoa' });
  const cookie = created.response.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/);

  const notes = await request('/api/notes', {}, cookie.split(';')[0]);
  assert.equal(notes.response.status, 200);
  assert.deepEqual(notes.body.notes, []);

  const duplicate = await request('/api/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'pessoa@example.com', password: 'Senha-forte-123' }),
  });
  assert.equal(duplicate.response.status, 409);
});

test('notas podem ser criadas, editadas e apagadas somente pelo dono', async () => {
  const login = await request('/api/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'pessoa@example.com', password: 'Senha-forte-123' }),
  });
  assert.equal(login.response.status, 200);
  const cookie = login.response.headers.get('set-cookie').split(';')[0];

  const invalidDate = await request('/api/notes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'Data inválida', date: '2026-02-30' }),
  }, cookie);
  assert.equal(invalidDate.response.status, 400);

  const created = await request('/api/notes', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'Consulta', date: '2026-10-14', time: '10:00', alarm: true }),
  }, cookie);
  assert.equal(created.response.status, 200);
  const id = created.body.note.id;

  const updated = await request(`/api/notes/${id}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ title: 'Consulta médica', date: '2026-10-15', time: '11:30' }),
  }, cookie);
  assert.equal(updated.response.status, 200);
  assert.equal(updated.body.note.title, 'Consulta médica');

  const forbidden = await request(`/api/notes/${id}`, { method: 'DELETE' });
  assert.equal(forbidden.response.status, 401);
  const deleted = await request(`/api/notes/${id}`, { method: 'DELETE' }, cookie);
  assert.equal(deleted.response.status, 200);
});

test('endpoint do agendador exige segredo e relata a execução', async () => {
  const denied = await request('/api/cron/reminders', { method: 'POST' });
  assert.equal(denied.response.status, 401);

  const accepted = await request('/api/cron/reminders', {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });
  assert.equal(accepted.response.status, 200);
  assert.deepEqual(accepted.body, { sent: 0, failed: 0 });
});

test('e-mail de teste exige login e envia só para a própria conta', async () => {
  const denied = await request('/api/me/test-email', { method: 'POST' });
  assert.equal(denied.response.status, 401);

  const login = await request('/api/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'pessoa@example.com', password: 'Senha-forte-123' }),
  });
  const cookie = login.response.headers.get('set-cookie').split(';')[0];
  // Destinatário no corpo é ignorado: o teste vai para a conta logada.
  const sent = await request('/api/me/test-email', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'outra-pessoa@example.com' }),
  }, cookie);
  assert.equal(sent.response.status, 200);
  assert.equal(sent.body.ok, true);
  // Sem SMTP no teste, sendMail grava no outbox local.
  const outbox = fs.readFileSync(path.join(dataDir, 'outbox.log'), 'utf8');
  assert.match(outbox, /PARA: pessoa@example\.com \| Teste de e-mail do KAYNÃ CONTROL/);
  assert.ok(!outbox.includes('outra-pessoa@example.com'));
});

test('limite de cadastro usa contador persistente e não guarda IP em texto puro', async () => {
  const anterior = await db.get('SELECT hits FROM rate_limits LIMIT 1');
  const restantes = Math.max(0, 20 - Number(anterior?.hits || 0));
  for (let i = 0; i < restantes; i++) {
    const response = await request('/api/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: `limite-${i}@example.com`, password: 'Senha-forte-123' }),
    });
    assert.equal(response.response.status, 200);
  }

  const blocked = await request('/api/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'limite-bloqueado@example.com', password: 'Senha-forte-123' }),
  });
  assert.equal(blocked.response.status, 429);
  const entry = await db.get('SELECT hits, ip_hash FROM rate_limits LIMIT 1');
  assert.equal(entry.hits, 21);
  assert.doesNotMatch(entry.ip_hash, /127\\.0\\.0\\.1/);
});
