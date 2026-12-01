// Roda no contexto da página do MakerWorld (world: MAIN).
// Quando a extensão "arma" a captura, intercepta a resposta do pedido de
// download 3MF do próprio MakerWorld (que já vem com o seu login) e repassa
// para o content script. Enquanto armado, impede que o arquivo original seja
// baixado também.
(() => {
  'use strict';
  if (window.__kxInjected) return;
  window.__kxInjected = true;

  const TAG = '__kobrax__';
  let armedUntil = 0;
  let gen = 0;
  const armed = () => Date.now() < armedUntil;
  const isTarget = (url) => /\/f3mf(?:[/?#]|$)/i.test(String(url || ''));
  const post = (type, data) => window.postMessage(Object.assign({ [TAG]: true, from: 'page', type }, data), '*');

  async function deliver(myGen, url, status, buf) {
    if (myGen !== gen) return;
    armedUntil = Date.now() + 4000; // continua bloqueando o download original por alguns segundos
    const blob = new Blob([buf], { type: 'application/octet-stream' });
    post('captured', { requestUrl: String(url), status, blobUrl: URL.createObjectURL(blob) });
  }

  // fetch
  const baseFetch = window.fetch;
  window.fetch = function (input, init) {
    const p = baseFetch.apply(this, arguments);
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      if (armed() && isTarget(url)) {
        const myGen = gen;
        p.then((resp) => resp.clone().arrayBuffer().then((buf) => deliver(myGen, url, resp.status, buf)))
          .catch((e) => post('error', { message: String(e && e.message || e) }));
      }
    } catch (e) { /* nunca quebra o site */ }
    return p;
  };

  // XMLHttpRequest
  const xo = XMLHttpRequest.prototype.open;
  const xs = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__kxUrl = url;
    return xo.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    try {
      if (armed() && isTarget(this.__kxUrl)) {
        const myGen = gen, xhr = this;
        xhr.addEventListener('load', () => {
          try {
            let buf;
            const r = xhr.response;
            if (r instanceof ArrayBuffer) buf = r;
            else if (r instanceof Blob) { r.arrayBuffer().then((b) => deliver(myGen, xhr.__kxUrl, xhr.status, b)); return; }
            else if (typeof r === 'object' && r !== null) buf = new TextEncoder().encode(JSON.stringify(r)).buffer;
            else buf = new TextEncoder().encode(String(xhr.responseText || '')).buffer;
            deliver(myGen, xhr.__kxUrl, xhr.status, buf);
          } catch (e) { post('error', { message: String(e && e.message || e) }); }
        });
      }
    } catch (e) { /* ignora */ }
    return xs.apply(this, arguments);
  };

  // Bloqueia o download do arquivo original enquanto armado
  document.addEventListener('click', (e) => {
    if (!armed()) return;
    const a = e.target && e.target.closest && e.target.closest('a[download], a[href^="bambustudio"], a[href^="bambustudioopen"]');
    if (a && !a.hasAttribute('data-kx-own')) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  const baseOpen = window.open;
  window.open = function (url) {
    if (armed() && url && /\.3mf(\?|$)|bblmw|amazonaws|bambustudio/i.test(String(url))) return null;
    return baseOpen.apply(this, arguments);
  };

  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || d[TAG] !== true || d.from !== 'ext') return;
    if (d.type === 'arm') { gen++; armedUntil = Date.now() + (d.ms || 60000); post('armed', {}); }
    if (d.type === 'disarm') { gen++; armedUntil = 0; }
  });
})();
