// Presupuestos, facturas y documentos de Ivaldi. Todo se guarda en localStorage; no hay servidor.
(function () {
  const $ = (id) => document.getElementById(id);
  const CLAVE = 'ivaldi-documentos-v1';
  const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const id = () => 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const TITULO = { presupuesto: 'Presupuesto', factura: 'Factura', documento: 'Documento' };
  const EMISOR = { eNombre: 'Rodrigo Fernández', eEmpresa: 'Ivaldi GmbH', eDireccion: '', eTelefono: '', eEmail: '', eWeb: '', eUid: '', eBanco: '', eIban: '' };
  const CAMPOS = ['numero', 'fecha', 'dias', 'moneda', 'asunto', 'referencia', 'cNombre', 'cContacto', 'cUid', 'cDireccion', 'cuerpo', 'iva', 'descuento', 'pago', 'condiciones'];

  let datos = { docs: [], emisor: {}, tipo: 'presupuesto', abierto: {} };
  let fallo = false;
  try { const v = JSON.parse(localStorage.getItem(CLAVE)); if (v && Array.isArray(v.docs)) datos = { ...datos, ...v }; } catch {}
  datos.emisor = { ...EMISOR, ...datos.emisor };

  const delTipo = (t) => datos.docs.filter((d) => d.tipo === t);
  function siguiente(tipo) {
    const a = String(new Date().getFullYear());
    const n = delTipo(tipo).map((d) => String(d.numero).match(/^(\d{4})-(\d+)$/)).filter((m) => m && m[1] === a).map((m) => +m[2]);
    return `${a}-${String(Math.max(0, ...n) + 1).padStart(3, '0')}`;
  }
  const lineaVacia = () => ({ concepto: '', detalle: '', cantidad: 1, precio: '' });
  const crear = (tipo, extra) => ({
    id: id(), tipo, estilo: tipo === 'documento' ? 'blanco' : 'verde', numero: tipo === 'documento' ? '' : siguiente(tipo), fecha: hoy(), dias: 30, moneda: 'CHF',
    asunto: tipo === 'documento' ? '' : 'Servicios de ingeniería de test', referencia: '', cNombre: '', cContacto: '', cUid: '', cDireccion: '', cuerpo: '',
    lineas: [lineaVacia()], conIva: false, iva: 8.1, descuento: 0, pago: 'Transferencia bancaria', condiciones: '', editado: Date.now(), ...extra });
  let doc;
  function abrir(tipo, cual) {
    datos.tipo = tipo;
    const l = delTipo(tipo);
    doc = l.find((d) => d.id === (cual || datos.abierto[tipo])) || l[0];
    if (!doc) { doc = crear(tipo); datos.docs.push(doc); }
    datos.abierto[tipo] = doc.id; guardar(); cargar();
  }
  function avisar(t) { $('aviso').textContent = t; $('aviso').hidden = !t; }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(datos)); fallo = false; }
    catch { if (!fallo) avisar('Este navegador no deja guardar los datos. Usa «Guardar copia» antes de cerrar.'); fallo = true; }
  }

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) ? n : 0; };
  const r2 = (n) => Math.sign(n) * Math.round(Math.abs(n) * 100 + 1e-7) / 100;
  const cifra = (n, d = 2) => n.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: 2, useGrouping: 'always' });
  const din = (n) => `${cifra(n)} ${doc.moneda === 'EUR' ? '€' : 'CHF'}`.replace('-', '−');
  const fecha = (iso, mas = 0) => { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + mas); return isNaN(d) ? '' : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }); };

  function calcular(p) {
    const importes = p.lineas.map((l) => r2(num(l.cantidad) * num(l.precio)));
    const subtotal = r2(importes.reduce((a, b) => a + b, 0)), descuento = r2(subtotal * num(p.descuento) / 100), base = r2(subtotal - descuento);
    const iva = p.conIva ? r2(base * num(p.iva) / 100) : 0;
    return { importes, subtotal, descuento, base, iva, total: r2(base + iva) };
  }

  // ---------- Hojas ----------
  const E = () => datos.emisor;
  const nodo = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
  const cabe = (c) => c.scrollHeight <= c.clientHeight + 1;

  function nuevaHoja() {
    const v = $('vista'), sigue = v.children.length > 0;
    const m = nodo(`<div class="marco"><article class="hoja ${doc.estilo}${sigue ? ' sigue' : ''}"><img class="luz" src="marca/fondo-a4.jpg" alt="">
      <header class="membrete">${MARCA.logo}</header><div class="cuerpo"></div>
      <footer class="pie"><span>${[E().eEmpresa, E().eDireccion].filter(Boolean).map(esc).join(' · ')}</span><span class="cont">${[E().eTelefono, E().eEmail, E().eWeb].filter(Boolean).map(esc).join(' · ')}</span></footer></article></div>`);
    v.appendChild(m); return m.querySelector('.cuerpo');
  }
  // Mete un bloque; si no cabe, abre hoja nueva.
  function meter(c, n) {
    c.appendChild(n);
    if (cabe(c) || c.children.length === 1) return c;
    n.remove(); c = nuevaHoja(); c.appendChild(n); return c;
  }
  const meta = (pares) => `<dl class="meta">${pares.filter((p) => p[1]).map(([a, b]) => `<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl>`;

  function pintarCuentas() {
    const p = doc, t = calcular(p), fac = p.tipo === 'factura';
    let c = nuevaHoja();
    c = meter(c, nodo(`<div class="cabecera"><div class="izq"><p class="marca">IVALDI GMBH</p><h1>${TITULO[p.tipo]}</h1>${p.asunto ? `<p class="asunto">${esc(p.asunto)}</p>` : ''}</div>
      ${meta([['Nº', p.numero], ['Fecha', fecha(p.fecha)], [fac ? 'Vencimiento' : 'Válido hasta', p.dias === '' ? '' : fecha(p.fecha, num(p.dias))], ['Referencia', fac && p.referencia]])}</div>`));
    const de = [E().eEmpresa, E().eDireccion, E().eUid && 'UID ' + E().eUid, E().eTelefono, E().eEmail].filter(Boolean).map(esc).join('\n');
    const para = [p.cContacto, p.cDireccion, p.cUid && 'UID ' + p.cUid].filter(Boolean).map(esc).join('\n');
    c = meter(c, nodo(`<div class="partes"><div><h3>${fac ? 'Emisor' : 'De'}</h3><p><strong>${esc(E().eNombre)}</strong>\n${de}</p></div><div><h3>${fac ? 'Facturar a' : 'Para'}</h3><p><strong>${esc(p.cNombre || '[Cliente]')}</strong>\n${para}</p></div></div>`));

    const tabla = () => nodo('<table class="tabla"><thead><tr><th>Concepto</th><th class="n">Cant.</th><th class="n">Precio</th><th class="n">Importe</th></tr></thead><tbody></tbody></table>');
    let tb = tabla(); c = meter(c, tb);
    p.lineas.forEach((l, i) => {
      const caja = document.createElement('tbody');
      caja.innerHTML = `<tr><td>${esc(l.concepto || '[Concepto]')}${l.detalle ? `<small>${esc(l.detalle)}</small>` : ''}</td><td class="n">${cifra(num(l.cantidad), 0)}</td><td class="n">${din(num(l.precio))}</td><td class="n">${din(t.importes[i])}</td></tr>`;
      const f = caja.firstElementChild, b = tb.tBodies[0]; b.appendChild(f);
      if (!cabe(c)) {
        f.remove(); if (!b.children.length) tb.remove();
        c = nuevaHoja(); tb = tabla(); c.appendChild(tb); tb.tBodies[0].appendChild(f);
      }
    });
    const d = num(p.descuento);
    const antes = c;
    const tot = nodo(`<div class="totales">${d || p.conIva ? `<div><span>Subtotal</span><span>${din(t.subtotal)}</span></div>` : ''}
      ${d ? `<div><span>Descuento ${cifra(d, 0)} %</span><span>−${din(t.descuento)}</span></div>` : ''}
      ${d && p.conIva ? `<div><span>Base imponible</span><span>${din(t.base)}</span></div>` : ''}
      ${p.conIva ? `<div><span>IVA / MWST ${cifra(num(p.iva), 0)} %</span><span>${din(t.iva)}</span></div>` : ''}
      <div class="total"><span>Total</span><span>${din(t.total)}</span></div></div>`);
    c = meter(c, tot);
    // Que el total no se quede solo en una hoja: se lleva la última fila.
    if (c !== antes && tb.tBodies[0].children.length > 1) { const t2 = tabla(); t2.tBodies[0].appendChild(tb.tBodies[0].lastElementChild); c.insertBefore(t2, tot); }
    const banco = fac && [E().eBanco, E().eIban && 'IBAN ' + E().eIban].filter(Boolean).join('\n');
    const bloques = [[fac ? 'Datos bancarios' : 'Forma de pago', fac ? [p.pago, banco].filter(Boolean).join('\n') : p.pago], [fac ? 'Notas' : 'Condiciones', p.condiciones]].filter((b) => b[1]);
    if (bloques.length) {
      const cierre = nodo(`<div class="cierre">${bloques.map(([h, x]) => `<div><h3>${h}</h3><p>${esc(x)}</p></div>`).join('')}</div>`);
      const previa = c; c = meter(c, cierre);
      // Que los datos bancarios no se queden solos: se llevan el total y la última fila.
      if (c !== previa && tot.parentElement === previa && tb.tBodies[0].children.length > 1) {
        const t2 = tabla(); t2.tBodies[0].appendChild(tb.tBodies[0].lastElementChild); c.prepend(t2, tot);
        if (!cabe(c)) { tb.tBodies[0].appendChild(t2.tBodies[0].firstElementChild); t2.remove(); previa.appendChild(tot); }
      }
      if (!cabe(c)) { // condiciones larguísimas: a texto corrido, partible
        cierre.remove();
        bloques.forEach(([h, x]) => { c = meterTexto(c, { k: 'h', t: h }); x.split('\n').forEach((y) => { if (y.trim()) c = meterTexto(c, { k: 'p', t: y }); }); });
      }
    }
  }

  // ---------- Texto con formato mínimo ----------
  const rico = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br>');
  function bloquesTexto(s) {
    const out = []; let par = [];
    const cierra = () => { if (par.length) out.push({ k: 'p', t: par.join('\n') }); par = []; };
    String(s).split(/\r?\n/).forEach((l) => {
      let m;
      if (!l.trim()) cierra();
      else if ((m = l.match(/^#+\s*(.+)/))) { cierra(); out.push({ k: 'h', t: m[1] }); }
      else if ((m = l.match(/^\s*[-•]\s+(.+)/))) { cierra(); out.push({ k: 'li', t: m[1] }); }
      else par.push(l);
    });
    cierra(); return out;
  }
  function meterTexto(c, b, cont) {
    const n = nodo(`<div class="txt ${b.k}${cont ? ' cont' : ''}">${rico(b.t)}</div>`);
    c.appendChild(n); if (cabe(c)) return c;
    // Parte el párrafo por palabras; mínimo unas cuantas a cada lado.
    const trozos = b.t.split(/(\s+)/); let a = 0, z = trozos.length;
    n.classList.add('corta');
    while (a < z) { const m = (a + z + 1) >> 1; n.innerHTML = rico(trozos.slice(0, m).join('')); if (cabe(c)) a = m; else z = m - 1; }
    // no cortar por dentro de una **negrita**
    while (a > 0 && (trozos.slice(0, a).join('').match(/\*\*/g) || []).length % 2) a--;
    if (b.k === 'h' || a < 16 || trozos.length - a < 8) a = 0;
    if (!a && c.children.length === 1) { n.innerHTML = rico(b.t); return c; }
    if (a) n.innerHTML = rico(trozos.slice(0, a).join('').trimEnd()); else n.remove();
    // un título nunca se queda solo al pie
    const ult = c.lastElementChild; const arrastra = !a && ult && ult.classList.contains('h') && c.children.length > 1 ? ult : null;
    const s = nuevaHoja(); if (arrastra) s.appendChild(arrastra);
    return meterTexto(s, { k: b.k, t: trozos.slice(a).join('').trimStart() }, a > 0);
  }
  function pintarDocumento() {
    const p = doc; let c = nuevaHoja();
    const para = [p.cContacto, p.cDireccion].filter(Boolean).map(esc).join('\n');
    if (p.asunto || p.fecha) c = meter(c, nodo(`<div class="cabecera doc"><div class="izq"><h1>${esc(p.asunto)}</h1></div>${meta([['Fecha', fecha(p.fecha)]])}</div>`));
    if (p.cNombre || para) c = meter(c, nodo(`<div class="partes"><div><h3>Para</h3><p><strong>${esc(p.cNombre)}</strong>\n${para}</p></div></div>`));
    bloquesTexto(p.cuerpo).forEach((b) => { c = meterTexto(c, b); });
  }

  function escalar() {
    const v = $('vista'), w = (v.clientWidth || innerWidth) - 32;
    v.style.setProperty('--escala', Math.min(1, Math.max(.25, w / 793.7)).toFixed(4));
  }
  function pintar() {
    $('vista').innerHTML = '';
    doc.tipo === 'documento' ? pintarDocumento() : pintarCuentas();
    const h = [...$('vista').querySelectorAll('.pie .cont')];
    if (h.length > 1) h.forEach((x, i) => { x.textContent += `${x.textContent ? ' · ' : ''}${i + 1} / ${h.length}`; });
    document.title = [TITULO[doc.tipo], doc.numero, doc.tipo === 'documento' ? doc.asunto : doc.cNombre].filter(Boolean).join(' ').replace(/[\\/:*?"<>|]/g, '-') + ' - Ivaldi';
    escalar();
  }

  // ---------- Editor ----------
  const nombre = (d) => d.tipo === 'documento' ? `${d.asunto || 'Sin título'} · ${fecha(d.fecha)}` : `${d.numero} · ${d.cNombre || 'Sin cliente'}`;
  function pintarLista() {
    $('lista').innerHTML = delTipo(doc.tipo).slice().sort((a, b) => b.editado - a.editado).map((d) => `<option value="${d.id}">${esc(nombre(d))}</option>`).join('');
    $('lista').value = doc.id;
  }
  function pintarLineas(foco) {
    const cont = $('lineas'); cont.innerHTML = '';
    doc.lineas.forEach((l, i) => {
      const n = $('tpl-linea').content.firstElementChild.cloneNode(true);
      n.querySelectorAll('[data-k]').forEach((x) => {
        x.id = `l${i}-${x.dataset.k}`; x.previousElementSibling.htmlFor = x.id; x.value = l[x.dataset.k] ?? '';
        x.addEventListener('input', () => { l[x.dataset.k] = x.value; cambio(); });
      });
      n.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
        const L = doc.lineas, j = b.dataset.a === 'subir' ? i - 1 : i + 1;
        if (b.dataset.a === 'quitar') { L.splice(i, 1); if (!L.length) L.push(lineaVacia()); }
        else if (L[j]) [L[i], L[j]] = [L[j], L[i]];
        pintarLineas(); cambio();
      }));
      cont.appendChild(n);
    });
    if (foco) cont.lastElementChild.querySelector('input').focus();
  }
  function marcarEstilo() { document.querySelectorAll('[data-estilo]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.estilo === doc.estilo)); }
  function cargar() {
    CAMPOS.forEach((k) => { $(k).value = doc[k] ?? ''; });
    Object.keys(EMISOR).forEach((k) => { $(k).value = E()[k]; });
    $('conIva').checked = doc.conIva; $('campoIva').hidden = !doc.conIva;
    document.querySelectorAll('[data-tipo]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tipo === doc.tipo));
    document.querySelectorAll('[data-solo]').forEach((x) => { x.hidden = !x.dataset.solo.split(' ').includes(doc.tipo); });
    $('etiquetaDias').textContent = doc.tipo === 'factura' ? 'Vence (días)' : 'Válido (días)';
    $('etiquetaAsunto').textContent = doc.tipo === 'documento' ? 'Título' : 'Asunto';
    marcarEstilo(); pintarLista(); pintarLineas(); pintar();
  }
  let reloj;
  function cambio() {
    doc.editado = Date.now(); guardar(); clearTimeout(reloj);
    reloj = setTimeout(() => { pintar(); const o = $('lista').selectedOptions[0]; if (o) o.textContent = nombre(doc); }, 150);
  }
  CAMPOS.forEach((k) => $(k).addEventListener('input', () => { doc[k] = $(k).value; cambio(); }));
  Object.keys(EMISOR).forEach((k) => $(k).addEventListener('input', () => { E()[k] = $(k).value; cambio(); }));
  $('conIva').addEventListener('change', () => { doc.conIva = $('conIva').checked; $('campoIva').hidden = !doc.conIva; cambio(); });
  document.querySelectorAll('[data-estilo]').forEach((b) => b.addEventListener('click', () => { doc.estilo = b.dataset.estilo; marcarEstilo(); cambio(); }));
  document.querySelectorAll('[data-tipo]').forEach((b) => b.addEventListener('click', () => abrir(b.dataset.tipo)));
  $('anadir').addEventListener('click', () => { doc.lineas.push(lineaVacia()); pintarLineas(true); cambio(); });
  $('lista').addEventListener('change', () => abrir(doc.tipo, $('lista').value));
  const sumar = (d) => { datos.docs.push(d); abrir(d.tipo, d.id); };
  $('nuevo').addEventListener('click', () => sumar(crear(doc.tipo, { estilo: doc.estilo, moneda: doc.moneda, conIva: doc.conIva, iva: doc.iva, pago: doc.pago, condiciones: doc.condiciones })));
  const copia = (extra) => ({ ...JSON.parse(JSON.stringify(doc)), id: id(), fecha: hoy(), editado: Date.now(), ...extra });
  $('duplicar').addEventListener('click', () => sumar(copia({ numero: doc.tipo === 'documento' ? '' : siguiente(doc.tipo) })));
  $('aFactura').addEventListener('click', () => sumar(copia({ tipo: 'factura', numero: siguiente('factura'), dias: 30, referencia: `Presupuesto ${doc.numero}` })));
  $('borrar').addEventListener('click', (ev) => {
    const b = ev.currentTarget, quien = doc.id;
    if (b.dataset.seguro !== quien) { b.dataset.seguro = quien; b.textContent = '¿Seguro? Pulsa otra vez'; setTimeout(() => { b.dataset.seguro = ''; b.textContent = 'Borrar'; }, 3000); return; }
    b.dataset.seguro = ''; b.textContent = 'Borrar'; datos.docs = datos.docs.filter((d) => d !== doc); abrir(doc.tipo);
  });

  $('exportar').addEventListener('click', () => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 1)], { type: 'application/json' }));
    a.download = `ivaldi-copia-${hoy()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $('importar').addEventListener('click', () => $('archivo').click());
  $('archivo').addEventListener('change', async () => {
    const f = $('archivo').files[0]; $('archivo').value = ''; if (!f) return;
    try {
      const v = JSON.parse(await f.text()); if (!v || !Array.isArray(v.docs)) throw 0;
      const vacio = (d) => !d.cNombre && !d.cuerpo && (d.tipo !== 'documento' || !d.asunto) && d.lineas.every((l) => !l.concepto && !num(l.precio));
      const mios = new Map(datos.docs.filter((d) => !vacio(d)).map((d) => [d.id, d])); let n = 0;
      v.docs.forEach((d) => { if (!d || !d.id || !TITULO[d.tipo]) return; const x = mios.get(d.id); if (!x || d.editado > x.editado) {
        mios.set(d.id, { ...crear(d.tipo), ...d, estilo: d.estilo === 'verde' ? 'verde' : 'blanco', lineas: Array.isArray(d.lineas) && d.lineas.length ? d.lineas : [lineaVacia()] }); n++; } });
      datos.docs = [...mios.values()];
      Object.keys(EMISOR).forEach((k) => { if (v.emisor && v.emisor[k] && (!E()[k] || E()[k] === EMISOR[k])) E()[k] = String(v.emisor[k]); });
      abrir(doc.tipo); avisar(`Copia abierta: ${n} documentos añadidos o actualizados.`);
    } catch { avisar('Ese archivo no es una copia de esta herramienta.'); }
  });
  $('alternar').addEventListener('click', () => { const v = document.body.classList.toggle('viendo'); $('alternar').textContent = v ? 'Editar' : 'Ver hoja'; scrollTo(0, 0); escalar(); });
  $('pdf').addEventListener('click', async () => { clearTimeout(reloj); pintar(); await Promise.all([...document.querySelectorAll('.luz')].map((i) => i.decode().catch(() => {}))); print(); });
  addEventListener('resize', escalar);

  document.querySelectorAll('[data-marca]').forEach((x) => { x.innerHTML = MARCA[x.dataset.marca]; });
  abrir(TITULO[datos.tipo] ? datos.tipo : 'presupuesto');
  Promise.all(['400', '600'].map((w) => document.fonts.load(`${w} 12px Inter`))).then(pintar, pintar);
})();
