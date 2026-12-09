// Diagnóstico remoto da versão de teste: manda ao servidor (/diag, aparece no log do Render)
// o aparelho, o suporte a WebGL2, o andamento do carregamento e qualquer erro.
(function () {
  var id = Math.random().toString(36).slice(2, 8), t0 = Date.now(), sent = 0;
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
  function send(ev, data) {
    if (sent++ > 80) return;
    var q = 'id=' + id + '&t=' + Math.round((Date.now() - t0) / 1000) + '&ev=' + encodeURIComponent(ev) +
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
    'mem=' + (navigator.deviceMemory || '?'), 'webgl2=' + gl2, 'gpu=' + gpu].join(' | '));
  addEventListener('error', function (e) {
    send('erro', (e.message || (e.target && (e.target.src || e.target.href)) || 'erro') + ' @' + (e.filename || '') + ':' + (e.lineno || ''));
  }, true);
  addEventListener('unhandledrejection', function (e) {
    var r = e.reason; send('promessa', r && (r.stack || r.message) || r);
  });
  document.addEventListener('webglcontextlost', function () { send('webgl-perdido', 'contexto WebGL perdido (memória da placa?)'); }, true);
  var last = '';
  var timer = setInterval(function () {
    var boot = document.getElementById('boot'), ui = document.getElementById('ui');
    var s = boot && !boot.classList.contains('done') ? 'carregando: ' + boot.innerText.replace(/\s+/g, ' ').slice(0, 120)
      : 'tela: ' + (ui ? ui.innerText.replace(/\s+/g, ' ').slice(0, 160) : '?');
    if (s !== last) { last = s; send('estado', s.slice(0, 90) + carga()); }
    if (Date.now() - t0 > 180000) clearInterval(timer);
  }, 3000);
  addEventListener('pagehide', function () { send('saiu', last); });
  document.addEventListener('visibilitychange', function () { send('visivel', document.visibilityState); });
})();
