// =====================================================================
// Percorso guidato del metodo Maleducati Finanziari
//   1. Stana le tue spese  (solo la prima volta)
//   2. Budget guidato       (ogni mese: entrate → una categoria alla volta)
//   3. Capacità di risparmio (sei soddisfatto? → abbassa spese importanti/extra)
//   4. Destina la capacità di risparmio (Accantonamenti / Risparmio)
// Usa le funzioni di app.js tramite window.MF_APP.
// I testi delle domande sono in domande.js.
// =====================================================================

(function () {
  'use strict';

  const A = () => window.MF_APP;
  const T = window.MF_TESTI;

  // ---------- Utilità del percorso ----------

  function g() { return A().ui.guida; }

  // Categorie della partita IVA: per ora fuori dal percorso guidato
  // (ci sarà un percorso a parte per chi ha la partita IVA)
  const CATEGORIE_PIVA = ['entrate-piva', 'tasse-piva', 'spese-piva'];

  // Categorie di spesa del percorso: attive, escluse Accantonamenti, Risparmio e partita IVA
  function categorieSpesa() {
    const out = [];
    A().GRUPPI.forEach(gr => {
      if (gr.id === 'risparmio') return;
      A().categorieDi('spesa', gr.id).filter(c => c.attiva && CATEGORIE_PIVA.indexOf(c.id) < 0).forEach(c => out.push(c));
    });
    return out;
  }
  function categorieEntrata() { return A().categorieDi('entrata').filter(c => c.attiva && CATEGORIE_PIVA.indexOf(c.id) < 0); }

  // ---------- Stana le tue spese: domande e risposte ----------

  // Categorie di Stana: quelle del percorso, tolte quelle che non sono spese di tutti i mesi
  function categorieStana() {
    return categorieSpesa().filter(c => window.MF_STANA_ESCLUSE.indexOf(c.id) < 0);
  }

  // Le entrate si stanano solo se c'è almeno un dipendente
  // (chi ha la partita IVA calcolerà le sue entrate in un percorso a parte)
  function conEntrateStana() {
    const p = A().dati().profilo;
    return !!(p && p.lavori && p.lavori.indexOf('dipendente') >= 0);
  }

  // Entrate di Stana: lo stipendio del partner solo se sono dipendenti tutti e due
  function categorieStanaEntrate() {
    const p = A().dati().profilo;
    const dipendenti = p.lavori.filter(x => x === 'dipendente').length;
    const ids = ['stipendio1'].concat(dipendenti >= 2 ? ['stipendio2'] : [], ['buoni-pasto', 'regali-famiglia', 'rimborsi', 'affitti']);
    return ids.map(id => A().categoria(id)).filter(c => c && c.attiva);
  }

  // Altre entrate di ogni mese create in Stana: [{ cat, importo }]
  function altreEntrateStana() {
    const ris = risposteStana();
    return A().dati().categorie
      .filter(c => c.tipo === 'entrata' && c.personalizzata && c.attiva && ris[c.id + '.principale'] > 0)
      .map(c => ({ cat: c, importo: ris[c.id + '.principale'] }));
  }

  function risposteStana() { return (A().dati().stana || {}).risposte || {}; }

  // Domande di Stana di una categoria (senza quelle sulla carta, per chi non la usa)
  function domandeStana(cat) {
    let def = cat.tipo === 'entrata'
      ? (window.MF_STANA_ENTRATE[cat.id] || window.MF_STANA_ENTRATA_GENERICA(cat.nome))
      : (window.MF_STANA[cat.id] || window.MF_STANA_GENERICA(cat.nome));
    // Coppia con un dipendente e una partita IVA: lo stipendio è di chi è dipendente
    const p = A().dati().profilo;
    if (cat.id === 'stipendio1' && p && p.lavoro === 'misto') def = { voci: def.voci.map(v => v.domandaMisto ? Object.assign({}, v, { domanda: v.domandaMisto }) : v) };
    const usaCarta = A().dati().impostazioni.usaCarta;
    return { intro: def.intro, voci: def.voci.filter(v => !v.soloCarta || usaCarta) };
  }

  // Una domanda va mostrata? Dipende dalla risposta alla domanda indicata in "se"
  // (a catena: se è nascosta la domanda da cui dipende, è nascosta anche questa)
  function domandaVisibile(voci, voce, risposta) {
    if (!voce.se) return true;
    const [id, valore] = voce.se.split('=');
    const madre = voci.find(v => v.id === id);
    if (!madre || !domandaVisibile(voci, madre, risposta)) return false;
    const r = risposta(id);
    if (valore) return r === valore;
    return madre.tipo === 'sino' ? r === 'si' : !!r;
  }

  // Spese mensili trovate in Stana per una categoria:
  // [{ id, descrizione, importo, ogni (1 o 2 mesi), mensile, variabile }]
  function vociStana(cat) {
    const ris = risposteStana();
    const { voci } = domandeStana(cat);
    const risposta = id => ris[cat.id + '.' + id];
    return voci.filter(v => v.tipo === 'importo' && domandaVisibile(voci, v, risposta))
      .map(v => {
        const importo = ris[cat.id + '.' + v.id];
        const ogni = v.frequenza && ris[cat.id + '.' + v.id + '.ogni'] === 2 ? 2 : 1;
        return { id: v.id, descrizione: v.descrizione, importo, ogni, mensile: importo / ogni, variabile: !!v.variabile };
      })
      .filter(v => typeof v.importo === 'number' && v.importo > 0);
  }

  function totaleStana(cat) {
    const v = vociStana(cat);
    return v.length ? v.reduce((t, x) => t + x.mensile, 0) : null;
  }

  // Domande del budget guidato per una categoria.
  // Se Stana ha trovato delle spese mensili, le domande sono proprio quelle voci;
  // altrimenti si usano le domande del budget (domande.js)
  function domandeDi(cat) {
    const usaCarta = A().dati().impostazioni.usaCarta;
    if (cat.tipo === 'spesa') {
      const vs = vociStana(cat);
      if (vs.length) return vs.map(v => ({ id: v.id, descrizione: v.descrizione, domanda: v.descrizione, variabile: v.variabile, stana: v }));
    }
    const lista = window.MF_DOMANDE[cat.id] || window.MF_DOMANDA_GENERICA(cat.nome, cat.tipo);
    return lista.filter(v => !v.soloCarta || usaCarta);
  }

  // Chiavi delle righe che il percorso gestisce in una categoria (domande + altre spese)
  function chiaviGestite(cat) {
    return domandeDi(cat).map(v => cat.id + '.' + v.id).concat([cat.id + '.extra']);
  }

  function previste(mese, catId) {
    return A().dati().movimenti.filter(m => m.fase === 'previsto' && m.categoriaId === catId && A().meseDi(m.data) === mese);
  }

  // Calcola la capacità di risparmio prevista di un mese
  function capacita(mese) {
    const r = A().calcolaRiepilogo(mese);
    const spese = r.speseTot.previsto - r.gruppi.risparmio.previsto;
    return { entrate: r.entrateTot.previsto, spese, valore: r.entrateTot.previsto - spese, r };
  }

  // Suggerimento per una domanda: addebito carta, mese scorso o cifra di "Stana"
  function suggerimento(cat, voce) {
    const mese = g().mese;
    const prec = A().spostaMese(mese, -1);
    const chiave = cat.id + '.' + voce.id;
    if (cat.id === 'debiti' && voce.id === 'carta') {
      const r = A().calcolaRiepilogo(prec);
      const v = r.cartaEffettivo || r.cartaPrevisto;
      if (v) return { valore: v, nota: 'spese con la carta di ' + A().nomeMese(prec).toLowerCase() };
    }
    const scorso = A().dati().movimenti.find(m => m.fase === 'previsto' && m.voce === chiave && A().meseDi(m.data) === prec);
    if (scorso) return { valore: scorso.importo, nota: 'come il mese scorso' };
    // Le bollette che arrivano ogni due mesi non si propongono: dipende se arriva questo mese
    if (voce.stana && voce.stana.ogni === 1) return { valore: voce.stana.importo, nota: 'da Stana le tue spese' };
    if (cat.tipo === 'entrata') {
      const v = vociStana(cat).find(x => x.id === voce.id);
      if (v) return { valore: v.importo, nota: 'da Stana le tue spese' };
    }
    return null;
  }

  // Importo da mostrare in un campo: 700 → "700", 180.4 → "180,40"
  function numeroInput(v) {
    if (v == null || v === '') return '';
    const n = Math.round(v * 100) / 100;
    return (Number.isInteger(n) ? String(n) : n.toFixed(2)).replace('.', ',');
  }

  // ---------- Struttura comune delle schermate ----------

  function cornice(titolo, passo, totale, corpo, piede) {
    const esc = A().esc;
    const perc = totale ? Math.round(passo / totale * 100) : 0;
    return `
      <div class="guida">
        <header class="guida-testa"><div class="contenitore">
          <div class="guida-riga">
            <div><div class="marchio">${esc(titolo)}</div>
              ${totale ? `<div class="guida-passo">Passo ${passo} di ${totale}</div>` : ''}</div>
            <button type="button" class="btn btn-piccolo guida-esci" data-g="esci">✕ Esci</button>
          </div>
          ${totale ? `<div class="guida-barra"><span style="width:${perc}%"></span></div>` : ''}
        </div></header>
        <main class="contenitore guida-corpo">${corpo}</main>
        ${piede ? `<div class="guida-piede"><div class="contenitore fila-pulsanti">${piede}</div></div>` : ''}
      </div>`;
  }

  function errore(testo) {
    const e = document.getElementById('errore-guida');
    if (e) { e.textContent = testo; e.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }

  // =====================================================================
  // STANA LE TUE SPESE
  // =====================================================================

  // Passi di Stana: una schermata per ogni categoria di spesa,
  // poi (solo se c'è almeno un dipendente) una schermata con tutte le entrate
  function passiStana() {
    const passi = categorieStana().map(c => ({ tipo: 'spese', cats: [c] }));
    if (conEntrateStana()) passi.push({ tipo: 'entrate', cats: categorieStanaEntrate() });
    return passi;
  }

  function passoStanaCorrente() {
    const passi = passiStana();
    const p = g().passo;
    return p >= 1 && p <= passi.length ? passi[p - 1] : null;
  }

  // Blocchi di domande di una categoria (le chiavi sono "categoria.voce")
  function htmlBlocchiStana(c) {
    const esc = A().esc;
    const { voci } = domandeStana(c);
    const ris = risposteStana();
    const risposta = id => ris[c.id + '.' + id];
    const pillole = (nome, opzioni, scelto) => `<div class="sino">${opzioni.map(o =>
      `<label><input type="radio" name="${esc(nome)}" value="${esc(String(o.v))}" ${String(scelto) === String(o.v) ? 'checked' : ''}><span>${esc(o.t)}</span></label>`).join('')}</div>`;
    return voci.map(v => {
      const chiave = c.id + '.' + v.id;
      const nascosta = !domandaVisibile(voci, v, risposta);
      const apri = `<div class="domanda" data-stana-blocco="${esc(chiave)}" ${nascosta ? 'hidden' : ''}>`;
      const aiuto = v.aiuto ? `<div class="aiuto">${esc(v.aiuto)}</div>` : '';
      if (v.tipo === 'sino' || v.tipo === 'scelta') {
        const opzioni = v.tipo === 'sino' ? [{ v: 'si', t: 'Sì' }, { v: 'no', t: 'No' }] : v.opzioni;
        return `${apri}<div class="campo"><span>${esc(v.domanda)}</span>${pillole('sn-' + chiave, opzioni, risposta(v.id))}${aiuto}</div></div>`;
      }
      const frequenza = v.frequenza ? `<div class="campo"><span>${esc(v.frequenza)}</span>
        ${pillole('ogni-' + chiave, [{ v: 1, t: 'Ogni mese' }, { v: 2, t: 'Ogni due mesi' }], ris[chiave + '.ogni'] || 1)}</div>` : '';
      return `${apri}${frequenza}<label class="campo"><span>${esc(v.domanda)}</span>
        <input inputmode="decimal" autocomplete="off" placeholder="€" data-stana-voce="${esc(chiave)}" value="${esc(numeroInput(risposta(v.id)))}">${aiuto}</label></div>`;
    }).join('');
  }

  // Riga di un'altra entrata (nome + cifra): diventa una categoria di entrata nuova
  function htmlRigaAltraEntrata(cat, importo) {
    const esc = A().esc;
    return `<div class="riga-extra" data-altra-entrata data-cat="${esc(cat ? cat.id : '')}">
      <input class="descr" placeholder="Che entrata?" maxlength="40" value="${esc(cat ? cat.nome : '')}">
      <input class="imp" inputmode="decimal" placeholder="€" value="${esc(numeroInput(importo))}">
      <button type="button" class="btn-icona" data-g="togli-altra" aria-label="Togli">✕</button>
    </div>`;
  }

  // Schermata delle entrate di ogni mese
  function htmlEntrateStana(cats) {
    const esc = A().esc;
    const ris = risposteStana();
    const altre = altreEntrateStana();
    const si = ris['altre-entrate.si'] || (altre.length ? 'si' : undefined);
    return `
      <div class="guida-cat"><span class="ico-cat grande">💵</span>
        <div><h2>Le tue entrate</h2><p class="tenue piccolo" style="margin:0">${T.stanaEntrateIntro}</p></div></div>
      ${cats.map(c => `<section class="scheda">${htmlBlocchiStana(c)}</section>`).join('')}
      <section class="scheda">
        <div class="domanda"><div class="campo"><span>${esc(T.stanaAltreEntrate)}</span>
          <div class="sino">${[{ v: 'si', t: 'Sì' }, { v: 'no', t: 'No' }].map(o =>
            `<label><input type="radio" name="sn-altre-entrate.si" value="${o.v}" ${si === o.v ? 'checked' : ''}><span>${o.t}</span></label>`).join('')}</div></div></div>
        <div class="domanda" data-stana-blocco="altre-entrate.righe" ${si === 'si' ? '' : 'hidden'}>
          <div class="aiuto" style="margin-bottom:10px">${esc(T.stanaAltreEntrateAiuto)}</div>
          <div id="righe-altre">${(altre.length ? altre : [null]).map(a => htmlRigaAltraEntrata(a && a.cat, a && a.importo)).join('')}</div>
          <button type="button" class="btn btn-tenue btn-piccolo" data-g="aggiungi-altra">+ Aggiungi un'altra entrata</button>
        </div>
      </section>`;
  }

  function renderStana() {
    const esc = A().esc, euro = A().euro;
    const passi = passiStana();
    const totale = passi.length + 1;
    const p = g().passo;

    if (p === 0) {
      const intro = T.stanaIntro.concat(conEntrateStana() ? [T.stanaIntroEntrate] : []);
      return cornice('Stana le tue spese', 0, 0, `
        <div class="guida-eroe"><span class="guida-ico">🔎</span><h1>Stana le tue spese</h1></div>
        ${intro.map(t => `<p>${t}</p>`).join('')}`,
        `<button type="button" class="btn btn-primario" style="flex:1" data-g="avanti">Iniziamo</button>`);
    }

    const piede = `<button type="button" class="btn btn-tenue" data-g="indietro">Indietro</button>
       <button type="button" class="btn btn-primario" style="flex:1" data-g="avanti">Avanti</button>`;

    if (p <= passi.length) {
      const passo = passi[p - 1];
      if (passo.tipo === 'entrate') {
        return cornice('Stana le tue spese', p, totale, `
          ${htmlEntrateStana(passo.cats)}
          <div class="guida-totale">Entrate al mese: <strong id="totale-stana">–</strong></div>
          <div class="errore" id="errore-guida"></div>`, piede);
      }
      const c = passo.cats[0];
      const { intro } = domandeStana(c);
      return cornice('Stana le tue spese', p, totale, `
        <div class="guida-cat"><span class="ico-cat grande">${esc(c.icona)}</span>
          <div><h2>${esc(c.nome)}</h2>${c.descrizione ? `<p class="tenue piccolo" style="margin:0">${esc(c.descrizione)}</p>` : ''}</div></div>
        ${intro ? `<div class="spiegazione">${esc(intro)}</div>` : ''}
        ${htmlBlocchiStana(c)}
        <div class="guida-totale">Totale al mese: <strong id="totale-stana">–</strong></div>
        <div class="errore" id="errore-guida"></div>`, piede);
    }

    // Riepilogo finale: la fotografia delle spese (e delle entrate) di ogni mese
    const cats = categorieStana();
    let righe = '', totaleMese = 0;
    A().GRUPPI.forEach(gr => {
      if (gr.id === 'risparmio') return;
      const cs = cats.filter(c => c.gruppo === gr.id);
      if (!cs.length) return;
      const tg = cs.reduce((t, c) => t + (totaleStana(c) || 0), 0);
      totaleMese += tg;
      righe += `<tr class="gruppo"><td>${esc(gr.nome)}</td><td>${euro(tg)}</td></tr>`;
      cs.forEach(c => {
        const t = totaleStana(c);
        righe += `<tr><td><span class="nome-cat"><span>${esc(c.icona)}</span>${esc(c.nome)}</span></td><td>${t == null ? '<span class="tenue">–</span>' : euro(t)}</td></tr>`;
      });
    });
    let entrate = '';
    if (conEntrateStana()) {
      const ce = categorieStanaEntrate().concat(altreEntrateStana().map(a => a.cat));
      const te = ce.reduce((t, c) => t + (totaleStana(c) || 0), 0);
      const righeE = ce.map(c => {
        const t = totaleStana(c);
        return `<tr><td><span class="nome-cat"><span>${esc(c.icona)}</span>${esc(c.nome)}</span></td><td>${t == null ? '<span class="tenue">–</span>' : euro(t)}</td></tr>`;
      }).join('');
      entrate = `
        <div class="cifra evidenza" style="margin:18px 0 14px"><div class="etichetta">${T.stanaEtichettaEntrate}</div><div class="valore">${euro(te)}</div></div>
        <section class="scheda"><table class="tabella"><thead><tr><th>Entrata</th><th>Al mese</th></tr></thead><tbody>${righeE}</tbody></table></section>`;
    }
    return cornice('Stana le tue spese', totale, totale, `
      <div class="guida-eroe"><span class="guida-ico">📸</span><h1>La tua fotografia</h1></div>
      <p>${conEntrateStana() ? T.stanaFineEntrate : T.stanaFine}</p>
      <div class="cifra evidenza" style="margin-bottom:14px"><div class="etichetta">${T.stanaEtichettaSpese}</div><div class="valore">${euro(totaleMese)}</div></div>
      <section class="scheda"><table class="tabella"><thead><tr><th>Categoria</th><th>Al mese</th></tr></thead><tbody>${righe}</tbody></table></section>
      ${entrate}
      <div class="spiegazione" style="margin-top:16px">${T.stanaMesePerMese}</div>`,
      `<button type="button" class="btn btn-tenue" data-g="indietro">Indietro</button>
       <button type="button" class="btn btn-primario" style="flex:1" data-g="vai-budget">Costruisci il tuo budget</button>`);
  }

  // Risposta Sì/No o scelta letta dalla schermata
  function rispostaSchermo(cat, id) {
    const el = document.querySelector('input[name="' + CSS.escape('sn-' + cat.id + '.' + id) + '"]:checked');
    return el ? el.value : undefined;
  }

  function rispostaOgni(cat, id) {
    const el = document.querySelector('input[name="' + CSS.escape('ogni-' + cat.id + '.' + id) + '"]:checked');
    return el ? Number(el.value) : 1;
  }

  // Mostra o nasconde le domande in base alle risposte e aggiorna il totale del mese
  function aggiornaStana() {
    const passo = passoStanaCorrente();
    if (!passo) return;
    let totale = 0, qualcosa = false;
    const somma = n => { if (isFinite(n) && n > 0) { totale += n; qualcosa = true; } };
    passo.cats.forEach(c => {
      const { voci } = domandeStana(c);
      const risposta = id => rispostaSchermo(c, id);
      voci.forEach(v => {
        const chiave = c.id + '.' + v.id;
        const blocco = document.querySelector('[data-stana-blocco="' + CSS.escape(chiave) + '"]');
        const visibile = domandaVisibile(voci, v, risposta);
        if (blocco) blocco.hidden = !visibile;
        if (!visibile || v.tipo !== 'importo') return;
        const inp = document.querySelector('[data-stana-voce="' + CSS.escape(chiave) + '"]');
        const n = inp && inp.value.trim() ? A().leggiImporto(inp.value) : NaN;
        somma(n / (v.frequenza && rispostaOgni(c, v.id) === 2 ? 2 : 1));
      });
    });
    if (passo.tipo === 'entrate') {
      const si = document.querySelector('input[name="sn-altre-entrate.si"]:checked');
      const aperte = !!(si && si.value === 'si');
      const blocco = document.querySelector('[data-stana-blocco="altre-entrate.righe"]');
      if (blocco) blocco.hidden = !aperte;
      if (aperte) document.querySelectorAll('[data-altra-entrata] .imp').forEach(inp => {
        if (inp.value.trim()) somma(A().leggiImporto(inp.value));
      });
    }
    const out = document.getElementById('totale-stana');
    if (out) out.textContent = qualcosa ? A().euro(totale) : '–';
  }

  // Legge le risposte di una categoria dalla schermata
  function leggiRisposteCategoria(c, nuove) {
    const { voci } = domandeStana(c);
    let ok = true;
    voci.forEach(v => {
      const chiave = c.id + '.' + v.id;
      if (v.tipo === 'importo') {
        const inp = document.querySelector('[data-stana-voce="' + CSS.escape(chiave) + '"]');
        const t = inp ? inp.value.trim() : '';
        if (t) {
          const n = A().leggiImporto(t);
          if (!isFinite(n) || n < 0) ok = false;
          else nuove[chiave] = Math.round(n * 100) / 100;
        }
        if (v.frequenza) nuove[chiave + '.ogni'] = rispostaOgni(c, v.id);
      } else {
        const r = rispostaSchermo(c, v.id);
        if (r !== undefined) nuove[chiave] = r;
      }
    });
    return ok;
  }

  function salvaStana() {
    const passo = passoStanaCorrente();
    if (!passo) return true;
    const d = A().dati();
    const nuove = {};
    let ok = true;
    passo.cats.forEach(c => { if (!leggiRisposteCategoria(c, nuove)) ok = false; });
    if (!ok) { errore('Controlla gli importi: scrivi solo numeri, per esempio 320 o 45,90'); return false; }

    // Altre entrate: ogni riga con nome e cifra diventa (o aggiorna) una categoria di entrata
    const ids = passo.cats.map(c => c.id);
    let altre = null;
    if (passo.tipo === 'entrate') {
      const si = document.querySelector('input[name="sn-altre-entrate.si"]:checked');
      if (si) nuove['altre-entrate.si'] = si.value;
      altre = [];
      if (si && si.value === 'si') {
        let senzaNome = false;
        document.querySelectorAll('[data-altra-entrata]').forEach(r => {
          const nome = r.querySelector('.descr').value.trim();
          const t = r.querySelector('.imp').value.trim();
          if (!t) return;
          const n = A().leggiImporto(t);
          if (!isFinite(n) || n < 0) { ok = false; return; }
          if (!nome) { senzaNome = true; return; }
          altre.push({ nome, catId: r.dataset.cat, importo: Math.round(n * 100) / 100 });
        });
        if (!ok) { errore('Controlla gli importi: scrivi solo numeri, per esempio 320 o 45,90'); return false; }
        if (senzaNome) { errore('Scrivi che entrata è, per ogni cifra che hai inserito.'); return false; }
      }
      ids.push('altre-entrate');
    }

    d.stana = d.stana || { risposte: {} };
    d.stana.risposte = d.stana.risposte || {};
    // Si riscrivono tutte le risposte delle categorie di questa schermata
    Object.keys(d.stana.risposte).forEach(k => { if (ids.indexOf(k.split('.')[0]) >= 0) delete d.stana.risposte[k]; });
    Object.assign(d.stana.risposte, nuove);

    if (altre) {
      // Si tolgono le cifre delle altre entrate di prima, poi si scrivono quelle nuove
      altreEntrateStana().forEach(a => { delete d.stana.risposte[a.cat.id + '.principale']; });
      const norm = s => s.toLowerCase().replace(/\s+/g, ' ').trim();
      altre.forEach(a => {
        let cat = (a.catId && d.categorie.find(c => c.id === a.catId)) ||
          d.categorie.find(c => c.tipo === 'entrata' && c.personalizzata && norm(c.nome) === norm(a.nome));
        if (cat) { cat.nome = a.nome; cat.attiva = true; }
        else {
          cat = { id: 'mia-' + A().nuovoId(), tipo: 'entrata', nome: a.nome, icona: '💵', descrizione: '', attiva: true, personalizzata: true };
          d.categorie.push(cat);
        }
        d.stana.risposte[cat.id + '.principale'] = a.importo;
      });
    }
    A().salva();
    return true;
  }

  // =====================================================================
  // BUDGET GUIDATO
  // =====================================================================

  function passiBudget() {
    return ['intro', 'entrate'].concat(categorieSpesa().map(c => c.id), ['capacita']);
  }

  function htmlDomande(cat) {
    const esc = A().esc;
    const mese = g().mese;
    const usaCarta = A().dati().impostazioni.usaCarta;
    const domande = domandeDi(cat);
    const movs = previste(mese, cat.id);
    return domande.map(v => {
      const chiave = cat.id + '.' + v.id;
      const m = movs.find(x => x.voce === chiave);
      const s = m ? null : suggerimento(cat, v);
      const bimestrale = v.stana && v.stana.ogni === 2
        ? 'Ti arriva ogni due mesi, di solito ' + A().euro(v.stana.importo) + ': se arriva questo mese scrivi l\'importo, altrimenti lascia vuoto.' : '';
      const valore = m ? m.importo : (s ? s.valore : '');
      // La spunta "con la carta" solo sulle spese variabili (le fisse si pagano quasi sempre dal conto)
      const cartaOk = usaCarta && cat.tipo === 'spesa' && (v.variabile || (m && m.carta));
      return `<div class="domanda">
        <label class="campo"><span>${esc(v.domanda)}</span>
          <input inputmode="decimal" autocomplete="off" placeholder="€" data-voce="${esc(chiave)}" data-descr="${esc(v.descrizione)}" value="${esc(numeroInput(valore))}">
          ${s ? `<div class="aiuto">✨ Suggerito: ${esc(s.nota)}</div>` : ''}
          ${v.aiuto ? `<div class="aiuto">${esc(v.aiuto)}</div>` : ''}
          ${bimestrale ? `<div class="aiuto">${esc(bimestrale)}</div>` : ''}
        </label>
        ${cartaOk ? `<label class="spunta"><input type="checkbox" data-carta-voce="${esc(chiave)}" ${m && m.carta ? 'checked' : ''}> la pagherò con la carta di credito</label>` : ''}
      </div>`;
    }).join('');
  }

  function htmlRigaExtra(m, usaCarta) {
    const esc = A().esc;
    return `<div class="riga-extra" data-extra>
      <input class="descr" placeholder="Cosa?" maxlength="80" value="${esc(m ? m.descrizione : '')}">
      <input class="imp" inputmode="decimal" placeholder="€" value="${esc(m ? numeroInput(m.importo) : '')}">
      <button type="button" class="btn-icona" data-g="togli-extra" aria-label="Togli">✕</button>
      ${usaCarta ? `<label class="spunta"><input type="checkbox" class="carta" ${m && m.carta ? 'checked' : ''}> con la carta</label>` : ''}
    </div>`;
  }

  function htmlSuggerimenti(cat) {
    const euro = A().euro;
    const mese = g().mese;
    const prec = A().spostaMese(mese, -1);
    const r = A().calcolaRiepilogo(prec).spese[cat.id];
    const note = [];
    if (r && (r.previsto || r.effettivo)) note.push(`A ${A().nomeMese(prec).toLowerCase()} avevi previsto <strong>${euro(r.previsto)}</strong> e speso <strong>${euro(r.effettivo)}</strong>.`);
    const st = totaleStana(cat);
    if (st != null) note.push(`In <em>Stana le tue spese</em> hai indicato che di solito spendi <strong>${euro(st)}</strong> al mese in questa categoria. ${T.budgetDaStana}`);
    return note.length ? `<div class="spiegazione">${note.join('<br>')}</div>` : '';
  }

  function renderBudget() {
    const esc = A().esc, euro = A().euro;
    const passi = passiBudget();
    const p = g().passo;
    const nome = passi[p];
    const totale = passi.length - 1;
    const mese = g().mese;
    const titolo = 'Budget di ' + (mese ? A().nomeMese(mese).toLowerCase() : '…');
    const piedeStd = `<button type="button" class="btn btn-tenue" data-g="indietro">Indietro</button>
      <button type="button" class="btn btn-primario" style="flex:1" data-g="avanti">Avanti</button>`;

    if (nome === 'intro') {
      const ora = A().meseDi(A().oggiISO());
      const scelte = [ora, A().spostaMese(ora, 1)];
      return cornice('Il tuo budget', 0, 0, `
        <div class="guida-eroe"><span class="guida-ico">🧭</span><h1>Costruiamo il tuo budget</h1></div>
        ${T.budgetIntro.map(t => `<p>${t}</p>`).join('')}
        <h3 style="margin:18px 0 8px">Per quale mese?</h3>
        <div class="scelta-grande">
          ${scelte.map(m => `<button type="button" data-g="mese" data-mese="${m}" class="${mese === m ? 'scelto' : ''}"><span class="ico">📅</span><span><strong>${esc(A().nomeMese(m))}</strong><span class="tenue piccolo">${m === ora ? 'il mese in corso' : 'il mese in arrivo'}</span></span></button>`).join('')}
        </div>`,
        `<button type="button" class="btn btn-primario" style="flex:1" data-g="avanti" ${mese ? '' : 'disabled'}>Iniziamo</button>`);
    }

    if (nome === 'entrate') {
      const cats = categorieEntrata();
      return cornice(titolo, p, totale, `
        <div class="guida-cat"><span class="ico-cat grande">💵</span><div><h2>Le tue entrate</h2>
          <p class="tenue piccolo" style="margin:0">Scrivi i soldi che ti arriveranno questo mese. Se una voce non ti riguarda, lasciala vuota.</p></div></div>
        ${cats.some(c => totaleStana(c) != null) ? `<div class="spiegazione">${T.budgetEntrateDaStana}</div>` : ''}
        ${cats.map(c => `<section class="scheda">${htmlAltrePreviste(c)}${htmlDomande(c)}</section>`).join('')}
        ${A().dati().impostazioni.usaCarta ? '<div class="spiegazione">💳 L\'entrata <strong>Carta Di Credito</strong> non va scritta: si calcolerà da sola dalle spese che pianificherai con la carta.</div>' : ''}
        <div class="errore" id="errore-guida"></div>`, piedeStd);
    }

    if (nome === 'capacita') return renderCapacita();

    // Una categoria di spesa
    const c = A().categoria(nome);
    const gruppo = A().GRUPPI.find(x => x.id === c.gruppo);
    const usaCarta = A().dati().impostazioni.usaCarta;
    const extra = previste(mese, c.id).filter(m => m.voce === c.id + '.extra');
    return cornice(titolo, p, totale, `
      <div class="guida-gruppo">${esc(gruppo ? gruppo.nome : '')}</div>
      <div class="guida-cat"><span class="ico-cat grande">${esc(c.icona)}</span>
        <div><h2>${esc(c.nome)}</h2>${c.descrizione ? `<p class="tenue piccolo" style="margin:0">${esc(c.descrizione)}</p>` : ''}</div></div>
      ${htmlSuggerimenti(c)}
      ${htmlAltrePreviste(c)}
      ${htmlDomande(c)}
      <div class="domanda">
        <div class="campo"><span>${esc(T.altreSpese)}</span></div>
        <div id="righe-extra">${extra.map(m => htmlRigaExtra(m, usaCarta)).join('')}</div>
        <button type="button" class="btn btn-tenue btn-piccolo" data-g="aggiungi-extra">+ Aggiungi un'altra spesa</button>
      </div>
      <div class="guida-totale">Totale ${esc(c.nome)}: <strong id="totale-cat">–</strong></div>
      <div class="errore" id="errore-guida"></div>`, piedeStd);
  }

  // Movimenti previsti già presenti, inseriti a mano (non dal percorso)
  function htmlAltrePreviste(c) {
    const esc = A().esc, euro = A().euro;
    const gestite = chiaviGestite(c);
    const altri = previste(g().mese, c.id).filter(m => gestite.indexOf(m.voce) < 0);
    if (!altri.length) return '';
    return `<div class="gia-inserite"><div class="piccolo"><strong>Già nel tuo budget:</strong></div>
      ${altri.map(m => `<div class="riga-gia"><span>${esc(m.descrizione || c.nome)} · ${esc(A().dataBreve(m.data))}${m.carta ? ' · 💳' : ''}</span><strong>${euro(m.importo)}</strong></div>`).join('')}
      <div class="tenue piccolo">Le modifichi dalla sezione Movimenti.</div></div>`;
  }

  // Legge le risposte della schermata e aggiorna i movimenti previsti
  function salvaBudget() {
    const passi = passiBudget();
    const nome = passi[g().passo];
    if (nome === 'intro' || nome === 'capacita') return true;
    const d = A().dati();
    const mese = g().mese;
    const tipo = nome === 'entrate' ? 'entrata' : 'spesa';

    // Controllo degli importi
    let ok = true;
    const leggi = t => { t = String(t || '').trim(); if (!t) return 0; const n = A().leggiImporto(t); if (!isFinite(n) || n < 0) { ok = false; return 0; } return Math.round(n * 100) / 100; };

    const risposte = [];
    document.querySelectorAll('[data-voce]').forEach(inp => {
      const carta = document.querySelector('[data-carta-voce="' + CSS.escape(inp.dataset.voce) + '"]');
      risposte.push({ voce: inp.dataset.voce, descr: inp.dataset.descr, importo: leggi(inp.value), carta: !!(carta && carta.checked) });
    });
    const extra = [];
    document.querySelectorAll('[data-extra]').forEach(r => {
      const importo = leggi(r.querySelector('.imp').value);
      const cb = r.querySelector('.carta');
      if (importo > 0) extra.push({ descr: r.querySelector('.descr').value.trim(), importo, carta: !!(cb && cb.checked) });
    });
    if (!ok) { errore('Controlla gli importi: scrivi solo numeri, per esempio 320 o 45,90'); return false; }

    // Risposte alle domande: crea, aggiorna o toglie la riga corrispondente
    risposte.forEach(rsp => {
      const catId = rsp.voce.split('.')[0];
      const esistente = d.movimenti.find(m => m.fase === 'previsto' && m.voce === rsp.voce && A().meseDi(m.data) === mese);
      if (rsp.importo > 0) {
        if (esistente) Object.assign(esistente, { importo: rsp.importo, carta: rsp.carta });
        else d.movimenti.push({ id: A().nuovoId(), creato: Date.now(), tipo, fase: 'previsto', carta: rsp.carta, data: mese + '-01', importo: rsp.importo, descrizione: rsp.descr, categoriaId: catId, voce: rsp.voce });
      } else if (esistente) {
        d.movimenti = d.movimenti.filter(m => m !== esistente);
      }
    });

    // Altre spese della categoria: si riscrivono da capo
    if (tipo === 'spesa') {
      const chiave = nome + '.extra';
      const vecchie = d.movimenti.filter(m => m.fase === 'previsto' && m.voce === chiave && A().meseDi(m.data) === mese);
      d.movimenti = d.movimenti.filter(m => vecchie.indexOf(m) < 0);
      extra.forEach((x, i) => {
        const prima = vecchie[i];
        d.movimenti.push({ id: A().nuovoId(), creato: Date.now() + i, tipo: 'spesa', fase: 'previsto', carta: x.carta, data: prima ? prima.data : mese + '-01', importo: x.importo, descrizione: x.descr, categoriaId: nome, voce: chiave });
      });
    }
    A().salva();
    return true;
  }

  // Totale della categoria mentre si scrive
  function aggiornaTotaleCategoria() {
    const out = document.getElementById('totale-cat');
    if (!out) return;
    const nome = passiBudget()[g().passo];
    const gestite = chiaviGestite(A().categoria(nome));
    let t = previste(g().mese, nome).filter(m => gestite.indexOf(m.voce) < 0).reduce((s, m) => s + m.importo, 0);
    document.querySelectorAll('[data-voce], [data-extra] .imp').forEach(inp => {
      const n = A().leggiImporto(inp.value);
      if (isFinite(n) && n > 0) t += n;
    });
    out.textContent = A().euro(t);
  }

  // =====================================================================
  // CAPACITÀ DI RISPARMIO
  // =====================================================================

  function renderCapacita() {
    const esc = A().esc, euro = A().euro;
    const mese = g().mese;
    const totale = passiBudget().length - 1;
    const titolo = 'Budget di ' + A().nomeMese(mese).toLowerCase();
    const cap = capacita(mese);
    const sotto = g().sotto;

    if (sotto === 'taglia') return renderTaglia(cap, titolo, totale);
    if (sotto === 'destina') return renderDestina(cap, titolo, totale);
    if (sotto === 'fine') {
      return cornice(titolo, totale, totale, `
        <div class="guida-eroe"><span class="guida-ico">🎉</span><h1>Fatto!</h1></div>
        <p>${T.fine}</p>`,
        `<button type="button" class="btn btn-tenue" data-g="fine-movimenti">Vai ai movimenti</button>
         <button type="button" class="btn btn-primario" style="flex:1" data-g="fine-riepilogo">Vedi il riepilogo</button>`);
    }

    const gr = cap.r.gruppi;
    const dettaglio = `<section class="scheda"><table class="tabella"><tbody>
      <tr><td>Entrate previste</td><td>${euro(cap.entrate)}</td></tr>
      ${A().GRUPPI.filter(x => x.id !== 'risparmio').map(x => `<tr><td>− ${esc(x.nome)}</td><td>${euro(gr[x.id].previsto)}</td></tr>`).join('')}
      <tr class="totale"><td>Capacità di risparmio</td><td>${euro(cap.valore)}</td></tr>
    </tbody></table></section>`;

    if (cap.valore <= 0) {
      return cornice(titolo, totale, totale, `
        <div class="guida-eroe"><span class="guida-ico">🧩</span><h1>La tua capacità di risparmio</h1></div>
        <div class="cifra" style="margin-bottom:14px"><div class="etichetta">Spese oltre le entrate</div><div class="valore negativo">${euro(-cap.valore)}</div></div>
        <p>${T.capacitaNegativa}</p>${dettaglio}`,
        `<button type="button" class="btn btn-tenue" data-g="indietro">Indietro</button>
         <button type="button" class="btn btn-primario" style="flex:1" data-g="taglia">Vediamo dove intervenire</button>`);
    }

    return cornice(titolo, totale, totale, `
      <div class="guida-eroe"><span class="guida-ico">🏠</span><h1>La tua capacità di risparmio</h1></div>
      <div class="cifra evidenza" style="margin-bottom:14px"><div class="etichetta">${esc(T.capacitaPositiva)}</div>
        <div class="valore" style="font-size:38px">${euro(cap.valore)}</div>
        <div class="sotto">${cap.entrate ? A().perc(cap.valore, cap.entrate) + ' delle tue entrate' : ''}</div></div>
      ${dettaglio}
      <h3 style="margin:6px 0 10px">${esc(T.domandaContento)}</h3>
      <div class="scelta-grande">
        <button type="button" data-g="destina"><span class="ico">😊</span><span><strong>Sì, va bene così</strong><span class="tenue piccolo">Decidiamo dove mettere questi soldi</span></span></button>
        <button type="button" data-g="taglia"><span class="ico">🔧</span><span><strong>Vorrei mettere da parte di più</strong><span class="tenue piccolo">Guardiamo insieme le spese importanti ed extra</span></span></button>
      </div>`,
      `<button type="button" class="btn btn-tenue" data-g="indietro">Indietro</button>`);
  }

  function righeTagliabili() {
    const mese = g().mese;
    return A().dati().movimenti.filter(m => m.fase === 'previsto' && m.tipo === 'spesa' && A().meseDi(m.data) === mese &&
      ['importanti', 'extra'].indexOf(A().categoria(m.categoriaId).gruppo) >= 0);
  }

  function renderTaglia(cap, titolo, totale) {
    const esc = A().esc, euro = A().euro;
    const righe = righeTagliabili();
    let html = '';
    ['importanti', 'extra'].forEach(gid => {
      const gr = A().GRUPPI.find(x => x.id === gid);
      const lista = righe.filter(m => A().categoria(m.categoriaId).gruppo === gid);
      if (!lista.length) return;
      html += `<section class="scheda"><div class="scheda-testa"><h3>${esc(gr.nome)}</h3></div>
        ${lista.map(m => {
          const c = A().categoria(m.categoriaId);
          return `<div class="riga-taglia"><span class="ico-cat">${esc(c.icona)}</span>
            <span><strong>${esc(m.descrizione || c.nome)}</strong><span class="tenue piccolo" style="display:block">${esc(c.nome)} · prima ${euro(m.importo)}</span>
              ${m.carta ? '<span class="tenue piccolo" style="display:block">💳 Con la carta: se la abbassi, risparmi sull\'addebito del mese prossimo.</span>' : ''}</span>
            <input inputmode="decimal" data-taglia="${esc(m.id)}" data-prima="${m.importo}" data-carta="${m.carta ? 1 : 0}" value="${esc(numeroInput(m.importo))}" aria-label="Nuovo importo per ${esc(m.descrizione || c.nome)}"></div>`;
        }).join('')}</section>`;
    });
    if (!html) html = '<div class="vuoto">Non ci sono spese importanti o extra nel budget di questo mese.</div>';
    return cornice(titolo, totale, totale, `
      <h2 style="margin-bottom:8px">Dove puoi liberare spazio?</h2>
      <p>${T.tagliaIntro}</p>
      <label class="campo"><span>Quanto vorresti mettere da parte ogni mese? <span class="tenue">(facoltativo)</span></span>
        <input inputmode="decimal" placeholder="€" id="obiettivo-capacita" value="${esc(numeroInput(g().obiettivoCapacita))}"></label>
      <div class="cifra evidenza capacita-viva"><div class="etichetta">Capacità di risparmio</div>
        <div class="valore" id="cap-viva">${euro(cap.valore)}</div><div class="sotto" id="cap-scarto"></div></div>
      ${html}
      <div class="errore" id="errore-guida"></div>`,
      `<button type="button" class="btn btn-tenue" data-g="annulla-taglia">Annulla</button>
       <button type="button" class="btn btn-primario" style="flex:1" data-g="salva-taglia">Salva le modifiche</button>`);
  }

  function aggiornaCapacitaViva() {
    const out = document.getElementById('cap-viva');
    if (!out) return;
    const base = capacita(g().mese).valore;
    let risparmiato = 0;
    document.querySelectorAll('[data-taglia]').forEach(inp => {
      // Le spese con la carta sono anche un'entrata: in questo mese non cambiano la capacità
      if (inp.dataset.carta === '1') return;
      const n = A().leggiImporto(inp.value.trim() || '0');
      if (isFinite(n)) risparmiato += Number(inp.dataset.prima) - n;
    });
    const nuova = base + risparmiato;
    out.textContent = A().euro(nuova);
    out.classList.toggle('negativo', nuova < 0);
    const obiettivo = A().leggiImporto(document.getElementById('obiettivo-capacita').value);
    const scarto = document.getElementById('cap-scarto');
    if (isFinite(obiettivo) && obiettivo > 0) {
      scarto.textContent = nuova >= obiettivo ? '🎯 Obiettivo raggiunto!' : 'Ti mancano ' + A().euro(obiettivo - nuova) + ' per arrivare a ' + A().euro(obiettivo);
    } else {
      scarto.textContent = risparmiato ? (risparmiato > 0 ? '+' : '') + A().euro(risparmiato) + ' rispetto a prima' : '';
    }
  }

  function salvaTaglia() {
    const d = A().dati();
    let ok = true;
    const nuovi = [];
    document.querySelectorAll('[data-taglia]').forEach(inp => {
      const t = inp.value.trim();
      const n = t ? A().leggiImporto(t) : 0;
      if (!isFinite(n) || n < 0) ok = false; else nuovi.push([inp.dataset.taglia, Math.round(n * 100) / 100]);
    });
    if (!ok) { errore('Controlla gli importi: scrivi solo numeri, per esempio 320 o 45,90'); return false; }
    nuovi.forEach(([id, n]) => {
      const m = d.movimenti.find(x => x.id === id);
      if (!m) return;
      if (n > 0) m.importo = n; else d.movimenti = d.movimenti.filter(x => x !== m);
    });
    const ob = A().leggiImporto(document.getElementById('obiettivo-capacita').value);
    g().obiettivoCapacita = isFinite(ob) && ob > 0 ? ob : null;
    A().salva();
    return true;
  }

  // Divide la capacità di risparmio tra Accantonamenti e Risparmio
  function renderDestina(cap, titolo, totale) {
    const esc = A().esc, euro = A().euro;
    const mese = g().mese;
    const quota = id => (A().dati().movimenti.find(m => m.fase === 'previsto' && m.voce === id + '.quota' && A().meseDi(m.data) === mese) || {}).importo;
    const acc = quota('accantonamenti'), ris = quota('risparmio');
    const altri = previste(mese, 'accantonamenti').concat(previste(mese, 'risparmio')).filter(m => !/\.quota$/.test(m.voce || ''));
    const altriTot = altri.reduce((t, m) => t + m.importo, 0);
    // Prima volta: tutta la capacità disponibile va proposta su Risparmio, la persona poi la divide
    const prima = acc == null && ris == null;
    const valAcc = prima ? 0 : (acc || 0);
    const valRis = prima ? Math.max(0, Math.round((cap.valore - altriTot) * 100) / 100) : (ris || 0);
    return cornice(titolo, totale, totale, `
      <div class="guida-eroe"><span class="guida-ico">🎯</span><h1>Metti al lavoro i tuoi risparmi</h1></div>
      <p>${T.destinaIntro}</p>
      <div class="cifra evidenza" style="margin-bottom:14px"><div class="etichetta">Capacità di risparmio</div><div class="valore">${euro(cap.valore)}</div>
        <div class="sotto" id="restano"></div></div>
      ${altriTot ? `<div class="spiegazione">Nel budget hai già <strong>${euro(altriTot)}</strong> tra accantonamenti e risparmio inseriti a mano: sono già tolti da quello che resta.</div>` : ''}
      <label class="campo"><span>💸 Accantonamenti — per le tue spese future</span>
        <input inputmode="decimal" placeholder="€" data-quota="accantonamenti" value="${esc(numeroInput(valAcc))}">
        <div class="aiuto">I soldi da mettere da parte per spese che sai già che arriveranno: assicurazione, bollo, regali di Natale…</div></label>
      <label class="campo"><span>💸 Risparmio — per i tuoi obiettivi</span>
        <input inputmode="decimal" placeholder="€" data-quota="risparmio" value="${esc(numeroInput(valRis))}">
        <div class="aiuto">I soldi per i tuoi obiettivi di risparmio: il fondo di emergenza, un viaggio, un progetto…</div></label>
      <p class="tenue piccolo">${T.destinaNota}</p>
      <div class="errore" id="errore-guida"></div>`,
      `<button type="button" class="btn btn-tenue" data-g="torna-capacita">Indietro</button>
       <button type="button" class="btn btn-primario" style="flex:1" data-g="salva-destina" data-altri="${altriTot}">Conferma</button>`);
  }

  function aggiornaRestano() {
    const out = document.getElementById('restano');
    if (!out) return;
    const cap = capacita(g().mese).valore;
    const altri = Number(document.querySelector('[data-g="salva-destina"]').dataset.altri) || 0;
    let usati = altri;
    document.querySelectorAll('[data-quota]').forEach(inp => { const n = A().leggiImporto(inp.value.trim() || '0'); if (isFinite(n)) usati += n; });
    const resto = Math.round((cap - usati) * 100) / 100;
    out.textContent = resto > 0 ? 'Restano da assegnare ' + A().euro(resto) : resto < 0 ? 'Hai assegnato ' + A().euro(-resto) + ' in più della tua capacità' : '✅ Tutto assegnato';
  }

  function salvaDestina() {
    const d = A().dati();
    const mese = g().mese;
    let ok = true;
    const valori = {};
    document.querySelectorAll('[data-quota]').forEach(inp => {
      const t = inp.value.trim();
      const n = t ? A().leggiImporto(t) : 0;
      if (!isFinite(n) || n < 0) ok = false; else valori[inp.dataset.quota] = Math.round(n * 100) / 100;
    });
    if (!ok) { errore('Controlla gli importi: scrivi solo numeri, per esempio 320 o 45,90'); return false; }
    const cap = capacita(mese).valore;
    const altri = Number(document.querySelector('[data-g="salva-destina"]').dataset.altri) || 0;
    if (valori.accantonamenti + valori.risparmio + altri > cap + 0.005) {
      errore('Stai assegnando più della tua capacità di risparmio. Abbassa uno dei due importi.');
      return false;
    }
    ['accantonamenti', 'risparmio'].forEach(id => {
      const chiave = id + '.quota';
      const es = d.movimenti.find(m => m.fase === 'previsto' && m.voce === chiave && A().meseDi(m.data) === mese);
      const n = valori[id];
      if (n > 0) {
        if (es) es.importo = n;
        else d.movimenti.push({ id: A().nuovoId(), creato: Date.now(), tipo: 'spesa', fase: 'previsto', carta: false, data: mese + '-01', importo: n, descrizione: id === 'accantonamenti' ? 'Quota per le spese future' : 'Quota per i miei obiettivi', categoriaId: id, voce: chiave });
      } else if (es) d.movimenti = d.movimenti.filter(m => m !== es);
    });
    d.guidati = d.guidati || {};
    d.guidati[mese] = { completato: true, il: new Date().toISOString() };
    A().salva();
    return true;
  }

  // =====================================================================
  // Disegno e comandi
  // =====================================================================

  function render() {
    document.body.classList.add('senza-menu');
    const $app = document.getElementById('app');
    $app.innerHTML = g().tipo === 'stana' ? renderStana() : renderBudget();
    window.scrollTo(0, 0);
    collega();
  }

  function collega() {
    aggiornaTotaleCategoria();
    aggiornaCapacitaViva();
    aggiornaRestano();
    if (g().tipo === 'stana') aggiornaStana();
  }

  // Aggiornamenti mentre si scrive (un solo ascoltatore per tutta la pagina)
  document.addEventListener('input', e => {
    if (!A() || !g()) return;
    if (e.target.matches('[data-stana-voce], [data-altra-entrata] .imp')) aggiornaStana();
    if (e.target.matches('[data-voce], [data-extra] .imp')) aggiornaTotaleCategoria();
    if (e.target.matches('[data-taglia], #obiettivo-capacita')) aggiornaCapacitaViva();
    if (e.target.matches('[data-quota]')) aggiornaRestano();
  });

  // Risposte Sì/No e scelte di Stana: mostrano o nascondono le domande collegate
  document.addEventListener('change', e => {
    if (!A() || !g() || g().tipo !== 'stana') return;
    if (e.target.matches('.sino input')) aggiornaStana();
  });

  function salvaPasso() {
    return g().tipo === 'stana' ? salvaStana() : salvaBudget();
  }

  async function comando(azione, el) {
    const G = g();
    switch (azione) {
      case 'esci':
        if (!salvaPasso()) return;
        A().ui.guida = null;
        A().render();
        A().mostraAvviso('Quello che hai inserito è salvato. Riprendi quando vuoi.');
        return;
      case 'avanti': {
        if (!salvaPasso()) return;
        if (G.tipo === 'stana') {
          G.passo++;
          if (G.passo === passiStana().length + 1) {
            const d = A().dati();
            d.stana = d.stana || { risposte: {} };
            d.stana.risposte = d.stana.risposte || {};
            d.stana.completato = true;
            A().salva();
          }
        } else {
          G.passo = Math.min(G.passo + 1, passiBudget().length - 1);
        }
        render();
        return;
      }
      case 'indietro':
        if (!salvaPasso()) return;
        if (G.passo === 0) return;
        G.passo--;
        G.sotto = null;
        render();
        return;
      case 'mese':
        G.mese = el.dataset.mese;
        render();
        return;
      case 'vai-budget':
        A().ui.guida = { tipo: 'budget', passo: 0, mese: null };
        render();
        return;
      case 'aggiungi-extra': {
        const box = document.getElementById('righe-extra');
        box.insertAdjacentHTML('beforeend', htmlRigaExtra(null, A().dati().impostazioni.usaCarta));
        const ultima = box.lastElementChild.querySelector('.descr');
        if (ultima) ultima.focus();
        return;
      }
      case 'aggiungi-altra': {
        const box = document.getElementById('righe-altre');
        box.insertAdjacentHTML('beforeend', htmlRigaAltraEntrata(null, null));
        box.lastElementChild.querySelector('.descr').focus();
        return;
      }
      case 'togli-altra':
        el.closest('[data-altra-entrata]').remove();
        aggiornaStana();
        return;
      case 'togli-extra':
        el.closest('[data-extra]').remove();
        aggiornaTotaleCategoria();
        return;
      case 'taglia': G.sotto = 'taglia'; render(); return;
      case 'annulla-taglia': G.sotto = null; render(); return;
      case 'salva-taglia':
        if (!salvaTaglia()) return;
        G.sotto = null; render();
        A().mostraAvviso('Budget aggiornato');
        return;
      case 'destina': G.sotto = 'destina'; render(); return;
      case 'torna-capacita': G.sotto = null; render(); return;
      case 'salva-destina':
        if (!salvaDestina()) return;
        G.sotto = 'fine'; render();
        return;
      case 'fine-riepilogo':
      case 'fine-movimenti':
        A().ui.mese = G.mese;
        A().ui.vista = azione === 'fine-riepilogo' ? 'riepilogo' : 'movimenti';
        A().ui.fase = 'previsto';
        A().ui.guida = null;
        A().render();
        window.scrollTo(0, 0);
        return;
    }
  }

  // Scheda del percorso mostrata nella sezione Movimenti
  function htmlScheda() {
    const d = A().dati(), esc = A().esc;
    const mese = A().ui.mese;
    if (!d.stana || !d.stana.completato) {
      return `<section class="scheda scheda-percorso">
        <div class="guida-gruppo">Il tuo percorso · passo 1</div>
        <h2>🔎 Stana le tue spese</h2>
        <p class="piccolo">Prima di fare il budget, scopri quanto spendi di solito ogni mese in ogni categoria.</p>
        <div class="fila-pulsanti"><button type="button" class="btn btn-giallo" data-azione="guida-stana">Inizia</button>
          <button type="button" class="btn btn-tenue btn-piccolo" data-azione="guida-budget">Salta: vai al budget guidato</button></div>
      </section>`;
    }
    if (!d.guidati || !d.guidati[mese]) {
      return `<section class="scheda scheda-percorso">
        <div class="guida-gruppo">Il tuo percorso</div>
        <h2>🧭 Costruisci il budget di ${esc(A().nomeMese(mese).toLowerCase())}</h2>
        <p class="piccolo">Una categoria alla volta, con le domande giuste. Alla fine scopri la tua capacità di risparmio.</p>
        <div class="fila-pulsanti"><button type="button" class="btn btn-giallo" data-azione="guida-budget" data-mese="${esc(mese)}">Inizia</button>
          <button type="button" class="btn btn-tenue btn-piccolo" data-azione="guida-stana">Rivedi le tue spese medie</button></div>
      </section>`;
    }
    return `<div class="percorso-fatto">✅ Budget di ${esc(A().nomeMese(mese).toLowerCase())} costruito con il percorso guidato.
      <button type="button" class="link" data-azione="guida-budget" data-mese="${esc(mese)}">Rivedilo</button></div>`;
  }

  function avvia(tipo, mese) {
    A().ui.guida = tipo === 'stana' ? { tipo: 'stana', passo: 0 } : { tipo: 'budget', passo: mese ? 1 : 0, mese: mese || null };
    render();
  }

  // Un solo ascoltatore per i pulsanti del percorso
  document.addEventListener('click', e => {
    if (!A() || !g()) return;
    const el = e.target.closest('[data-g]');
    if (el && document.getElementById('app').contains(el)) comando(el.dataset.g, el);
  });

  window.MF_GUIDA = { render, avvia, htmlScheda };
})();
