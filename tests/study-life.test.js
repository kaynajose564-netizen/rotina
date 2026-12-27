'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const html = read('public/index.html');
const app = read('public/app.js');
const css = read('public/styles.css');

test('KAYNÃ STUDY v2 tem metas, checklist, ano, dinheiro, conquistas e links', () => {
  for (const id of ['study-goals','checklist-list','year-grid','money-month-total','money-balance',
    'money-progress','money-months','money-entries','life-goals','saved-links']) {
    assert.ok(html.includes(`id="${id}"`), `faltou #${id}`);
  }
  assert.match(html, /Meta de R\$ 1\.000 por mês/);
  assert.match(html, /Agenda do ano|AGENDA DO ANO/);
  assert.match(html, /Fotos salvas ficam no aplicativo do Muse/);
  // Formulários atrás de botão Adicionar.
  assert.match(html, /data-toggle-form="money-form"/);
  assert.match(html, /id="money-form" class="life-form" hidden/);
});

test('dinheiro começa zerado com meta mensal de 1000 editável', () => {
  assert.match(app, /monthlyGoal:1000,entries:\[\]/);
  assert.match(app, /money-goal-form/);
  assert.match(app, /Faltam/);
  assert.match(app, /byMonth/);
});

test('dados antigos preservados e conquistas declaradas semeadas', () => {
  assert.match(app, /storeKey='kayna-control-v1'/);
  assert.match(app, /Emprego melhor ganhando pelo menos R\$ 2\.500\/mês/);
  assert.match(app, /curso gratuito de IA do Curso em Vídeo/);
  assert.match(app, /progress:0,done:false/);
});

test('cor motivadora verde vivo + dourado', () => {
  assert.match(css, /#2fbf71/);
  assert.match(css, /#ffc94d/);
  assert.match(css, /\.life-tab\.active/);
});
