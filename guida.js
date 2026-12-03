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

  function risposteStana() { return (A().dati().stana || {}).risposte || {}; }

  // Domande di Stana di una categoria (senza quelle sulla carta, per chi non la usa)
  function domandeStana(cat) {
    const def = window.MF_STANA[cat.id] || window.MF_STANA_GENERICA(cat.nome);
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

  function renderStana() {
    const esc = A().esc, euro = A().euro;
    const cats = categorieStana();
    const totale = cats.length + 1;
    const p = g().passo;

    if (p === 0) {
      return cornice('Stana le tue spese', 0, 0, `
        <div class="guida-eroe"><span class="guida-ico">🔎</span><h1>Stana le tue spese</h1></div>
        ${T.stanaIntro.map(t => `<p>${t}</p>`).join('')}`,
        `<button type="button" class="btn btn-primario" style="flex:1" data-g="avanti">Iniziamo</button>`);
    }

    if (p <= cats.length) {
      const c = cats[p - 1];
      const { intro, voci } = domandeStana(c);
      const ris = risposteStana();
      const risposta = id => ris[c.id + '.' + id];
      const pillole = (nome, opzioni, scelto) => `<div class="sino">${opzioni.map(o =>
        `<label><input type="radio" name="${esc(nome)}" value="${esc(String(o.v))}" ${String(scelto) === String(o.v) ? 'checked' : ''}><span>${esc(o.t)}</span></label>`).join('')}</div>`;
      const blocchi = voci.map(v => {
        const chiave = c.id + '.' + v.id;
        const nascosta = !domandaVisibile(voci, v, risposta);
        const apri = `<div class="domanda" data-stana-blocco="${esc(v.id)}" ${nascosta ? 'hidden' : ''}>`;
        const aiuto = v.aiuto ? `<div class="aiuto">${esc(v.aiuto)}</div>` : '';
        if (v.tipo === 'sino' || v.tipo === 'scelta') {
          const opzioni = v.tipo === 'sino' ? [{ v: 'si', t: 'Sì' }, { v: 'no', t: 'No' }] : v.opzioni;
          return `${apri}<div class="campo"><span>${esc(v.domanda)}</span>${pillole('sn-' + chiave, opzioni, risposta(v.id))}${aiuto}</div></div>`;
        }
        const frequenza = v.frequenza ? `<div class="campo"><span>${esc(v.frequenza)}</span>
          ${pillole('ogni-' + chiave, [{ v: 1, t: 'Ogni mese' }, { v: 2, t: 'Ogni due mesi' }], ris[chiave + '.ogni'] || 1)}</div>` : '';
        return `${apri}${frequenza}<label class="campo"><span>${esc(v.domanda)}</span>
          <input inputmode="decimal" autocomplete="off" placeholder="€" data-stana-voce="${esc(v.id)}" value="${esc(numeroInput(risposta(v.id)))}">${aiuto}</label></div>`;
      }).join('');
      return cornice('Stana le tue spese', p, totale, `
        <div class="guida-cat"><span class="ico-cat grande">${esc(c.icona)}</span>
          <div><h2>${esc(c.nome)}</h2>${c.descrizione ? `<p class="tenue piccolo" style="margin:0">${esc(c.descrizione)}</p>` : ''}</div></div>
        ${intro ? `<div class="spiegazione">${esc(intro)}</div>` : ''}
        ${blocchi}
        <div class="guida-totale">Totale al mese: <strong id="totale-stana">–</strong></div>
        <div class="errore" id="errore-guida"></div>`,
        `<button type="button" class="btn btn-tenue" data-g="indietro">Indietro</button>
         <button type="button" class="btn btn-primario" style="flex:1" data-g="avanti">Avanti</button>`);
    }

    // Riepilogo finale: la fotografia delle spese di ogni mese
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
    return cornice('Stana le tue spese', totale, totale, `
      <div class="guida-eroe"><span class="guida-ico">📸</span><h1>La tua fotografia</h1></div>
      <p>${T.stanaFine}</p>
      <div class="cifra evidenza" style="margin-bottom:14px"><div class="etichetta">Ogni mese spendi circa</div><div class="valore">${euro(totaleMese)}</div></div>
      <section class="scheda"><table class="tabella"><thead><tr><th>Categoria</th><th>Al mese</th></tr></thead><tbody>${righe}</tbody></table></section>`,
      `<button type="button" class="btn btn-tenue" data-g="indietro">Indietro</button>
       <button type="button" class="btn btn-primario" style="flex:1" data-g="vai-budget">Costruisci il tuo budget</button>`);
  }

  // Categoria di Stana mostrata ora (null se si è nell'introduzione o nel riepilogo)
  function categoriaStanaCorrente() {
    const cats = categorieStana();
    const p = g().passo;
    return p >= 1 && p <= cats.length ? cats[p - 1] : null;
  }

  // Risposta Sì/No o scelta letta dalla schermata
  function rispostaSchermo(cat, id) {
    const el = document.querySelector('input[name="' + CSS.escape('sn-' + cat.id + '.' + id) + '"]:checked');
    return el ? el.value : undefined;
  }

  // Mostra o nasconde le domande in base alle risposte e aggiorna il totale del mese
  function aggiornaStana() {
    const c = categoriaStanaCorrente();
    if (!c) return;
    const { voci } = domandeStana(c);
    const risposta = id => rispostaSchermo(c, id);
    let totale = 0, qualcosa = false;
    voci.forEach(v => {
      const blocco = document.querySelector('[data-stana-blocco="' + CSS.escape(v.id) + '"]');
      const visibile = domandaVisibile(voci, v, risposta);
      if (blocco) blocco.hidden = !visibile;
      if (!visibile || v.tipo !== 'importo') return;
      const inp = document.querySelector('[data-stana-voce="' + CSS.escape(v.id) + '"]');
      const n = inp && inp.value.trim() ? A().leggiImporto(inp.value) : NaN;
      if (!isFinite(n) || n <= 0) return;
      const ogni = v.frequenza && rispostaOgni(c, v.id) === 2 ? 2 : 1;
      totale += n / ogni;
      qualcosa = true;
    });
    const out = document.getElementById('totale-stana');
    if (out) out.textContent = qualcosa ? A().euro(totale) : '–';
  }

  function rispostaOgni(cat, id) {
    const el = document.querySelector('input[name="' + CSS.escape('ogni-' + cat.id + '.' + id) + '"]:checked');
    return el ? Number(el.value) : 1;
  }

  function salvaStana() {
    const c = categoriaStanaCorrente();
    if (!c) return true;
    const { voci } = domandeStana(c);
    const nuove = {};
    let ok = true;
    voci.forEach(v => {
      const chiave = c.id + '.' + v.id;
      if (v.tipo === 'importo') {
        const inp = document.querySelector('[data-stana-voce="' + CSS.escape(v.id) + '"]');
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
    if (!ok) { errore('Controlla gli importi: scrivi solo numeri, per esempio 320 o 45,90'); return false; }
    const d = A().dati();
    d.stana = d.stana || { risposte: {} };
    d.stana.risposte = d.stana.risposte || {};
    // Si riscrivono tutte le risposte di questa categoria
    Object.keys(d.stana.risposte).forEach(k => { if (k.split('.')[0] === c.id) delete d.stana.risposte[k]; });
    Object.assign(d.stana.risposte, nuove);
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
    if (e.target.matches('[data-stana-voce]')) aggiornaStana();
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
          if (G.passo === categorieStana().length + 1) {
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
