// Diagnóstico remoto e medição de sessão da versão de teste. Manda ao servidor (/diag, aparece no log do Render):
// o aparelho, o suporte a WebGL2, o andamento do carregamento, erros e, a cada minuto com a aba visível, quanto
// tempo a pessoa ficou, a fluidez (fps) e o último marco do jogo.
// Não guarda conta nem dado pessoal: só um código aleatório no aparelho, para saber se a mesma pessoa voltou.
//
// Eventos (campo ev):  inicio, estado, erro, promessa, webgl-perdido, visivel, saiu  (diagnóstico)
//                      min       a cada minuto visível:  m=<minutos> fps=<média>/<pior trecho de 5 s> marco=<último>
//                      ficou10   uma vez, quando a sessão chega a 10 min visíveis
//                      voltou    visita seguinte, 30 min ou mais depois da anterior
//                      voltou10  igual, de quem já teve uma sessão de 10 min  (número-chave: códigos "a" distintos)
// Todo aviso leva também  de=<grupo>  quando a pessoa chegou por um link com ?de=<grupo> (ex.: amigos, qa, carga).
//                      marco     o jogo chama window.rescaldoMarco(nome, detalhe): mundo, tiro, vane, busca, abate...
(function () {
  var t0 = Date.now(), sent = 0, id = Math.random().toString(36).slice(2, 8);
  var LS = 'rescaldo-medir', m = null;
  try { m = JSON.parse(localStorage.getItem(LS)); } catch (e) {}
  if (!m || !m.a) m = { a: Math.random().toString(36).slice(2, 10), n: 0, d10: 0, u: 0 };
  var desde = m.u ? Math.round((t0 - m.u) / 60000) : -1; // minutos desde a visita anterior (-1 = primeira)
  var ja10 = m.d10 || 0;                                  // sessões anteriores que passaram de 10 min
  m.n = (m.n || 0) + 1; m.u = t0;
  // Origem do convite: quem abre o link com ?de=amigos fica nesse grupo (guardado no aparelho), para separar
  // o teste com amigos das visitas da equipe (?de=qa) e dos testes automáticos (?de=carga). Só letras, números e hífen.
  try {
    var de = (/[?&]de=([^&#]*)/.exec(location.search) || [])[1];
    if (de) m.de = decodeURIComponent(de).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 16);
  } catch (e) {}
  function guardar() { try { localStorage.setItem(LS, JSON.stringify(m)); } catch (e) {} }
  guardar();
  try { performance.setResourceTimingBufferSize(5000); } catch (e) {}
  // Quanto já baixou: arquivos, MB descompactados, MB pela rede (0 = veio do cache) e tamanho do vane.glb
  // (711 KB = versão leve de celular, 960 KB = versão de PC).
  function carga() {
    try {
      var r = performance.getEntriesByType('resource'), dec = 0, net = 0, cache = 0, vane = '';
      for (var i = 0; i < r.length; i++) {
        dec += r[i].decodedBodySize || 0; net += r[i].transferSize || 0;
        if (r[i].transferSize === 0 && r[i].decodedBodySize > 0) cache++;
        if (r[i].name.indexOf('vane.glb') > 0) vane = Math.round(r[i].decodedBodySize / 1024) + 'KB';
      }
      return ' [arq=' + r.length + ' dec=' + Math.round(dec / 1e6) + 'MB rede=' + Math.round(net / 1e6) + 'MB cache=' + cache + ' vane=' + vane + ']';
    } catch (e) { return ''; }
  }
  // Limite por tipo, para um erro repetido não gastar a cota dos avisos de minuto.
  var lim = { erro: 30, promessa: 30, estado: 70, visivel: 40, marco: 60 }, cont = {};
  function send(ev, data) {
    cont[ev] = (cont[ev] || 0) + 1;
    if (lim[ev] && cont[ev] > lim[ev]) return;
    if (sent++ > 420) return;
    var q = 'id=' + id + '&a=' + m.a + (m.de ? '&de=' + m.de : '') + '&t=' + Math.round((Date.now() - t0) / 1000) + '&ev=' + encodeURIComponent(ev) +
      '&d=' + encodeURIComponent(String(data || '').slice(0, 700));
    try { navigator.sendBeacon ? navigator.sendBeacon('/diag?' + q) : fetch('/diag?' + q, { keepalive: true }); } catch (e) {}
  }
  var gl2 = false, gpu = '';
  try {
    var c = document.createElement('canvas'), g = c.getContext('webgl2');
    gl2 = !!g;
    if (g) { var x = g.getExtension('WEBGL_debug_renderer_info'); gpu = x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : ''; }
  } catch (e) { gpu = 'erro:' + e; }
  send('inicio', [navigator.userAgent, 'tela=' + screen.width + 'x' + screen.height + '@' + devicePixelRatio,
    'janela=' + innerWidth + 'x' + innerHeight, 'toque=' + (navigator.maxTouchPoints || 0),
    'mem=' + (navigator.deviceMemory || '?'), 'webgl2=' + gl2, 'gpu=' + gpu,
    'visita=' + m.n, 'desde=' + desde + 'min', 'ja10=' + ja10].join(' | '));
  if (m.n > 1 && desde >= 30) send(ja10 ? 'voltou10' : 'voltou', 'visita=' + m.n + ' desde=' + desde + 'min ja10=' + ja10);
  addEventListener('error', function (e) {
    send('erro', (e.message || (e.target && (e.target.src || e.target.href)) || 'erro') + ' @' + (e.filename || '') + ':' + (e.lineno || ''));
  }, true);
  addEventListener('unhandledrejection', function (e) {
    var r = e.reason; send('promessa', r && (r.stack || r.message) || r);
  });
  document.addEventListener('webglcontextlost', function () { send('webgl-perdido', 'contexto WebGL perdido (memória da placa?)'); }, true);

  // Marcos do jogo: o jogo chama window.rescaldoMarco?.('vane'). O primeiro de cada nome sempre vai; os que se
  // repetem numa sessão (morte, extração, partidas da Arena, troca de qualidade) vão até 12 vezes.
  var marcos = {}, ultimo = '', vis = 0;
  var repete = { morte: 1, extracao: 1, 'arena-inicio': 1, 'arena-fim': 1, qualidade: 1 };
  window.rescaldoMarco = function (nome, detalhe) {
    try {
      nome = String(nome).slice(0, 24);
      var k = marcos[nome] = (marcos[nome] || 0) + 1;
      ultimo = nome;
      if (k === 1 || (repete[nome] && k <= 12)) {
        send('marco', nome + (detalhe == null ? '' : ' ' + String(detalhe).slice(0, 60)) + ' | vis=' + vis + 's');
      }
    } catch (e) {}
  };

  function estado() {
    try {
      var boot = document.getElementById('boot'), ui = document.getElementById('ui');
      return boot && !boot.classList.contains('done') ? 'carregando: ' + boot.innerText.replace(/\s+/g, ' ').slice(0, 120)
        : 'tela: ' + (ui ? ui.innerText.replace(/\s+/g, ' ').slice(0, 160) : '?');
    } catch (e) { return 'tela: ?'; }
  }
  var last = '';
  var timer = setInterval(function () {
    var s = estado();
    if (s !== last) { last = s; send('estado', s.slice(0, 90) + carga()); }
    if (Date.now() - t0 > 180000) clearInterval(timer);
  }, 3000);

  // Fluidez: quadros desenhados por segundo, em trechos de 5 s com a aba visível.
  var quadros = 0, trechoIni = 0, trechoSeg = 0, trechos = [];
  function raf() { quadros++; requestAnimationFrame(raf); }
  try { requestAnimationFrame(raf); } catch (e) {}
  function agora() { try { return performance.now(); } catch (e) { return Date.now(); } }
  setInterval(function () {
    if (document.visibilityState !== 'visible') { quadros = 0; trechoSeg = 0; return; }
    if (trechoSeg === 0) { quadros = 0; trechoIni = agora(); }
    vis++; trechoSeg++;
    if (trechoSeg >= 5) {
      var dt = (agora() - trechoIni) / 1000;
      if (dt > 0) trechos.push(quadros / dt);
      trechoSeg = 0;
    }
    if (vis % 60 === 0 && vis <= 10800) {
      var soma = 0, pior = 999;
      for (var i = 0; i < trechos.length; i++) { soma += trechos[i]; if (trechos[i] < pior) pior = trechos[i]; }
      var fps = trechos.length ? Math.round(soma / trechos.length) + '/' + Math.round(pior) : '?';
      trechos = [];
      m.u = Date.now(); guardar();
      send('min', 'm=' + vis / 60 + ' fps=' + fps + ' marco=' + (ultimo || '-') + ' | ' + estado().slice(0, 70));
      if (vis === 600) { m.d10 = (m.d10 || 0) + 1; guardar(); send('ficou10', 'visita=' + m.n + ' marco=' + (ultimo || '-')); }
    }
  }, 1000);

  addEventListener('pagehide', function () {
    m.u = Date.now(); guardar();
    send('saiu', (last || estado()).slice(0, 90) + ' | vis=' + vis + 's marco=' + (ultimo || '-'));
  });
  document.addEventListener('visibilitychange', function () { send('visivel', document.visibilityState + ' vis=' + vis + 's'); });
})();
