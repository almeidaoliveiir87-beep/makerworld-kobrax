{
  const $ = (id) => document.getElementById(id);
  const drop = $('drop'), pick = $('pick'), results = $('results');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const short = (n) => String(n).replace(/\s*@.*$/, '');
  const LABELS = {layer_height:'altura de camada',wall_loops:'paredes',sparse_infill_density:'preenchimento',sparse_infill_pattern:'padrão de preenchimento',enable_support:'suporte',support_type:'tipo de suporte',brim_type:'brim',top_shell_layers:'camadas de topo',bottom_shell_layers:'camadas de base',ironing_type:'passar a ferro',seam_position:'costura',enable_prime_tower:'torre de purga',raft_layers:'raft'};
  let template = null, downloads = null;

  try { const t = localStorage.getItem('kx-template'); if (t) template = JSON.parse(t); } catch (e) {}
  const showTpl = () => {
    $('tplStatus').textContent = template ? 'Usando seu projeto de referência: ' + short(template.config.printer_settings_id) + ' · ' + (template.config.filament_settings_id || []).map(short).join(', ') : 'Usando os perfis padrão da Kobra X.';
    $('tplClear').hidden = !template;
  };
  showTpl();


  async function save(name, blob) {
    if (downloads) {
      const data = new Uint8Array(await blob.arrayBuffer());
      return downloads.save({ filename: name, data });
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function card(file) {
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = '<div class="head"><div><div class="fname"></div><div class="tag">Convertendo…</div></div></div>';
    el.querySelector('.fname').textContent = file.name;
    results.prepend(el);
    return el;
  }

  async function handle(file) {
    const el = card(file);
    try {
      if (!/\.3mf$/i.test(file.name)) throw new Error('Esse não é um arquivo .3mf.');
      const buf = await file.arrayBuffer();
      const opts = { output: 'blob' };
      if (template) { opts.template = template.config; opts.templateApp = template.app; }
      const { file: out, report } = await KXConvert.convert(buf, KX_PROFILES, opts);
      const outName = file.name.replace(/\.3mf$/i, '') + '_KobraX.3mf';
      const kept = report.kept.map((k) => LABELS[k]).filter(Boolean);
      el.innerHTML =
        '<div class="head"><div><div class="fname">' + esc(outName) + '</div><div class="tag">' +
        esc((report.sourcePrinter ? short(report.sourcePrinter) + ' → ' : '') + short(report.printer)) + ' · ' +
        report.colors + (report.colors === 1 ? ' cor' : ' cores') + ' · ' + report.plates + (report.plates === 1 ? ' placa' : ' placas') +
        ' · perfil ' + esc(short(report.process)) + '</div></div>' +
        '<button class="btn" type="button">Baixar pra Kobra X</button></div>' +
        '<div class="spools">' + report.filaments.map((f, i) =>
          '<div class="spool"><span class="dot" style="background:' + esc(/^#[0-9a-f]{3,8}$/i.test(f.color || '') ? f.color : '#ccc') + '"></span><div><div class="from">Slot ' + f.slot + ' · ' + esc(short(f.from)) + '</div><div class="to' + (f.exact ? '' : ' x') + '">' + esc(short(f.to)) + (f.exact ? '' : ' (sem equivalente exato)') + '</div></div></div>').join('') + '</div>' +
        (kept.length ? '<div class="tag">Ajustes do autor mantidos:</div><ul class="kv">' + kept.map((k) => '<li>' + esc(k) + '</li>').join('') + '</ul>' : '') +
        report.notes.map((n) => '<p class="msg ok">' + esc(n) + '</p>').join('') +
        report.warnings.map((w) => '<p class="msg w">' + esc(w) + '</p>').join('') +
        '<p class="msg dl" hidden></p>';
      const btn = el.querySelector('.btn'), dl = el.querySelector('.dl');
      btn.addEventListener('click', async () => {
        btn.disabled = true;
        try { await save(outName, out); dl.hidden = false; dl.className = 'msg ok dl'; dl.textContent = 'Pronto! Abra ' + outName + ' no Anycubic Slicer Next.'; }
        catch (e) { dl.hidden = false; dl.className = 'msg w dl'; dl.textContent = 'O download não foi concluído. Tente de novo.'; }
        btn.disabled = false;
      });
    } catch (e) {
      el.innerHTML = '<div class="fname"></div><p class="msg err"></p>';
      el.querySelector('.fname').textContent = file.name;
      el.querySelector('.err').textContent = 'Não consegui converter: ' + (e && e.message ? e.message : e);
    }
  }

  const take = (files) => { Array.from(files || []).forEach(handle); };
  drop.addEventListener('click', () => pick.click());
  drop.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick.click(); } });
  pick.addEventListener('change', () => { take(pick.files); pick.value = ''; });
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', (e) => take(e.dataTransfer.files));
  window.addEventListener('dragover', (e) => e.preventDefault());
  window.addEventListener('drop', (e) => { if (!drop.contains(e.target)) { e.preventDefault(); take(e.dataTransfer.files); } });

  $('tplBtn').addEventListener('click', () => $('tplPick').click());
  $('tplPick').addEventListener('change', async () => {
    const f = $('tplPick').files[0]; $('tplPick').value = '';
    if (!f) return;
    try {
      const t = await KXConvert.readTemplate(await f.arrayBuffer());
      if (!/kobra x/i.test(t.config.printer_settings_id + ' ' + (t.config.printer_model || ''))) throw new Error('esse projeto não está configurado pra Kobra X.');
      template = t;
      try { localStorage.setItem('kx-template', JSON.stringify(t)); } catch (e) {}
      showTpl();
    } catch (e) { $('tplStatus').textContent = 'Não deu pra usar esse arquivo: ' + (e.message || e); }
  });
  $('tplClear').addEventListener('click', () => { template = null; try { localStorage.removeItem('kx-template'); } catch (e) {} showTpl(); });
}
