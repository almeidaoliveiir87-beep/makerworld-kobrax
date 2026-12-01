// Botão "Baixar pro Anycubic Slicer" no MakerWorld.
(() => {
  'use strict';
  if (window.__kxContent) return;
  window.__kxContent = true;

  const TAG = '__kobrax__';
  const ACTION_KEY = 'model_operate_last_key'; // preferência do botão principal do MakerWorld
  const send = (type, data) => window.postMessage(Object.assign({ [TAG]: true, from: 'ext', type }, data || {}), '*');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const isModelPage = () => /\/models\/\d+/.test(location.pathname);
  const visible = (el) => {
    if (!el || !el.isConnected) return false;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    const s = getComputedStyle(el);
    return s.display !== 'none' && s.visibility !== 'hidden' && s.opacity !== '0';
  };
  const poll = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { const v = fn(); if (v) return v; await sleep(80); } return null; };
  const click = (el) => el && el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));

  // ---------- interface ----------
  let busy = false, waiting = null;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'kx-btn';
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 19h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Baixar pro Anycubic Slicer</span>';
  const toast = document.createElement('div');
  toast.className = 'kx-toast';
  toast.setAttribute('role', 'status');
  let toastTimer;
  function say(html, kind, ms) {
    toast.innerHTML = html;
    toast.className = 'kx-toast on ' + (kind || '');
    clearTimeout(toastTimer);
    if (ms) toastTimer = setTimeout(() => { toast.className = 'kx-toast'; }, ms);
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const short = (n) => String(n || '').replace(/\s*@.*$/, '');
  function setBusy(b, label) {
    busy = b;
    btn.disabled = b;
    btn.classList.toggle('busy', b);
    btn.querySelector('span').textContent = label || 'Baixar pro Anycubic Slicer';
  }

  // Botão principal do MakerWorld ("Abrir no Bambu Studio" / "Baixar 3MF")
  function primaryButton() {
    const list = Array.from(document.querySelectorAll('span.primaryButton, button.primaryButton, [class*="primaryButton"]')).filter(visible);
    return list[0] || null;
  }
  function dropdownArrow(pb) {
    if (!pb) return null;
    const isChevron = (el) => el && el !== pb && !el.contains(pb) && !el.classList.contains('kx-btn') && el.querySelector && el.querySelector('svg') && el.textContent.trim().length < 5;
    for (let s = pb.nextElementSibling; s; s = s.nextElementSibling) if (isChevron(s)) return s;
    const par = pb.parentElement;
    if (par) {
      for (const c of par.children) if (isChevron(c)) return c;
      for (let s = par.nextElementSibling; s; s = s.nextElementSibling) {
        if (isChevron(s)) return s;
        for (const c of s.children) if (isChevron(c)) return c;
      }
    }
    return null;
  }
  function menu3mfItem() {
    const pops = Array.from(document.querySelectorAll('.MuiPopper-root, .MuiPopover-root, .MuiMenu-root, [role="menu"], [role="listbox"], [role="tooltip"]')).filter(visible);
    for (const pop of pops) {
      const items = pop.querySelectorAll('li, button, a, [role="menuitem"], [role="option"], div, span');
      for (const el of items) {
        const t = (el.textContent || '').replace(/\s+/g, ' ').trim();
        if (!visible(el) || !/\b3mf\b/i.test(t) || t.length > 60) continue;
        if (Array.from(el.children).some((c) => visible(c) && /\b3mf\b/i.test(c.textContent || ''))) continue;
        return el;
      }
    }
    return null;
  }

  function place() {
    if (!isModelPage()) { btn.remove(); return; }
    const pb = primaryButton();
    if (pb) {
      // coloca logo depois do grupo do botão principal
      const group = dropdownArrow(pb) && dropdownArrow(pb).parentElement === pb.parentElement ? pb.parentElement : pb;
      if (btn.previousElementSibling !== group || btn.classList.contains('floating')) {
        btn.classList.remove('floating');
        group.insertAdjacentElement('afterend', btn);
      }
    } else if (!btn.isConnected || !btn.classList.contains('floating')) {
      btn.classList.add('floating');
      document.body.appendChild(btn);
    }
    if (!toast.isConnected) document.body.appendChild(toast);
  }
  new MutationObserver(() => { if (!busy) place(); }).observe(document.documentElement, { childList: true, subtree: true });
  setInterval(() => { if (!busy) place(); }, 1500);
  place();

  // ---------- captura do download ----------
  function waitCapture(ms) {
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => { cleanup(); reject(new Error('timeout')); }, ms);
      function onMsg(e) {
        const d = e.data;
        if (!d || d[TAG] !== true || d.from !== 'page') return;
        if (d.type === 'captured') { cleanup(); resolve(d); }
        if (d.type === 'error') { cleanup(); reject(new Error(d.message || 'erro')); }
      }
      function cleanup() { clearTimeout(t); window.removeEventListener('message', onMsg); waiting = null; }
      waiting = cleanup;
      window.addEventListener('message', onMsg);
    });
  }

  async function triggerNative3mf() {
    const pb = primaryButton();
    if (!pb) return false;
    let prev = null, had = false;
    try { had = localStorage.getItem(ACTION_KEY) !== null; prev = localStorage.getItem(ACTION_KEY); } catch (e) {}
    try {
      if (prev === 'download_3mf' || /\b3mf\b/i.test(pb.textContent || '')) { click(pb); return true; }
      const arrow = dropdownArrow(pb);
      if (!arrow) return false;
      let item = menu3mfItem();
      if (!item) { click(arrow); item = await poll(menu3mfItem, 2500); }
      if (!item) return false;
      click(item);
      return true;
    } finally {
      // devolve a preferência do botão principal como estava
      setTimeout(() => { try { if (had) localStorage.setItem(ACTION_KEY, prev); else localStorage.removeItem(ACTION_KEY); } catch (e) {} }, 1500);
    }
  }

  async function bytesFromCapture(cap) {
    const raw = await (await fetch(cap.blobUrl)).arrayBuffer();
    URL.revokeObjectURL(cap.blobUrl);
    const u8 = new Uint8Array(raw);
    if (u8[0] === 0x50 && u8[1] === 0x4b) return { buf: raw, name: '' }; // já é o 3MF
    let json;
    try { json = JSON.parse(new TextDecoder().decode(u8)); } catch (e) { throw new Error('O MakerWorld respondeu algo inesperado.'); }
    if (cap.status >= 400 || json.error || json.code && !json.url) {
      throw new Error(json.message || json.error || 'O MakerWorld recusou o download (' + cap.status + '). Confira se você está logado.');
    }
    const url = json.url || json.downloadUrl || json.download_url || json.fileUrl || json.file_url || (json.data && json.data.url);
    if (!url) throw new Error('Não achei o link do arquivo na resposta do MakerWorld.');
    const name = json.name || json.fileName || '';
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error('http ' + r.status);
      return { buf: await r.arrayBuffer(), name };
    } catch (e) {
      // CDN sem CORS: baixa pelo serviço da extensão
      const res = await chrome.runtime.sendMessage({ type: 'fetch', url });
      if (!res || !res.ok) throw new Error('Não consegui baixar o arquivo do MakerWorld' + (res && res.error ? ' (' + res.error + ')' : '') + '.');
      const bin = atob(res.b64), out = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
      return { buf: out.buffer, name };
    }
  }

  function tip() {
    let n = 0;
    try { n = +localStorage.getItem('kx_tip_count') || 0; localStorage.setItem('kx_tip_count', String(n + 1)); } catch (e) {}
    if (n >= 3) return '';
    return '<small class="kx-tip">Não abriu sozinho no Anycubic Slicer? Faça uma vez: na seta de downloads do Chrome, clique nos <b>⋮</b> do arquivo → <b>Sempre abrir arquivos deste tipo</b>. E no Windows deixe o Anycubic Slicer Next como programa padrão do .3mf.</small>';
  }

  function pageTitle() {
    const h = document.querySelector('h1');
    return (h && h.textContent.trim()) || document.title.replace(/\s*[-|].*$/, '').trim() || 'modelo';
  }
  const safeName = (s) => String(s).replace(/\.3mf$/i, '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'modelo';

  function saveFile(blob, name) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; a.setAttribute('data-kx-own', '1'); a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  async function run() {
    if (busy) return;
    setBusy(true, 'Preparando…');
    const ack = new Promise((res) => {
      const f = (e) => { const d = e.data; if (d && d[TAG] === true && d.from === 'page' && d.type === 'armed') { window.removeEventListener('message', f); res(true); } };
      window.addEventListener('message', f);
      setTimeout(() => { window.removeEventListener('message', f); res(false); }, 1500);
    });
    send('arm', { ms: 90000 });
    const capP = waitCapture(90000);
    capP.catch(() => {});
    try {
      if (!(await ack)) throw new Error('A extensão não conseguiu se ligar à página. Recarregue a página do MakerWorld (F5) e tente de novo.');
      const ok = await triggerNative3mf();
      if (ok) say('Pegando o 3MF do MakerWorld…', '', 0);
      else say('Clique em <b>Baixar 3MF</b> (Download 3MF) do MakerWorld agora. Eu pego o arquivo e converto pra Kobra X.', 'info', 0);
      setBusy(true, 'Aguardando o 3MF…');
      const cap = await capP;
      setBusy(true, 'Baixando…');
      const { buf, name } = await bytesFromCapture(cap);
      setBusy(true, 'Convertendo…');
      const { file, report } = await KXConvert.convert(buf, self.KX_PROFILES, { output: 'blob' });
      const outName = safeName(name || pageTitle()) + '_KobraX.3mf';
      send('disarm');
      saveFile(file, outName);
      const fil = report.filaments.map((f) => '<span><i style="background:' + esc(/^#[0-9a-f]{3,8}$/i.test(f.color || '') ? f.color : '#ccc') + '"></i>' + esc(short(f.to)) + '</span>').join('');
      say('<b>Pronto!</b> ' + esc(outName) + '<br><small>' + esc(short(report.process)) + ' · ' + report.colors + (report.colors === 1 ? ' cor' : ' cores') + ' · ' + report.plates + (report.plates === 1 ? ' placa' : ' placas') + '</small><div class="kx-fils">' + fil + '</div>' +
        report.warnings.map((w) => '<small class="kx-w">' + esc(w) + '</small>').join('') + tip(), 'ok', 15000);
    } catch (e) {
      send('disarm');
      if (waiting) waiting();
      const msg = e && e.message === 'timeout' ? 'Não chegou nenhum 3MF. Tente de novo e, se aparecer uma janela do MakerWorld (login ou escolha de perfil), conclua por lá.' : (e && e.message) || String(e);
      say('<b>Não deu certo.</b> ' + esc(msg), 'err', 15000);
    } finally {
      setBusy(false);
    }
  }
  btn.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); run(); });
})();
