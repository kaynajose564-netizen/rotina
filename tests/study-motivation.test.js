'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('public/index.html');
const app = read('public/app.js');
const css = read('public/styles.css');

test('STUDY mantém missões/timer e ganha motivação (frase, meta, objetivo 2027)', () => {
  // Nada do que já existia some.
  for (const id of ['task-form', 'task-list', 'timer-display', 'timer-start', 'study-level', 'ach-first']) {
    assert.ok(html.includes(`id="${id}"`), `faltou #${id}`);
  }
  for (const id of ['daily-quote', 'goal-select', 'goal-progress', 'goal-message',
    'study-streak', 'study-sessions-today', 'week-row', 'study-celebration',
    'ach-goal', 'ach-streak3', 'ach-300']) {
    assert.ok(html.includes(`id="${id}"`), `faltou #${id}`);
  }
  assert.match(html, /Seu objetivo 2027/);
  assert.match(html, /R\$ 2\.500\+/);
  assert.match(html, /data-manual-min="25"/);
});

test('motivação usa a mesma chave localStorage e preserva dados antigos', () => {
  assert.match(app, /storeKey='kayna-control-v1'/);
  // Migração aditiva: defaults por baixo, dados salvos por cima.
  assert.match(app, /Object\.assign\(\{tasks:\[\],xp:0,minutes:0,streak:0,lastDay:null,theme:'dark',goalMinutes:50,history:\{\}/);
  assert.match(app, /function registerStudy\(/);
  assert.match(app, /function quoteOfDay\(/);
  assert.match(app, /function confetti\(/);
  assert.match(app, /goalBonusDay/);
  // Frases suficientes para não repetir todo dia.
  assert.ok((app.match(/Josué|Filipenses|Salmos|Provérbios/g) || []).length >= 8);
});

test('visual da motivação existe e respeita mobile/reduced-motion', () => {
  assert.match(css, /\.motivation\{/);
  assert.match(css, /\.week-day\.done i/);
  assert.match(css, /@keyframes confetti-fall/);
  assert.match(css, /prefers-reduced-motion/);
});
