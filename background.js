// Abre o conversor manual ao clicar no ícone e baixa arquivos do CDN quando o
// navegador não deixa a página buscar direto.
chrome.action.onClicked.addListener(() => {
  chrome.tabs.create({ url: chrome.runtime.getURL('converter.html') });
});

function toB64(buf) {
  const u8 = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || msg.type !== 'fetch' || !/^https:\/\//.test(String(msg.url || ''))) return;
  if (!sender.tab || !/^https:\/\/makerworld\.com\//.test(sender.tab.url || '')) { reply({ ok: false, error: 'origem inválida' }); return; }
  fetch(msg.url)
    .then((r) => { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); })
    .then((buf) => reply({ ok: true, b64: toB64(buf) }))
    .catch((e) => reply({ ok: false, error: String(e && e.message || e) }));
  return true;
});
