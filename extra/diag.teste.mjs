// Teste do diag.js sem navegador: relógio e aba simulados. Uso: node extra/diag.teste.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const codigo = fs.readFileSync(new URL('./diag.js', import.meta.url), 'utf8');

function visita(guardado, { inicioMs, segundos, fps = 60, escondeAos = -1, marcos = [], erros = 0, busca = '' }) {
  let agora = inicioMs; const avisos = []; const intervalos = []; let rafFila = []; const ouvintes = {};
  const doc = {
    visibilityState: 'visible',
    createElement: () => ({ getContext: () => null }),
    getElementById: (i) => (i === 'ui' ? { innerText: 'tela do jogo' } : null),
    addEventListener: (n, f) => { (ouvintes['doc:' + n] ||= []).push(f); },
  };
  class DataFalsa extends Date { constructor(...a) { a.length ? super(...a) : super(agora); } static now() { return agora; } }
  const caixa = {
    document: doc, location: { search: busca }, Date: DataFalsa, Math, JSON, String, encodeURIComponent,
    navigator: { userAgent: 'Teste/1.0 (iPhone)', maxTouchPoints: 5, sendBeacon: (u) => { avisos.push(u); return true; } },
    screen: { width: 393, height: 852 }, devicePixelRatio: 3, innerWidth: 844, innerHeight: 390,
    localStorage: { getItem: (k) => (k in guardado ? guardado[k] : null), setItem: (k, v) => { guardado[k] = String(v); } },
    performance: { now: () => agora - inicioMs, getEntriesByType: () => [], setResourceTimingBufferSize() {} },
    addEventListener: (n, f) => { (ouvintes[n] ||= []).push(f); },
    setInterval: (f, ms) => { intervalos.push({ f, ms, prox: agora + ms, vivo: true }); return intervalos.length; },
    clearInterval: (i) => { if (intervalos[i - 1]) intervalos[i - 1].vivo = false; },
    requestAnimationFrame: (f) => { rafFila.push(f); },
  };
  caixa.window = caixa;
  vm.runInNewContext(codigo, caixa);
  for (let s = 1; s <= segundos; s++) {
    if (s === escondeAos) { doc.visibilityState = 'hidden'; (ouvintes['doc:visibilitychange'] || []).forEach((f) => f()); }
    for (const [quando, nome, det] of marcos) if (quando === s) caixa.rescaldoMarco(nome, det);
    if (s === 5) for (let k = 0; k < erros; k++) (ouvintes.error || []).forEach((f) => f({ message: 'falha ' + k, filename: 'x.js', lineno: 1 }));
    if (doc.visibilityState === 'visible') for (let q = 0; q < fps; q++) { const fila = rafFila; rafFila = []; fila.forEach((f) => f()); }
    agora += 1000;
    for (const it of intervalos) while (it.vivo && it.prox <= agora) { it.prox += it.ms; it.f(); }
  }
  (ouvintes.pagehide || []).forEach((f) => f());
  return avisos.map((u) => { const p = new URLSearchParams(u.split('?')[1]); return { id: p.get('id'), a: p.get('a'), de: p.get('de'), t: +p.get('t'), ev: p.get('ev'), d: p.get('d') }; });
}
const so = (l, ev) => l.filter((x) => x.ev === ev);
const T = Date.UTC(2026, 11, 10, 18, 0, 0);

// 1) Primeira visita de 11 min: 11 avisos de minuto, 1 "ficou10", nenhum "voltou".
const aparelho = {};
const v1 = visita(aparelho, { inicioMs: T, segundos: 11 * 60, marcos: [[40, 'mundo'], [70, 'tiro'], [71, 'tiro'], [200, 'vane'], [300, 'morte'], [400, 'morte', 'cinzento']] });
assert.equal(so(v1, 'inicio').length, 1);
assert.match(so(v1, 'inicio')[0].d, /visita=1 \| desde=-1min \| ja10=0$/);
assert.equal(so(v1, 'min').length, 11);
assert.match(so(v1, 'min')[0].d, /^m=1 fps=60\/60 marco=mundo \| tela: tela do jogo/);
assert.equal(so(v1, 'ficou10').length, 1);
assert.equal(so(v1, 'ficou10')[0].t, 600);
assert.equal(so(v1, 'voltou').length + so(v1, 'voltou10').length, 0);
assert.deepEqual(so(v1, 'marco').map((x) => x.d.split(' | ')[0]), ['mundo', 'tiro', 'vane', 'morte', 'morte cinzento']); // "tiro" repetido não vai; "morte" repete
assert.match(so(v1, 'saiu')[0].d, /vis=660s marco=morte$/);
const a1 = v1[0].a; assert.ok(a1 && a1.length >= 6); assert.ok(v1.every((x) => x.a === a1));

// 2) Mesmo aparelho, 10 min depois: conta a visita mas não é "voltou".
const v2 = visita(aparelho, { inicioMs: T + 21 * 60000, segundos: 30 });
assert.match(so(v2, 'inicio')[0].d, /visita=2 \| desde=10min \| ja10=1$/);
assert.equal(so(v2, 'voltou').length + so(v2, 'voltou10').length, 0);
assert.equal(v2[0].a, a1); assert.notEqual(v2[0].id, v1[0].id);

// 3) Mesmo aparelho, no dia seguinte: "voltou10" (o número-chave).
const v3 = visita(aparelho, { inicioMs: T + 24 * 3600000, segundos: 90 });
assert.equal(so(v3, 'voltou10').length, 1); assert.equal(so(v3, 'voltou').length, 0);
assert.match(so(v3, 'voltou10')[0].d, /^visita=3 desde=14\d\dmin ja10=1$/);
assert.equal(so(v3, 'min').length, 1); assert.equal(so(v3, 'ficou10').length, 0);

// 4) Outro aparelho: sessão de 3 min, volta 2 h depois: "voltou" simples (nunca ficou 10 min).
const outro = {};
const o1 = visita(outro, { inicioMs: T, segundos: 180 });
const o2 = visita(outro, { inicioMs: T + 2 * 3600000 + 180000, segundos: 20 });
assert.notEqual(o1[0].a, a1);
assert.equal(so(o2, 'voltou').length, 1); assert.equal(so(o2, 'voltou10').length, 0);

// 5) Aba escondida não conta tempo: 12 min abertos, escondida desde o minuto 4, não chega a "ficou10".
const e1 = visita({}, { inicioMs: T, segundos: 12 * 60, escondeAos: 4 * 60 + 1 });
assert.equal(so(e1, 'min').length, 4); assert.equal(so(e1, 'ficou10').length, 0);

// 6) Jogo engasgando a 20 quadros por segundo aparece no aviso de minuto.
const l1 = visita({}, { inicioMs: T, segundos: 61, fps: 20 });
assert.match(so(l1, 'min')[0].d, /^m=1 fps=20\/20 /);

// 7) Sem armazenamento (aba anônima): funciona e não quebra.
const semLS = visita(new Proxy({}, { has: () => false, set: () => { throw new Error('bloqueado'); } }), { inicioMs: T, segundos: 61 });
assert.equal(so(semLS, 'min').length, 1);

// 8) Erro repetido 500 vezes: só 30 vão ao log e os avisos de minuto continuam.
const r1 = visita({}, { inicioMs: T, segundos: 11 * 60, erros: 500 });
assert.equal(so(r1, 'erro').length, 30); assert.equal(so(r1, 'min').length, 11); assert.equal(so(r1, 'ficou10').length, 1);

// 9) Grupo do convite: ?de=amigos marca todos os avisos, fica guardado para a visita seguinte (sem o parâmetro),
//    e texto estranho no parâmetro é limpo. Sem parâmetro, nenhum aviso leva grupo.
const amigo = {};
const g1 = visita(amigo, { inicioMs: T, segundos: 11 * 60, busca: '?navegador=1&de=amigos' });
assert.ok(g1.length > 10 && g1.every((x) => x.de === 'amigos'));
const g2 = visita(amigo, { inicioMs: T + 26 * 3600000, segundos: 61 });
assert.equal(so(g2, 'voltou10').length, 1); assert.ok(g2.every((x) => x.de === 'amigos'));
const g3 = visita({}, { inicioMs: T, segundos: 5, busca: '?de=A%20b%3Cc%3E%26x-1' });
assert.ok(g3.every((x) => x.de === 'abcx-1'));
assert.ok(v1.every((x) => x.de === null));
console.log('diag.js: 9 cenários ok,', v1.length, 'avisos numa sessão de 11 min');
