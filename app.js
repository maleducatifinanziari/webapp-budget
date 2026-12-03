// =====================================================================
// App del budget — Maleducati Finanziari
// Tutti i dati restano nel browser della persona (localStorage).
// Niente server: backup e ripristino si fanno con un file.
// =====================================================================

(function () {
  'use strict';

  // ---------- Costanti ----------
  const CHIAVE_DATI = 'mf-budget-dati';
  const CHIAVE_ACCESSO = 'mf-budget-accesso';
  const URL_SHEETJS = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
  const GRUPPI = window.MF_GRUPPI;
  const CARTA = window.MF_CATEGORIA_CARTA;

  const $app = document.getElementById('app');
  const $finestra = document.getElementById('finestra');
  const $avviso = document.getElementById('avviso');

  // ---------- Stato ----------
  let dati = null;            // dati salvati (categorie, movimenti, impostazioni)
  let archivioOk = true;      // false se il browser non permette di salvare
  let promptInstallazione = null; // evento per installare l'app (Android/Chrome)
  const ui = {
    vista: 'movimenti',       // movimenti | riepilogo | categorie | dati
    fase: 'previsto',         // previsto | effettivo
    mese: meseDi(oggiISO()),  // mese visualizzato, formato AAAA-MM
    passo: 1,                 // passo della schermata di benvenuto
    profilo: null,            // scelta del profilo in corso (prima di salvarla)
    cambiaProfilo: false      // true mentre si cambia il profilo dalla sezione Backup
  };

  // =====================================================================
  // Utilità
  // =====================================================================

  // Protegge i testi scritti dall'utente prima di metterli nella pagina
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  const fmtEuro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', useGrouping: 'always' });
  function euro(n) { return fmtEuro.format(Math.round((n || 0) * 100) / 100); }
  const fmtPerc = new Intl.NumberFormat('it-IT', { style: 'percent', maximumFractionDigits: 1 });
  function perc(parte, totale) { return totale ? fmtPerc.format(parte / totale) : '–'; }

  function oggiISO() {
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function meseDi(dataISO) { return String(dataISO).slice(0, 7); }
  function spostaMese(ym, delta) {
    const [a, m] = ym.split('-').map(Number);
    const d = new Date(a, m - 1 + delta, 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function nomeMese(ym, breve) {
    const [a, m] = ym.split('-').map(Number);
    const s = new Date(a, m - 1, 1).toLocaleDateString('it-IT', { month: breve ? 'short' : 'long', year: 'numeric' });
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function dataBreve(dataISO) {
    const [a, m, g] = dataISO.split('-').map(Number);
    return new Date(a, m - 1, g).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
  }
  function dataLunga(iso) {
    return new Date(iso).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function nuovoId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  // Legge un importo scritto all'italiana ("12,50", "1.200,00", "€ 30")
  function leggiImporto(testo) {
    if (typeof testo === 'number') return testo;
    let s = String(testo || '').replace(/[€\s]/g, '');
    if (!s) return NaN;
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
    // "1.500" o "12.000" senza virgola: il punto è quello delle migliaia
    else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    return Number(s);
  }

  function mostraAvviso(testo) {
    $avviso.textContent = testo;
    $avviso.classList.add('visibile');
    clearTimeout(mostraAvviso.t);
    mostraAvviso.t = setTimeout(() => $avviso.classList.remove('visibile'), 2600);
  }

  // Finestra di conferma (sostituisce il confirm() del browser)
  function chiedi(titolo, testo, opzioni) {
    opzioni = opzioni || {};
    return new Promise(resolve => {
      const d = document.createElement('dialog');
      d.className = 'finestra';
      d.innerHTML = `<div class="corpo">
        <h2>${esc(titolo)}</h2>
        <div>${testo}</div>
        <div class="piede">
          ${opzioni.soloOk ? '' : `<button type="button" class="btn btn-tenue" data-r="no">${esc(opzioni.annulla || 'Annulla')}</button>`}
          <button type="button" class="btn ${opzioni.pericolo ? 'btn-pericolo' : 'btn-primario'}" data-r="si">${esc(opzioni.ok || 'Conferma')}</button>
        </div></div>`;
      document.body.appendChild(d);
      let risposta = false;
      d.addEventListener('click', e => {
        const b = e.target.closest('[data-r]');
        if (b) { risposta = b.dataset.r === 'si'; d.close(); }
      });
      d.addEventListener('close', () => { d.remove(); resolve(risposta); });
      d.showModal();
    });
  }

  function scaricaFile(nome, contenuto, tipo) {
    const blob = contenuto instanceof Blob ? contenuto : new Blob([contenuto], { type: tipo });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nome;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  // Carica la libreria per i file Excel solo quando serve
  function caricaSheetJS() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = URL_SHEETJS;
      s.onload = () => resolve(window.XLSX);
      s.onerror = () => reject(new Error('Non riesco a caricare lo strumento per Excel. Controlla la connessione a internet.'));
      document.head.appendChild(s);
    });
  }

  async function impronta(testo) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(testo));
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  // =====================================================================
  // Salvataggio dei dati
  // =====================================================================

  function datiIniziali() {
    return {
      app: 'mf-budget',
      versione: 1,
      impostazioni: { usaCarta: false, benvenutoFatto: false, ultimoBackup: null },
      categorie: window.MF_CATEGORIE_BASE.map(c => Object.assign({}, c, { attiva: true, personalizzata: false })),
      movimenti: []
    };
  }

  // Se in un aggiornamento dell'app arrivano categorie nuove, le aggiunge
  function completaDati(d) {
    const base = datiIniziali();
    d.impostazioni = Object.assign(base.impostazioni, d.impostazioni || {});
    d.categorie = Array.isArray(d.categorie) ? d.categorie : [];
    d.movimenti = Array.isArray(d.movimenti) ? d.movimenti : [];
    // Le categorie base mancanti (es. aggiunte in una versione nuova dell'app)
    // vanno subito dopo quella che le precede nell'elenco base, non in fondo
    window.MF_CATEGORIE_BASE.forEach((c, i) => {
      if (d.categorie.some(x => x.id === c.id)) return;
      const nuova = Object.assign({}, c, { attiva: true, personalizzata: false });
      const prec = i > 0 ? d.categorie.findIndex(x => x.id === window.MF_CATEGORIE_BASE[i - 1].id) : -1;
      if (prec >= 0) d.categorie.splice(prec + 1, 0, nuova);
      else d.categorie.push(nuova);
    });
    d.categorie.forEach(c => { if (c.fissa) c.attiva = true; });
    d.stana = d.stana || null;      // risposte di "Stana le tue spese"
    // La prima versione di Stana chiedeva gli ultimi tre mesi: quelle risposte non servono più
    if (d.stana && !d.stana.risposte) d.stana = null;
    d.guidati = d.guidati || {};    // mesi costruiti con il budget guidato
    d.profilo = d.profilo || null;  // per chi è il budget e che lavoro fa (vedi OPZIONI_LAVORO)
    d.app = 'mf-budget';
    d.versione = 1;
    return d;
  }

  function caricaDati() {
    try {
      const testo = localStorage.getItem(CHIAVE_DATI);
      dati = testo ? completaDati(JSON.parse(testo)) : datiIniziali();
    } catch (e) {
      archivioOk = false;
      dati = datiIniziali();
    }
  }

  function salva() {
    try {
      localStorage.setItem(CHIAVE_DATI, JSON.stringify(dati));
      archivioOk = true;
    } catch (e) {
      archivioOk = false;
      mostraAvviso('Attenzione: non riesco a salvare i dati su questo browser');
    }
  }

  function haAccesso() {
    try { return localStorage.getItem(CHIAVE_ACCESSO) === 'ok'; } catch (e) { return false; }
  }

  // Chiede al browser di non cancellare i dati da solo
  function chiediArchivioPermanente() {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }

  // =====================================================================
  // Categorie e calcoli
  // =====================================================================

  function categoria(id) {
    if (id === CARTA.id) return CARTA;
    return dati.categorie.find(c => c.id === id) || { id, nome: 'Categoria eliminata', icona: '❔', tipo: 'spesa', gruppo: 'extra' };
  }
  function categorieDi(tipo, gruppo) {
    return dati.categorie.filter(c => c.tipo === tipo && (!gruppo || c.gruppo === gruppo));
  }
  function movimentiDelMese(ym) { return dati.movimenti.filter(m => meseDi(m.data) === ym); }
  function quantiMovimenti(catId) { return dati.movimenti.filter(m => m.categoriaId === catId).length; }

  function ordinaMovimenti(lista) {
    return lista.slice().sort((a, b) => a.data < b.data ? -1 : a.data > b.data ? 1 : (a.creato || 0) - (b.creato || 0));
  }

  // Calcola tutti i numeri del riepilogo di un mese
  function calcolaRiepilogo(ym) {
    const movs = movimentiDelMese(ym);
    const r = {
      spese: {},    // per categoria: { previsto, previstoCarta, effettivo, effettivoCarta }
      entrate: {},  // per categoria: { previsto, effettivo }
      cartaPrevisto: 0, cartaEffettivo: 0
    };
    movs.forEach(m => {
      if (m.tipo === 'spesa') {
        const x = r.spese[m.categoriaId] || (r.spese[m.categoriaId] = { previsto: 0, previstoCarta: 0, effettivo: 0, effettivoCarta: 0 });
        x[m.fase] += m.importo;
        if (m.carta) {
          x[m.fase + 'Carta'] += m.importo;
          if (m.fase === 'previsto') r.cartaPrevisto += m.importo; else r.cartaEffettivo += m.importo;
        }
      } else {
        const x = r.entrate[m.categoriaId] || (r.entrate[m.categoriaId] = { previsto: 0, effettivo: 0 });
        x[m.fase] += m.importo;
      }
    });
    // L'uso della carta diventa un'entrata "Carta Di Credito"
    if (r.cartaPrevisto || r.cartaEffettivo || dati.impostazioni.usaCarta) {
      r.entrate[CARTA.id] = { previsto: r.cartaPrevisto, effettivo: r.cartaEffettivo };
    }

    const somma = (obj, campo) => Object.values(obj).reduce((t, x) => t + x[campo], 0);
    r.speseTot = { previsto: somma(r.spese, 'previsto'), effettivo: somma(r.spese, 'effettivo') };
    r.entrateTot = { previsto: somma(r.entrate, 'previsto'), effettivo: somma(r.entrate, 'effettivo') };

    r.gruppi = {};
    GRUPPI.forEach(g => { r.gruppi[g.id] = { previsto: 0, effettivo: 0 }; });
    Object.entries(r.spese).forEach(([id, x]) => {
      const g = r.gruppi[categoria(id).gruppo] || r.gruppi.extra;
      g.previsto += x.previsto; g.effettivo += x.effettivo;
    });
    return r;
  }

  function serveBackup() {
    if (!dati.movimenti.length) return false;
    // Si conta dall'ultimo backup; se non c'è mai stato, dal primo movimento inserito
    const ultimo = dati.impostazioni.ultimoBackup
      ? new Date(dati.impostazioni.ultimoBackup).getTime()
      : Math.min.apply(null, dati.movimenti.map(m => m.creato || Date.now()));
    return (Date.now() - ultimo) / 86400000 > window.MF_CONFIG.giorniPromemoriaBackup;
  }

  function eInstallata() {
    return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  }

  // =====================================================================
  // Disegno delle schermate
  // =====================================================================

  function render() {
    if (!haAccesso()) return renderAccesso();
    if (!dati.impostazioni.benvenutoFatto) return renderBenvenuto();
    if (!dati.profilo) return renderProfilo('novita');
    if (ui.cambiaProfilo) return renderProfilo('cambia');
    if (ui.guida) return window.MF_GUIDA.render();
    renderPrincipale();
  }

  // ---------- Codice di accesso ----------
  function renderAccesso() {
    document.body.classList.add('senza-menu');
    $app.innerHTML = `
      <div class="schermo-intero">
        <div class="alto"><div class="contenitore">
          <div class="marchio">Maleducati Finanziari</div>
          <h1>Il tuo budget<br>a prova di bomba</h1>
          <p>L'app riservata a chi segue il corso. Inserisci il codice che trovi nelle lezioni: te lo chiediamo solo questa volta.</p>
        </div></div>
        <div class="basso"><div class="contenitore">
          <form id="form-accesso" autocomplete="off">
            <label class="campo"><span>Codice di accesso</span>
              <input name="codice" autocapitalize="characters" spellcheck="false" required>
            </label>
            <div class="errore" id="errore-accesso"></div>
            <button class="btn btn-primario btn-pieno" type="submit">Entra</button>
          </form>
          <p class="tenue piccolo" style="margin-top:16px">I tuoi dati restano solo su questo dispositivo: nessuno, nemmeno noi, può vederli.</p>
        </div></div>
      </div>`;
    document.getElementById('form-accesso').addEventListener('submit', async e => {
      e.preventDefault();
      const codice = e.target.codice.value.trim().toUpperCase().replace(/\s+/g, '');
      const $err = document.getElementById('errore-accesso');
      if (!window.crypto || !crypto.subtle) { $err.textContent = 'Il browser non supporta la verifica del codice. Prova ad aggiornarlo.'; return; }
      if ((await impronta(codice)) !== window.MF_CONFIG.codiceHash) {
        $err.textContent = 'Codice non valido. Controlla di averlo scritto bene.';
        return;
      }
      try { localStorage.setItem(CHIAVE_ACCESSO, 'ok'); } catch (err) { archivioOk = false; }
      chiediArchivioPermanente();
      render();
    });
  }

  // ---------- Per chi è il budget e che lavoro fa ----------
  // lavori: un elemento per persona ('dipendente' o 'piva').
  // Per la coppia il budget personale è unico; ogni partita IVA avrà il suo budget a parte.
  const OPZIONI_PER = [
    { id: 'singolo', ico: '🙋', titolo: 'Solo per me', testo: 'Gestisco i soldi da sola o da solo' },
    { id: 'coppia', ico: '💑', titolo: 'Per me e il mio partner', testo: 'Un budget unico per tutti e due' }
  ];
  const OPZIONI_LAVORO = {
    singolo: [
      { id: 'dipendente', ico: '🧑‍💼', titolo: 'Sono dipendente', testo: 'Ricevo uno stipendio ogni mese', lavori: ['dipendente'] },
      { id: 'piva', ico: '💼', titolo: 'Ho la partita IVA', testo: 'Lavoro in proprio, come libero professionista o con una mia attività', lavori: ['piva'] }
    ],
    coppia: [
      { id: 'dipendenti', ico: '🧑‍💼', titolo: 'Siamo entrambi dipendenti', testo: 'Riceviamo tutti e due uno stipendio', lavori: ['dipendente', 'dipendente'] },
      { id: 'piva', ico: '💼', titolo: 'Abbiamo entrambi la partita IVA', testo: 'Lavoriamo in proprio tutti e due', lavori: ['piva', 'piva'] },
      { id: 'misto', ico: '🤝', titolo: 'Uno dipendente, l\'altro con la partita IVA', testo: 'Uno riceve lo stipendio, l\'altro lavora in proprio', lavori: ['dipendente', 'piva'] }
    ]
  };

  // Descrizione del profilo salvato, per la sezione Backup
  function testoProfilo(p) {
    const per = OPZIONI_PER.find(o => o.id === p.per);
    const lav = (OPZIONI_LAVORO[p.per] || []).find(o => o.id === p.lavoro);
    return (per ? per.titolo : '') + (lav ? ' · ' + lav.titolo : '');
  }

  // Schermata del profilo (si salva solo quando è completo).
  // modo: 'benvenuto' (passo 1 dell'accoglienza), 'novita' (chi aveva già l'app), 'cambia' (dalla sezione Backup)
  function renderProfilo(modo) {
    const daSolo = modo !== 'benvenuto';
    document.body.classList.add('senza-menu');
    const scelta = ui.profilo || (dati.profilo ? { per: dati.profilo.per, lavoro: dati.profilo.lavoro } : {});
    ui.profilo = scelta;
    const passi = modo !== 'benvenuto' ? '' : `<div class="passi"><span class="fatto"></span><span></span><span></span></div>`;
    const bottoni = (opzioni, attr, valore) => opzioni.map(o =>
      `<button type="button" ${attr}="${o.id}" class="${valore === o.id ? 'scelto' : ''}"><span class="ico">${o.ico}</span><span><strong>${esc(o.titolo)}</strong><span class="tenue piccolo">${esc(o.testo)}</span></span></button>`).join('');
    const lavoro = scelta.per ? `
            <h2 style="margin-bottom:6px">${scelta.per === 'coppia' ? 'Che lavoro fate?' : 'Che lavoro fai?'}</h2>
            <p class="tenue piccolo">Chi ha la partita IVA, oltre al budget personale, avrà anche un budget per la sua attività.</p>
            <div class="scelta-grande" style="margin:14px 0 20px">${bottoni(OPZIONI_LAVORO[scelta.per], 'data-lavoro', scelta.lavoro)}</div>` : '';
    $app.innerHTML = `
      <div class="schermo-intero">
        <div class="alto"><div class="contenitore">
          ${passi}
          <div class="marchio">${modo === 'novita' ? 'Una novità nell\'app' : modo === 'cambia' ? 'Il tuo profilo' : 'Passo 1 di 3'}</div>
          <h1>${modo === 'cambia' ? 'Cambia il tuo profilo' : 'Diamo forma al tuo budget'}</h1>
          <p>${modo === 'novita' ? 'Per cucire il percorso su di te abbiamo bisogno di sapere due cose. Ci vuole un attimo.' : modo === 'cambia' ? 'La tua situazione è cambiata? Aggiorna le risposte: i movimenti e i budget che hai già inserito restano dove sono.' : 'Prima di iniziare lo cuciamo su di te. Ci vuole un minuto.'}</p>
        </div></div>
        <div class="basso"><div class="contenitore">
          <h2 style="margin-bottom:6px">Per chi farai il budget?</h2>
          <div class="scelta-grande" style="margin:14px 0 20px">${bottoni(OPZIONI_PER, 'data-per', scelta.per)}</div>
          ${lavoro}
          ${modo === 'cambia' ? `<div class="fila-pulsanti">
            <button class="btn btn-tenue" type="button" data-annulla>Annulla</button>
            <button class="btn btn-primario" style="flex:1" type="button" data-avanti ${scelta.per && scelta.lavoro ? '' : 'disabled'}>Salva</button>
          </div>` : `<button class="btn btn-primario btn-pieno" type="button" data-avanti ${scelta.per && scelta.lavoro ? '' : 'disabled'}>${daSolo ? 'Salva e continua' : 'Avanti'}</button>`}
        </div></div>
      </div>`;
    const annulla = $app.querySelector('[data-annulla]');
    if (annulla) annulla.addEventListener('click', () => {
      ui.cambiaProfilo = false; ui.profilo = null; ui.vista = 'dati'; render(); window.scrollTo(0, 0);
    });
    $app.querySelectorAll('[data-per]').forEach(b => b.addEventListener('click', () => {
      if (scelta.per !== b.dataset.per) scelta.lavoro = null;
      scelta.per = b.dataset.per;
      renderProfilo(modo);
      const dom = $app.querySelector('[data-lavoro]');
      if (dom) dom.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }));
    $app.querySelectorAll('[data-lavoro]').forEach(b => b.addEventListener('click', () => {
      scelta.lavoro = b.dataset.lavoro; renderProfilo(modo);
      $app.querySelector('[data-avanti]').scrollIntoView({ block: 'center', behavior: 'smooth' });
    }));
    $app.querySelector('[data-avanti]').addEventListener('click', () => {
      const o = OPZIONI_LAVORO[scelta.per].find(x => x.id === scelta.lavoro);
      if (!o) return;
      dati.profilo = { per: scelta.per, lavoro: o.id, lavori: o.lavori.slice() };
      ui.profilo = null;
      salva();
      if (modo === 'cambia') {
        ui.cambiaProfilo = false; ui.vista = 'dati'; render(); window.scrollTo(0, 0);
        mostraAvviso('Profilo aggiornato');
        return;
      }
      if (daSolo) { render(); window.scrollTo(0, 0); return; }
      ui.passo = 2; renderBenvenuto(); window.scrollTo(0, 0);
    });
  }

  // ---------- Primo accesso: profilo, carta di credito e scelta delle categorie ----------
  function renderBenvenuto() {
    document.body.classList.add('senza-menu');
    const imp = dati.impostazioni;
    const passi = `<div class="passi"><span class="fatto"></span><span class="${ui.passo >= 2 ? 'fatto' : ''}"></span><span class="${ui.passo >= 3 ? 'fatto' : ''}"></span></div>`;

    if (ui.passo === 1) return renderProfilo('benvenuto');

    if (ui.passo === 2) {
      $app.innerHTML = `
        <div class="schermo-intero">
          <div class="alto"><div class="contenitore">
            ${passi}
            <div class="marchio">Passo 2 di 3</div>
            <h1>La carta di credito</h1>
            <p>Ancora due domande e ci siamo.</p>
          </div></div>
          <div class="basso"><div class="contenitore">
            <h2 style="margin-bottom:6px">Usi la carta di credito?</h2>
            <p class="tenue piccolo">Se la usi, avrai una sezione apposta per pianificare e tracciare le spese fatte con la carta.</p>
            <div class="scelta-grande" style="margin:14px 0 20px">
              <button type="button" data-carta="si" class="${imp.usaCarta ? 'scelto' : ''}"><span class="ico">💳</span><span><strong>Sì, la uso</strong><span class="tenue piccolo">Pianifico e traccio anche le spese con la carta</span></span></button>
              <button type="button" data-carta="no" class="${!imp.usaCarta ? 'scelto' : ''}"><span class="ico">🚫</span><span><strong>No, non la uso</strong><span class="tenue piccolo">Potrai attivarla quando vuoi</span></span></button>
            </div>
            <div class="fila-pulsanti">
              <button class="btn btn-tenue" type="button" data-indietro>Indietro</button>
              <button class="btn btn-primario" style="flex:1" type="button" data-avanti>Avanti</button>
            </div>
          </div></div>
        </div>`;
      $app.querySelector('[data-indietro]').addEventListener('click', () => { ui.passo = 1; renderBenvenuto(); window.scrollTo(0, 0); });
      $app.querySelectorAll('[data-carta]').forEach(b => b.addEventListener('click', () => {
        imp.usaCarta = b.dataset.carta === 'si'; salva(); renderBenvenuto();
      }));
      $app.querySelector('[data-avanti]').addEventListener('click', () => { ui.passo = 3; renderBenvenuto(); window.scrollTo(0, 0); });
      return;
    }

    $app.innerHTML = `
      <div class="schermo-intero">
        <div class="alto"><div class="contenitore">
          ${passi}
          <div class="marchio">Passo 3 di 3</div>
          <h1>Scegli le tue categorie</h1>
          <p>Spegni quelle che non ti riguardano (per esempio "Figli" se non hai figli). Potrai riaccenderle, o crearne di nuove, quando vuoi dalla sezione Categorie.</p>
        </div></div>
        <div class="basso"><div class="contenitore">
          ${htmlElencoCategorie(false)}
          <div class="piede-fisso">
            <div class="fila-pulsanti">
              <button class="btn btn-tenue" type="button" data-indietro>Indietro</button>
              <button class="btn btn-primario" style="flex:1" type="button" data-inizia>Inizia</button>
            </div>
          </div>
        </div></div>
      </div>`;
    collegaInterruttoriCategorie();
    $app.querySelector('[data-indietro]').addEventListener('click', () => { ui.passo = 2; renderBenvenuto(); window.scrollTo(0, 0); });
    $app.querySelector('[data-inizia]').addEventListener('click', () => {
      imp.benvenutoFatto = true; salva();
      ui.vista = 'movimenti';
      // Primo passo del metodo: stanare le spese
      window.MF_GUIDA.avvia('stana');
    });
  }

  // ---------- App principale ----------
  function renderPrincipale() {
    document.body.classList.remove('senza-menu');
    const voci = [
      ['movimenti', '✍️', 'Movimenti'],
      ['riepilogo', '📊', 'Riepilogo'],
      ['categorie', '🏷️', 'Categorie'],
      ['dati', '💾', 'Backup']
    ];
    const conMese = ui.vista === 'movimenti' || ui.vista === 'riepilogo';
    let contenuto = '';
    if (ui.vista === 'movimenti') contenuto = htmlMovimenti();
    else if (ui.vista === 'riepilogo') contenuto = htmlRiepilogo();
    else if (ui.vista === 'categorie') contenuto = htmlCategorie();
    else contenuto = htmlDati();

    $app.innerHTML = `
      <header class="testata"><div class="contenitore">
        <div>
          <div class="marchio">Maleducati Finanziari</div>
          <h1>${conMese ? 'Il tuo budget' : voci.find(v => v[0] === ui.vista)[2]}</h1>
        </div>
        ${conMese ? `<div class="selettore-mese">
          <button type="button" data-azione="mese-prec" aria-label="Mese precedente">‹</button>
          <span class="mese">${esc(nomeMese(ui.mese, true))}</span>
          <button type="button" data-azione="mese-succ" aria-label="Mese successivo">›</button>
        </div>` : ''}
      </div></header>
      <main class="pagina"><div class="contenitore">
        ${!archivioOk ? `<div class="banner"><span class="testo"><strong>Attenzione:</strong> questo browser non permette di salvare i dati (forse sei in navigazione in incognito). Quello che inserisci andrà perso alla chiusura.</span></div>` : ''}
        ${contenuto}
      </div></main>
      <nav class="menu"><div class="contenitore">
        ${voci.map(v => `<button type="button" data-vista="${v[0]}" class="${ui.vista === v[0] ? 'attivo' : ''}"><span class="ico">${v[1]}</span>${v[2]}</button>`).join('')}
      </div></nav>`;

    if (ui.vista === 'categorie') collegaInterruttoriCategorie();
    if (ui.vista === 'dati') collegaDati();
  }

  function htmlBannerBackup() {
    if (!serveBackup()) return '';
    const u = dati.impostazioni.ultimoBackup;
    return `<div class="banner"><span class="testo">💾 <strong>È il momento di fare una copia dei tuoi dati.</strong> ${u ? 'Ultimo backup: ' + esc(dataLunga(u)) + '.' : 'Non hai ancora fatto nessun backup.'} Ci vogliono 2 secondi e ti mette al sicuro.</span>
      <button type="button" class="btn btn-giallo btn-piccolo" data-azione="backup">Scarica la copia</button></div>`;
  }

  // ---------- Movimenti ----------
  function htmlMovimenti() {
    const fase = ui.fase;
    const movs = ordinaMovimenti(movimentiDelMese(ui.mese).filter(m => m.fase === fase));
    const spese = movs.filter(m => m.tipo === 'spesa' && !m.carta);
    const speseCarta = movs.filter(m => m.tipo === 'spesa' && m.carta);
    const entrate = movs.filter(m => m.tipo === 'entrata');
    const totCarta = speseCarta.reduce((t, m) => t + m.importo, 0);
    const mostraCarta = dati.impostazioni.usaCarta || speseCarta.length > 0;
    const somma = l => l.reduce((t, m) => t + m.importo, 0);
    const parola = fase === 'previsto' ? 'previste' : 'effettive';

    const riga = m => {
      const c = categoria(m.categoriaId);
      return `<li class="cliccabile" data-azione="modifica" data-id="${esc(m.id)}" tabindex="0">
        <span class="ico-cat">${esc(c.icona)}</span>
        <span class="dett"><span class="descr">${esc(m.descrizione || c.nome)}</span>
          <span class="sotto">${esc(dataBreve(m.data))} · ${esc(c.nome)}</span></span>
        <span class="importo">${euro(m.importo)}</span></li>`;
    };
    const elenco = (l, vuoto) => l.length ? `<ul class="elenco">${l.map(riga).join('')}</ul>` : `<div class="vuoto">${vuoto}</div>`;

    const rigaCarta = mostraCarta ? `<ul class="elenco"><li class="automatica">
        <span class="ico-cat">💳</span>
        <span class="dett"><span class="descr">Carta Di Credito</span>
          <span class="sotto">Si calcola da sola: sono le spese con la carta qui sopra</span></span>
        <span class="importo">${euro(totCarta)}</span></li></ul>` : '';

    return `
      ${htmlBannerBackup()}
      ${fase === 'previsto' ? window.MF_GUIDA.htmlScheda() : ''}
      <div class="linguette" role="tablist">
        <button type="button" role="tab" data-azione="fase" data-fase="previsto" class="${fase === 'previsto' ? 'attivo' : ''}">Previste</button>
        <button type="button" role="tab" data-azione="fase" data-fase="effettivo" class="${fase === 'effettivo' ? 'attivo' : ''}">Effettive</button>
      </div>
      <div class="spiegazione">${fase === 'previsto'
        ? '<strong>Qui pianifichi.</strong> Scrivi le spese e le entrate che prevedi per questo mese.'
        : '<strong>Qui tracci.</strong> Scrivi le spese e le entrate che fai davvero, man mano che succedono.'}</div>

      <section class="scheda">
        <div class="scheda-testa"><h2>Spese ${parola}</h2><span class="totale">${euro(somma(spese))}</span></div>
        ${elenco(spese, 'Nessuna spesa ancora.')}
        <button type="button" class="btn btn-primario btn-pieno" style="margin-top:8px" data-azione="nuovo" data-tipo="spesa">+ Aggiungi spesa</button>
      </section>

      ${mostraCarta ? `<section class="scheda">
        <div class="scheda-testa"><h2>💳 Spese con la carta</h2><span class="totale">${euro(totCarta)}</span></div>
        <p class="tenue piccolo">Le spese che ${fase === 'previsto' ? 'pensi di fare' : 'hai fatto'} con la carta di credito in questo mese. Ricorda: l'addebito della carta del mese scorso va tra le spese normali, nella categoria Debiti.</p>
        ${elenco(speseCarta, 'Nessuna spesa con la carta ancora.')}
        <button type="button" class="btn btn-secondario btn-pieno" style="margin-top:8px" data-azione="nuovo" data-tipo="spesa" data-carta="1">+ Aggiungi spesa con la carta</button>
      </section>` : ''}

      <section class="scheda">
        <div class="scheda-testa"><h2>Entrate ${parola}</h2><span class="totale">${euro(somma(entrate) + (mostraCarta ? totCarta : 0))}</span></div>
        ${elenco(entrate, 'Nessuna entrata ancora.')}
        ${rigaCarta}
        <button type="button" class="btn btn-primario btn-pieno" style="margin-top:8px" data-azione="nuovo" data-tipo="entrata">+ Aggiungi entrata</button>
      </section>`;
  }

  // ---------- Riepilogo ----------
  function htmlRiepilogo() {
    const r = calcolaRiepilogo(ui.mese);
    const saldoP = r.entrateTot.previsto - r.speseTot.previsto;
    const saldoE = r.entrateTot.effettivo - r.speseTot.effettivo;
    const risP = r.gruppi.risparmio.previsto, risE = r.gruppi.risparmio.effettivo;
    const movsMese = movimentiDelMese(ui.mese);
    const conCarta = dati.impostazioni.usaCarta || movsMese.some(m => m.carta);

    const cifra = (etichetta, p, e, classe, extraP, extraE) => `
      <div class="cifra ${classe || ''}">
        <div class="etichetta">${etichetta}</div>
        <div class="valore">${euro(p)}</div>
        <div class="sotto">previsto${extraP || ''}</div>
        <div class="valore" style="font-size:20px;margin-top:6px">${euro(e)}</div>
        <div class="sotto">effettivo${extraE || ''}</div>
      </div>`;

    const diffClasse = n => n < -0.004 ? 'negativo' : n > 0.004 ? 'positivo' : '';
    const diCui = n => conCarta && n ? `<span class="di-cui">di cui carta ${euro(n)}</span>` : '';

    // Righe delle spese, divise per gruppo
    let righeSpese = '';
    GRUPPI.forEach(g => {
      const cats = categorieDi('spesa', g.id).filter(c => c.attiva || r.spese[c.id]);
      // categorie con movimenti ma non più esistenti
      if (g.id === 'extra') {
        Object.keys(r.spese).forEach(id => { if (!dati.categorie.some(c => c.id === id)) cats.push(categoria(id)); });
      }
      if (!cats.length) return;
      const tg = r.gruppi[g.id];
      righeSpese += `<tr class="gruppo"><td>${esc(g.nome)}</td><td>${euro(tg.previsto)}</td><td>${euro(tg.effettivo)}</td><td class="${diffClasse(tg.previsto - tg.effettivo)}">${euro(tg.previsto - tg.effettivo)}</td></tr>`;
      cats.forEach(c => {
        const x = r.spese[c.id] || { previsto: 0, previstoCarta: 0, effettivo: 0, effettivoCarta: 0 };
        const d = x.previsto - x.effettivo;
        righeSpese += `<tr><td><span class="nome-cat"><span>${esc(c.icona)}</span>${esc(c.nome)}</span></td>
          <td>${euro(x.previsto)}${diCui(x.previstoCarta)}</td>
          <td>${euro(x.effettivo)}${diCui(x.effettivoCarta)}</td>
          <td class="${diffClasse(d)}">${euro(d)}</td></tr>`;
      });
    });

    // Righe delle entrate
    const catEntrate = categorieDi('entrata').filter(c => c.attiva || r.entrate[c.id]);
    if (r.entrate[CARTA.id]) catEntrate.push(CARTA);
    const righeEntrate = catEntrate.map(c => {
      const x = r.entrate[c.id] || { previsto: 0, effettivo: 0 };
      const d = x.effettivo - x.previsto;
      return `<tr><td><span class="nome-cat"><span>${esc(c.icona)}</span>${esc(c.nome)}</span>${c.automatica ? '<span class="di-cui">calcolata dalle spese con la carta</span>' : ''}</td>
        <td>${euro(x.previsto)}</td><td>${euro(x.effettivo)}</td><td class="${diffClasse(d)}">${euro(d)}</td></tr>`;
    }).join('');

    // Gruppi con percentuali (sul totale delle spese, come nel file Excel)
    const righeGruppi = GRUPPI.map(g => {
      const x = r.gruppi[g.id];
      return `<tr><td>${esc(g.nome)}</td>
        <td>${euro(x.previsto)}<span class="di-cui">${perc(x.previsto, r.speseTot.previsto)}</span></td>
        <td>${euro(x.effettivo)}<span class="di-cui">${perc(x.effettivo, r.speseTot.effettivo)}</span></td></tr>`;
    }).join('');

    return `
      ${htmlBannerBackup()}
      <div class="cifre">
        ${cifra('Entrate', r.entrateTot.previsto, r.entrateTot.effettivo)}
        ${cifra('Spese', r.speseTot.previsto, r.speseTot.effettivo)}
        ${cifra('Budget <span style="text-transform:none;font-weight:400">(entrate − spese)</span>', saldoP, saldoE, 'evidenza')}
        ${cifra('Risparmio', risP, risE, '', ' · ' + perc(risP, r.speseTot.previsto), ' · ' + perc(risE, r.speseTot.effettivo))}
      </div>

      <section class="scheda">
        <div class="scheda-testa"><h2>Come usi i tuoi soldi</h2></div>
        <table class="tabella">
          <thead><tr><th>Gruppo</th><th>Previsto</th><th>Effettivo</th></tr></thead>
          <tbody>${righeGruppi}
            <tr class="totale"><td>Totale spese</td><td>${euro(r.speseTot.previsto)}</td><td>${euro(r.speseTot.effettivo)}</td></tr>
          </tbody>
        </table>
        <p class="tenue piccolo" style="margin:8px 0 0">Le percentuali sono calcolate sul totale delle spese.</p>
      </section>

      <section class="scheda">
        <div class="scheda-testa"><h2>Spese</h2></div>
        <table class="tabella">
          <thead><tr><th>Categoria</th><th>Previste</th><th>Effettive</th><th>Differenza</th></tr></thead>
          <tbody>${righeSpese}
            <tr class="totale"><td>Totale</td><td>${euro(r.speseTot.previsto)}</td><td>${euro(r.speseTot.effettivo)}</td><td class="${diffClasse(r.speseTot.previsto - r.speseTot.effettivo)}">${euro(r.speseTot.previsto - r.speseTot.effettivo)}</td></tr>
          </tbody>
        </table>
        <p class="tenue piccolo" style="margin:8px 0 0">Differenza = previste − effettive. In rosso le categorie dove hai speso più del previsto.</p>
      </section>

      <section class="scheda">
        <div class="scheda-testa"><h2>Entrate</h2></div>
        <table class="tabella">
          <thead><tr><th>Tipo</th><th>Previste</th><th>Effettive</th><th>Differenza</th></tr></thead>
          <tbody>${righeEntrate}
            <tr class="totale"><td>Totale</td><td>${euro(r.entrateTot.previsto)}</td><td>${euro(r.entrateTot.effettivo)}</td><td class="${diffClasse(r.entrateTot.effettivo - r.entrateTot.previsto)}">${euro(r.entrateTot.effettivo - r.entrateTot.previsto)}</td></tr>
          </tbody>
        </table>
        <p class="tenue piccolo" style="margin:8px 0 0">Differenza = effettive − previste.</p>
      </section>`;
  }

  // ---------- Categorie ----------
  function htmlRigaCategoria(c, conModifica) {
    const id = esc(c.id);
    return `<div class="riga-cat ${c.attiva ? '' : 'spenta'}">
      <span class="ico-cat">${esc(c.icona)}</span>
      <span><span class="nome">${esc(c.nome)}</span>${c.personalizzata ? '<span class="etichetta-mini">tua</span>' : ''}
        ${c.descrizione ? `<span class="descrizione" style="display:block">${esc(c.descrizione)}</span>` : ''}
        ${c.fissa ? '<span class="descrizione" style="display:block"><em>Sempre attiva: è il cuore del metodo.</em></span>' : ''}</span>
      <span class="azioni">
        ${conModifica && c.personalizzata ? `<button type="button" class="btn-icona" data-azione="modifica-cat" data-id="${id}" aria-label="Modifica ${esc(c.nome)}">✏️</button>` : ''}
        <label class="interruttore" title="${c.attiva ? 'Attiva' : 'Spenta'}">
          <input type="checkbox" data-interruttore="${id}" ${c.attiva ? 'checked' : ''} ${c.fissa ? 'disabled' : ''} aria-label="${esc(c.nome)} attiva">
          <span></span></label>
      </span></div>`;
  }

  function htmlElencoCategorie(conModifica) {
    let html = '';
    GRUPPI.forEach(g => {
      const cats = categorieDi('spesa', g.id);
      if (!cats.length) return;
      html += `<section class="scheda"><div class="scheda-testa"><h3>${esc(g.nome)}</h3></div>${cats.map(c => htmlRigaCategoria(c, conModifica)).join('')}</section>`;
    });
    html += `<section class="scheda"><div class="scheda-testa"><h3>Entrate</h3></div>${categorieDi('entrata').map(c => htmlRigaCategoria(c, conModifica)).join('')}
      ${dati.impostazioni.usaCarta ? `<div class="riga-cat"><span class="ico-cat">💳</span><span><span class="nome">Carta Di Credito</span><span class="descrizione" style="display:block">${esc(CARTA.descrizione)}</span></span><span></span></div>` : ''}
    </section>`;
    return html;
  }

  function htmlCategorie() {
    return `
      <section class="scheda">
        <div class="scheda-testa"><h3>💳 Carta di credito</h3>
          <label class="interruttore"><input type="checkbox" data-azione-carta ${dati.impostazioni.usaCarta ? 'checked' : ''} aria-label="Uso la carta di credito"><span></span></label>
        </div>
        <p class="tenue piccolo" style="margin:0">Accendila se usi la carta di credito: avrai una sezione per le spese con la carta, e l'entrata "Carta Di Credito" si calcolerà da sola.</p>
      </section>
      <div class="fila-pulsanti" style="margin-bottom:14px">
        <button type="button" class="btn btn-primario" data-azione="nuova-cat">+ Crea una nuova categoria</button>
      </div>
      <p class="tenue piccolo">Spegni le categorie che non ti servono: spariscono dai menu, ma i movimenti già inseriti restano salvati e continuano a contare nel riepilogo.</p>
      ${htmlElencoCategorie(true)}`;
  }

  function collegaInterruttoriCategorie() {
    $app.querySelectorAll('[data-interruttore]').forEach(inp => inp.addEventListener('change', async () => {
      const c = dati.categorie.find(x => x.id === inp.dataset.interruttore);
      if (!c || c.fissa) return;
      if (!inp.checked) {
        const n = quantiMovimenti(c.id);
        if (n > 0) {
          const ok = await chiedi('Spegnere "' + c.nome + '"?',
            `<p>In questa categoria ci sono <strong>${n} ${n === 1 ? 'movimento' : 'movimenti'}</strong>. Restano salvati e continuano a contare nel riepilogo dei mesi in cui ci sono.</p><p>La categoria non comparirà più nei menu per i nuovi movimenti.</p>`,
            { ok: 'Spegni' });
          if (!ok) { inp.checked = true; return; }
        }
      }
      c.attiva = inp.checked;
      salva();
      if (dati.impostazioni.benvenutoFatto) renderPrincipale(); else renderBenvenuto();
    }));
    const carta = $app.querySelector('[data-azione-carta]');
    if (carta) carta.addEventListener('change', () => {
      dati.impostazioni.usaCarta = carta.checked; salva(); renderPrincipale();
      mostraAvviso(carta.checked ? 'Carta di credito attivata' : 'Carta di credito disattivata');
    });
  }

  // ---------- Backup ----------
  function htmlDati() {
    const u = dati.impostazioni.ultimoBackup;
    const installata = eInstallata();
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    return `
      ${htmlBannerBackup()}
      ${dati.profilo ? `<section class="scheda">
        <h3 style="margin-bottom:6px">👤 Il tuo profilo</h3>
        <p class="piccolo">${esc(testoProfilo(dati.profilo))}</p>
        <button type="button" class="btn btn-secondario" data-azione="cambia-profilo">Cambia</button>
      </section>` : ''}
      <section class="scheda">
        <h3 style="margin-bottom:6px">💾 Fai una copia dei tuoi dati</h3>
        <p class="piccolo">I tuoi dati sono salvati <strong>solo su questo dispositivo</strong>. Scarica una copia ogni mese, per esempio quando fai la retrospettiva: se cambi telefono o il browser cancella i dati, con la copia recuperi tutto.</p>
        <p class="tenue piccolo">${u ? 'Ultima copia: ' + esc(dataLunga(u)) : 'Non hai ancora fatto nessuna copia.'}</p>
        <button type="button" class="btn btn-primario" data-azione="backup">Scarica la copia</button>
      </section>

      <section class="scheda">
        <h3 style="margin-bottom:6px">♻️ Recupera i dati da una copia</h3>
        <p class="piccolo">Carica un file di copia scaricato in precedenza (anche da un altro dispositivo). <strong>Sostituisce</strong> tutti i dati presenti qui.</p>
        <label class="btn btn-secondario">Scegli il file di copia<input type="file" accept=".json,application/json" data-file="ripristina" hidden></label>
      </section>

      <section class="scheda">
        <h3 style="margin-bottom:6px">📗 Scarica in Excel</h3>
        <p class="piccolo">Un file Excel con tutti i tuoi movimenti e il riepilogo del mese che stai guardando (${esc(nomeMese(ui.mese))}).</p>
        <button type="button" class="btn btn-secondario" data-azione="esporta-excel">Scarica il file Excel</button>
      </section>

      <section class="scheda">
        <h3 style="margin-bottom:6px">📥 Importa dal file Excel del corso</h3>
        <p class="piccolo">Hai già compilato il file Excel del budget? Caricalo qui: spese, entrate e spese con la carta vengono aggiunte all'app, ognuna nel suo mese.</p>
        <label class="btn btn-secondario">Scegli il file Excel<input type="file" accept=".xlsx,.xls" data-file="importa-excel" hidden></label>
      </section>

      <section class="scheda">
        <h3 style="margin-bottom:6px">⏰ Promemoria nel calendario</h3>
        <p class="piccolo">I Rituali di Ricchezza funzionano se diventano un'abitudine. Aggiungi i promemoria al calendario del telefono: ognuno ha il link per aprire l'app. Se poi vuoi cambiare l'orario o toglierli, lo fai direttamente dal calendario.</p>
        ${Object.keys(PROMEMORIA).map(id => {
          const p = PROMEMORIA[id];
          return `<div class="promemoria">
            <strong>${p.icona} ${esc(p.nome)}</strong>
            <p class="piccolo">${esc(p.quando)}: <em>"${esc(p.titolo)}"</em></p>
            <label class="campo" style="max-width:160px"><span>A che ora?</span>
              <input type="time" data-ora-promemoria="${id}" value="21:00"></label>
            <div class="fila-pulsanti">
              <button type="button" class="btn btn-piccolo ${ios ? 'btn-primario' : 'btn-secondario'}" data-azione="promemoria-ics" data-promemoria="${id}">${ios ? 'Aggiungi al calendario' : 'iPhone e altri calendari'}</button>
              <button type="button" class="btn btn-piccolo ${ios ? 'btn-secondario' : 'btn-primario'}" data-azione="promemoria-google" data-promemoria="${id}">Google Calendar</button>
            </div>
          </div>`;
        }).join('')}
      </section>

      <section class="scheda">
        <h3 style="margin-bottom:6px">📱 Installa l'app sul telefono</h3>
        ${installata ? '<p class="piccolo">✅ L\'app è installata su questo dispositivo.</p>' : `
          <p class="piccolo">Mettila sulla schermata Home: la apri come un'app normale e il telefono non cancella i tuoi dati.</p>
          ${promptInstallazione ? '<button type="button" class="btn btn-primario" data-azione="installa">Installa l\'app</button>' : ''}
          ${ios ? '<p class="piccolo"><strong>Su iPhone:</strong> apri questa pagina con Safari, tocca il pulsante Condividi (il quadrato con la freccia verso l\'alto) e scegli <em>Aggiungi alla schermata Home</em>.</p>'
                : '<p class="piccolo"><strong>Su Android:</strong> apri il menu del browser (i tre puntini) e scegli <em>Installa app</em> o <em>Aggiungi a schermata Home</em>.</p>'}`}
      </section>

      <section class="scheda">
        <h3 style="margin-bottom:6px">🗑️ Cancella tutto</h3>
        <p class="piccolo">Elimina tutti i dati da questo dispositivo. Fai prima una copia se vuoi conservarli.</p>
        <button type="button" class="btn btn-pericolo" data-azione="cancella-tutto">Cancella tutti i dati</button>
      </section>`;
  }

  function collegaDati() {
    $app.querySelectorAll('input[type=file][data-file]').forEach(inp => inp.addEventListener('change', () => {
      const f = inp.files && inp.files[0];
      inp.value = '';
      if (!f) return;
      if (inp.dataset.file === 'ripristina') ripristinaBackup(f);
      else importaExcel(f);
    }));
  }

  // =====================================================================
  // Finestra per inserire o modificare un movimento
  // =====================================================================

  function apriMovimento(opzioni) {
    // opzioni: { id } per modificare, oppure { tipo, carta } per un nuovo movimento
    const esistente = opzioni.id ? dati.movimenti.find(m => m.id === opzioni.id) : null;
    const tipo = esistente ? esistente.tipo : opzioni.tipo;
    const carta = esistente ? !!esistente.carta : !!opzioni.carta;
    const fase = esistente ? esistente.fase : ui.fase;
    const dataPredefinita = meseDi(oggiISO()) === ui.mese ? oggiISO() : ui.mese + '-01';

    // Menu delle categorie: solo quelle attive (più quella già scelta, se ora è spenta)
    let opzioniCat = '';
    const voce = c => `<option value="${esc(c.id)}" ${esistente && esistente.categoriaId === c.id ? 'selected' : ''}>${esc(c.icona + ' ' + c.nome)}${c.attiva ? '' : ' (spenta)'}</option>`;
    const visibile = c => c.attiva || (esistente && esistente.categoriaId === c.id);
    if (tipo === 'spesa') {
      GRUPPI.forEach(g => {
        if (carta && g.id === 'risparmio') return; // con la carta non si risparmia
        const cats = categorieDi('spesa', g.id).filter(visibile);
        if (cats.length) opzioniCat += `<optgroup label="${esc(g.nome)}">${cats.map(voce).join('')}</optgroup>`;
      });
    } else {
      opzioniCat = categorieDi('entrata').filter(visibile).map(voce).join('');
    }

    const titolo = (esistente ? 'Modifica ' : 'Nuova ') + (tipo === 'spesa' ? (carta ? 'spesa con la carta' : 'spesa') : 'entrata');
    const faseTesto = fase === 'previsto' ? (tipo === 'spesa' ? 'prevista' : 'prevista') : 'effettiva';

    $finestra.innerHTML = `<form class="corpo" id="form-movimento" novalidate>
      <h2>${esc(titolo)} <span class="tenue" style="font-size:15px">· ${faseTesto}</span></h2>
      <label class="campo"><span>Importo (€)</span>
        <input name="importo" inputmode="decimal" autocomplete="off" placeholder="es. 45,90" value="${esistente ? esc(String(esistente.importo).replace('.', ',')) : ''}" required></label>
      <label class="campo"><span>Categoria</span>
        <select name="categoria" required><option value="">Scegli…</option>${opzioniCat}</select>
        <div class="aiuto" id="aiuto-categoria"></div></label>
      <label class="campo"><span>Descrizione <span class="tenue">(facoltativa)</span></span>
        <input name="descrizione" maxlength="80" autocomplete="off" placeholder="${tipo === 'spesa' ? 'es. Spesa al supermercato' : 'es. Stipendio di marzo'}" value="${esistente ? esc(esistente.descrizione) : ''}"></label>
      <label class="campo"><span>Data</span>
        <input type="date" name="data" value="${esc(esistente ? esistente.data : dataPredefinita)}" required></label>
      <div class="errore" id="errore-movimento"></div>
      <div class="piede">
        ${esistente ? '<button type="button" class="btn btn-pericolo sinistra" data-elimina>Elimina</button>' : ''}
        <button type="button" class="btn btn-tenue" data-chiudi>Annulla</button>
        <button type="submit" class="btn btn-primario">Salva</button>
      </div>
    </form>`;

    const form = $finestra.querySelector('form');
    const aiuto = $finestra.querySelector('#aiuto-categoria');
    const mostraAiuto = () => {
      const c = dati.categorie.find(x => x.id === form.categoria.value);
      aiuto.textContent = c && c.descrizione ? c.descrizione.replace(/^\(nuova\)\s*/, '') : '';
    };
    form.categoria.addEventListener('change', mostraAiuto);
    mostraAiuto();

    $finestra.querySelector('[data-chiudi]').addEventListener('click', () => $finestra.close());
    const btnElimina = $finestra.querySelector('[data-elimina]');
    if (btnElimina) btnElimina.addEventListener('click', async () => {
      if (!await chiedi('Eliminare il movimento?', '<p>Non si può annullare.</p>', { ok: 'Elimina', pericolo: true })) return;
      dati.movimenti = dati.movimenti.filter(m => m.id !== esistente.id);
      salva(); $finestra.close(); renderPrincipale(); mostraAvviso('Movimento eliminato');
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      const $err = $finestra.querySelector('#errore-movimento');
      const importo = leggiImporto(form.importo.value);
      if (!isFinite(importo) || importo <= 0) { $err.textContent = 'Scrivi un importo valido, per esempio 45,90'; form.importo.focus(); return; }
      if (!form.categoria.value) { $err.textContent = 'Scegli una categoria'; form.categoria.focus(); return; }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(form.data.value)) { $err.textContent = 'Scegli una data'; form.data.focus(); return; }
      const valori = {
        importo: Math.round(importo * 100) / 100,
        categoriaId: form.categoria.value,
        descrizione: form.descrizione.value.trim(),
        data: form.data.value
      };
      if (esistente) Object.assign(esistente, valori);
      else dati.movimenti.push(Object.assign({ id: nuovoId(), creato: Date.now(), tipo, fase, carta }, valori));
      salva();
      $finestra.close();
      renderPrincipale();
      mostraAvviso(meseDi(valori.data) !== ui.mese ? 'Salvato in ' + nomeMese(meseDi(valori.data)) : 'Salvato');
    });

    $finestra.showModal();
    setTimeout(() => form.importo.focus(), 50);
  }

  // =====================================================================
  // Finestra per creare o modificare una categoria personalizzata
  // =====================================================================

  function apriCategoria(id) {
    const esistente = id ? dati.categorie.find(c => c.id === id) : null;
    const tipo = esistente ? esistente.tipo : 'spesa';
    const iconaScelta = esistente ? esistente.icona : window.MF_ICONE[0];

    $finestra.innerHTML = `<form class="corpo" id="form-categoria" novalidate>
      <h2>${esistente ? 'Modifica categoria' : 'Nuova categoria'}</h2>
      ${esistente ? '' : `<div class="campo"><span style="display:block;font-weight:600;font-size:14px;margin-bottom:5px">È una spesa o un'entrata?</span>
        <div class="linguette" style="margin:0">
          <button type="button" data-tipo="spesa" class="attivo">Spesa</button>
          <button type="button" data-tipo="entrata">Entrata</button>
        </div></div>`}
      <label class="campo"><span>Nome</span>
        <input name="nome" maxlength="40" autocomplete="off" placeholder="es. Animali domestici" value="${esistente ? esc(esistente.nome) : ''}" required></label>
      <label class="campo" id="campo-gruppo" ${tipo === 'entrata' ? 'hidden' : ''}><span>Gruppo</span>
        <select name="gruppo">
          ${GRUPPI.filter(g => g.id !== 'risparmio').map(g => `<option value="${g.id}" ${(esistente ? esistente.gruppo : 'extra') === g.id ? 'selected' : ''}>${esc(g.nome)}</option>`).join('')}
        </select>
        <div class="aiuto">Serve per calcolare quanto spendi per sopravvivere, per le cose importanti e per gli extra.</div></label>
      <div class="campo"><span style="display:block;font-weight:600;font-size:14px;margin-bottom:5px">Icona</span>
        <div class="scelta-icone">${window.MF_ICONE.map(i => `<label><input type="radio" name="icona" value="${esc(i)}" ${i === iconaScelta ? 'checked' : ''}><span>${esc(i)}</span></label>`).join('')}</div></div>
      <label class="campo"><span>Cosa ci va dentro <span class="tenue">(facoltativo)</span></span>
        <input name="descrizione" maxlength="160" autocomplete="off" placeholder="es. Cibo, veterinario, toelettatura" value="${esistente ? esc(esistente.descrizione || '') : ''}"></label>
      <div class="errore" id="errore-categoria"></div>
      <div class="piede">
        ${esistente ? '<button type="button" class="btn btn-pericolo sinistra" data-elimina>Elimina</button>' : ''}
        <button type="button" class="btn btn-tenue" data-chiudi>Annulla</button>
        <button type="submit" class="btn btn-primario">Salva</button>
      </div>
    </form>`;

    const form = $finestra.querySelector('form');
    let tipoScelto = tipo;
    $finestra.querySelectorAll('[data-tipo]').forEach(b => b.addEventListener('click', () => {
      tipoScelto = b.dataset.tipo;
      $finestra.querySelectorAll('[data-tipo]').forEach(x => x.classList.toggle('attivo', x === b));
      $finestra.querySelector('#campo-gruppo').hidden = tipoScelto === 'entrata';
    }));
    $finestra.querySelector('[data-chiudi]').addEventListener('click', () => $finestra.close());

    const btnElimina = $finestra.querySelector('[data-elimina]');
    if (btnElimina) btnElimina.addEventListener('click', async () => {
      const n = quantiMovimenti(esistente.id);
      if (n > 0) {
        await chiedi('Non si può eliminare', `<p>In questa categoria ci sono <strong>${n} ${n === 1 ? 'movimento' : 'movimenti'}</strong>. Se non ti serve più, spegnila: i movimenti restano salvati.</p>`, { soloOk: true, ok: 'Ho capito' });
        return;
      }
      if (!await chiedi('Eliminare "' + esistente.nome + '"?', '<p>La categoria verrà eliminata.</p>', { ok: 'Elimina', pericolo: true })) return;
      dati.categorie = dati.categorie.filter(c => c.id !== esistente.id);
      salva(); $finestra.close(); renderPrincipale(); mostraAvviso('Categoria eliminata');
    });

    form.addEventListener('submit', e => {
      e.preventDefault();
      const $err = $finestra.querySelector('#errore-categoria');
      const nome = form.nome.value.trim().replace(/\s+/g, ' ');
      if (!nome) { $err.textContent = 'Dai un nome alla categoria'; form.nome.focus(); return; }
      const doppia = dati.categorie.some(c => c.tipo === tipoScelto && c.id !== (esistente && esistente.id) && c.nome.toLowerCase() === nome.toLowerCase());
      if (doppia || nome.toLowerCase() === CARTA.nome.toLowerCase()) { $err.textContent = 'Esiste già una categoria con questo nome'; form.nome.focus(); return; }
      const valori = {
        nome,
        icona: (form.querySelector('input[name=icona]:checked') || {}).value || '🏷️',
        descrizione: form.descrizione.value.trim(),
        gruppo: tipoScelto === 'spesa' ? form.gruppo.value : undefined
      };
      if (esistente) Object.assign(esistente, valori);
      else dati.categorie.push(Object.assign({ id: 'mia-' + nuovoId(), tipo: tipoScelto, attiva: true, personalizzata: true }, valori));
      salva(); $finestra.close(); renderPrincipale();
      mostraAvviso(esistente ? 'Categoria aggiornata' : 'Categoria creata');
    });

    $finestra.showModal();
  }

  // =====================================================================
  // Backup (file .json)
  // =====================================================================

  function scaricaBackup() {
    const copia = { app: 'mf-budget', versione: 1, esportatoIl: new Date().toISOString(), dati };
    scaricaFile('copia-budget-mf-' + oggiISO() + '.json', JSON.stringify(copia, null, 2), 'application/json');
    dati.impostazioni.ultimoBackup = new Date().toISOString();
    salva(); renderPrincipale();
    mostraAvviso('Copia scaricata: conservala in un posto sicuro');
  }

  // ---------- Promemoria nel calendario ----------
  const LINK_APP = 'https://app.maleducatifinanziari.com';
  // regola: la ripetizione nel formato dei calendari
  // giorno(anno, mese): il giorno del mese in cui cade il promemoria (null = ogni giorno)
  const PROMEMORIA = {
    spese: {
      icona: '✍️', nome: 'Tracciare le spese', quando: 'Ogni giorno',
      titolo: 'Hai segnato le spese di oggi?',
      testo: 'Bastano due minuti: apri l\'app del budget e segna le spese effettive di oggi.',
      regola: 'RRULE:FREQ=DAILY',
      giorno: null
    },
    budget: {
      icona: '📝', nome: 'Fare il budget', quando: 'Due giorni prima della fine del mese',
      titolo: 'È ora di fare il budget del mese nuovo',
      testo: 'Il mese sta per finire: prenditi un momento per fare il budget del mese che arriva. Apri l\'app e segui il percorso guidato.',
      // -3 = terzultimo giorno del mese, cioè due giorni prima dell'ultimo (es. 29 su 31)
      regola: 'RRULE:FREQ=MONTHLY;BYMONTHDAY=-3',
      giorno: (anno, mese) => new Date(anno, mese + 1, 0).getDate() - 2
    },
    retro: {
      icona: '🔍', nome: 'Fare la retrospettiva', quando: 'Il 2 di ogni mese',
      titolo: 'È il momento della retrospettiva',
      testo: 'Guarda com\'è andato il mese appena chiuso: confronta spese previste ed effettive nel Riepilogo dell\'app e chiediti cosa vuoi tenere e cosa cambiare.',
      regola: 'RRULE:FREQ=MONTHLY;BYMONTHDAY=2',
      giorno: () => 2
    }
  };

  // Prima data e ora del promemoria: la prossima volta che cade, a partire da adesso
  function inizioPromemoria(id) {
    const p = PROMEMORIA[id];
    const campo = document.querySelector('[data-ora-promemoria="' + id + '"]');
    const [h, m] = ((campo && campo.value) || '21:00').split(':').map(Number);
    const adesso = new Date();
    for (let i = 0; i < 3; i++) {
      const d = new Date(adesso.getFullYear(), adesso.getMonth() + (p.giorno ? i : 0), 1);
      d.setDate(p.giorno ? p.giorno(d.getFullYear(), d.getMonth()) : adesso.getDate() + i);
      d.setHours(h || 0, m || 0, 0, 0);
      if (d > adesso) return d;
    }
  }

  // Data e ora nel formato dei calendari (es. 20261203T210000), con l'ora locale
  function formatoCalendario(d) {
    const pad = n => String(n).padStart(2, '0');
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00';
  }

  // File .ics: lo aprono il calendario di iPhone, Outlook e quasi tutti gli altri
  function promemoriaIcs(id) {
    const p = PROMEMORIA[id];
    const inizio = inizioPromemoria(id);
    const fine = new Date(inizio.getTime() + 5 * 60000);
    const testoIcs = s => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1');
    const adesso = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    const righe = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Maleducati Finanziari//Budget//IT',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:promemoria-' + id + '-' + Date.now() + '@maleducatifinanziari.com',
      'DTSTAMP:' + adesso,
      'DTSTART:' + formatoCalendario(inizio),
      'DTEND:' + formatoCalendario(fine),
      p.regola,
      'SUMMARY:' + testoIcs(p.titolo),
      'DESCRIPTION:' + testoIcs(p.testo + '\n' + LINK_APP).replace(/\n/g, '\\n'),
      'URL:' + LINK_APP,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + testoIcs(p.titolo), 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ];
    scaricaFile('promemoria-' + id + '.ics', righe.join('\r\n') + '\r\n', 'text/calendar;charset=utf-8');
    mostraAvviso('Apri il file scaricato per aggiungerlo al calendario');
  }

  // Google Calendar: apre la pagina di creazione dell'evento già compilata
  function promemoriaGoogle(id) {
    const p = PROMEMORIA[id];
    const inizio = inizioPromemoria(id);
    const fine = new Date(inizio.getTime() + 5 * 60000);
    const parametri = new URLSearchParams({
      action: 'TEMPLATE',
      text: p.titolo,
      details: p.testo + '\n' + LINK_APP,
      dates: formatoCalendario(inizio) + '/' + formatoCalendario(fine),
      recur: p.regola,
      ctz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Rome'
    });
    window.open('https://calendar.google.com/calendar/render?' + parametri.toString(), '_blank', 'noopener');
  }

  function ripristinaBackup(file) {
    const lettore = new FileReader();
    lettore.onload = async () => {
      let copia;
      try { copia = JSON.parse(lettore.result); } catch (e) { copia = null; }
      const d = copia && copia.app === 'mf-budget' && copia.dati;
      if (!d || !Array.isArray(d.movimenti) || !Array.isArray(d.categorie)) {
        await chiedi('File non valido', '<p>Questo file non è una copia dell\'app del budget.</p>', { soloOk: true, ok: 'Ok' });
        return;
      }
      const ok = await chiedi('Recuperare questa copia?',
        `<p>La copia è del <strong>${esc(dataLunga(copia.esportatoIl || Date.now()))}</strong> e contiene <strong>${d.movimenti.length} movimenti</strong>.</p><p>Tutti i dati presenti ora su questo dispositivo verranno <strong>sostituiti</strong>.</p>`,
        { ok: 'Recupera', pericolo: true });
      if (!ok) return;
      dati = completaDati(d);
      dati.impostazioni.benvenutoFatto = true;
      salva(); renderPrincipale();
      mostraAvviso('Dati recuperati');
    };
    lettore.readAsText(file);
  }

  // =====================================================================
  // Excel: esportazione
  // =====================================================================

  async function esportaExcel() {
    let XLSX;
    try { XLSX = await caricaSheetJS(); } catch (e) { mostraAvviso(e.message); return; }
    const wb = XLSX.utils.book_new();

    // Foglio con il riepilogo del mese visualizzato
    const r = calcolaRiepilogo(ui.mese);
    const righe = [['Riepilogo ' + nomeMese(ui.mese)], [], ['SPESE', 'Previste', 'Effettive', 'Differenza']];
    GRUPPI.forEach(g => {
      const cats = categorieDi('spesa', g.id).filter(c => c.attiva || r.spese[c.id]);
      if (!cats.length) return;
      righe.push([g.nome.toUpperCase(), r.gruppi[g.id].previsto, r.gruppi[g.id].effettivo, r.gruppi[g.id].previsto - r.gruppi[g.id].effettivo]);
      cats.forEach(c => {
        const x = r.spese[c.id] || { previsto: 0, effettivo: 0 };
        righe.push(['   ' + c.nome, x.previsto, x.effettivo, x.previsto - x.effettivo]);
      });
    });
    righe.push(['TOTALE SPESE', r.speseTot.previsto, r.speseTot.effettivo, r.speseTot.previsto - r.speseTot.effettivo], []);
    righe.push(['ENTRATE', 'Previste', 'Effettive', 'Differenza']);
    const catE = categorieDi('entrata').filter(c => c.attiva || r.entrate[c.id]);
    if (r.entrate[CARTA.id]) catE.push(CARTA);
    catE.forEach(c => {
      const x = r.entrate[c.id] || { previsto: 0, effettivo: 0 };
      righe.push(['   ' + c.nome, x.previsto, x.effettivo, x.effettivo - x.previsto]);
    });
    righe.push(['TOTALE ENTRATE', r.entrateTot.previsto, r.entrateTot.effettivo, r.entrateTot.effettivo - r.entrateTot.previsto], []);
    righe.push(['BUDGET (entrate − spese)', r.entrateTot.previsto - r.speseTot.previsto, r.entrateTot.effettivo - r.speseTot.effettivo]);
    const ws1 = XLSX.utils.aoa_to_sheet(righe);
    ws1['!cols'] = [{ wch: 34 }, { wch: 14 }, { wch: 14 }, { wch: 14 }];
    formatoEuro(XLSX, ws1, [1, 2, 3]);
    XLSX.utils.book_append_sheet(wb, ws1, 'Riepilogo ' + ui.mese);

    // Foglio con tutti i movimenti
    const movs = ordinaMovimenti(dati.movimenti);
    const tab = [['Mese', 'Previsto/Effettivo', 'Tipo', 'Pagato con', 'Data', 'Importo', 'Descrizione', 'Categoria', 'Gruppo']];
    movs.forEach(m => {
      const c = categoria(m.categoriaId);
      const g = GRUPPI.find(x => x.id === c.gruppo);
      const [a, me, gi] = m.data.split('-').map(Number);
      tab.push([m.data.slice(0, 7), m.fase === 'previsto' ? 'Previsto' : 'Effettivo', m.tipo === 'spesa' ? 'Spesa' : 'Entrata',
        m.carta ? 'Carta di credito' : '', new Date(Date.UTC(a, me - 1, gi)), m.importo, m.descrizione, c.nome, m.tipo === 'spesa' && g ? g.nome : '']);
    });
    const ws2 = XLSX.utils.aoa_to_sheet(tab, { cellDates: true, dateNF: 'dd/mm/yyyy' });
    ws2['!cols'] = [{ wch: 9 }, { wch: 17 }, { wch: 9 }, { wch: 16 }, { wch: 12 }, { wch: 12 }, { wch: 32 }, { wch: 26 }, { wch: 24 }];
    formatoEuro(XLSX, ws2, [5]);
    XLSX.utils.book_append_sheet(wb, ws2, 'Movimenti');

    XLSX.writeFile(wb, 'budget-mf-' + oggiISO() + '.xlsx');
    mostraAvviso('File Excel scaricato');
  }

  function formatoEuro(XLSX, ws, colonne) {
    const area = XLSX.utils.decode_range(ws['!ref']);
    for (let r = area.s.r; r <= area.e.r; r++) {
      colonne.forEach(c => {
        const cella = ws[XLSX.utils.encode_cell({ r, c })];
        if (cella && cella.t === 'n') cella.z = '#,##0.00 €';
      });
    }
  }

  // =====================================================================
  // Excel: importazione dai file del corso
  // =====================================================================

  // Converte una data di Excel (numero, testo o data) in AAAA-MM-GG
  function dataDaExcel(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number' && v > 20000 && v < 80000) {
      const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000);
      return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
    }
    if (v instanceof Date && !isNaN(v)) {
      return v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0');
    }
    const s = String(v).trim();
    let m = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/);
    if (m) {
      const anno = m[3].length === 2 ? '20' + m[3] : m[3];
      return anno + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
    }
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? m[1] + '-' + m[2] + '-' + m[3] : null;
  }

  async function importaExcel(file) {
    let XLSX;
    try { XLSX = await caricaSheetJS(); } catch (e) { mostraAvviso(e.message); return; }
    let wb;
    try { wb = XLSX.read(await file.arrayBuffer(), { type: 'array' }); } catch (e) {
      await chiedi('File non leggibile', '<p>Non riesco ad aprire questo file. Assicurati che sia un file Excel (.xlsx).</p>', { soloOk: true, ok: 'Ok' });
      return;
    }
    const foglio = nome => {
      const n = wb.SheetNames.find(x => x.trim().toLowerCase() === nome.toLowerCase());
      return n ? XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: null }) : null;
    };
    if (!foglio('Previste') && !foglio('Effettive')) {
      await chiedi('File non riconosciuto', '<p>Questo non sembra il file Excel del budget del corso: mancano i fogli "Previste" ed "Effettive".</p>', { soloOk: true, ok: 'Ok' });
      return;
    }

    // Trova la categoria dell'app corrispondente al nome scritto nel file
    const norm = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ');
    const alias = { 'entrate partita iva': 'entrate p.iva' };
    const nuoveCategorie = [];
    function trovaCategoria(nome, tipo) {
      let n = norm(nome);
      if (!n) return tipo === 'spesa' ? 'altro' : 'altre-entrate';
      n = alias[n] || n;
      const c = dati.categorie.concat(nuoveCategorie).find(x => x.tipo === tipo && norm(x.nome) === n);
      if (c) return c.id;
      const nuova = { id: 'mia-' + nuovoId(), tipo, nome: String(nome).trim(), icona: '🏷️', descrizione: 'Importata dal file Excel', attiva: true, personalizzata: true, gruppo: tipo === 'spesa' ? 'extra' : undefined };
      nuoveCategorie.push(nuova);
      return nuova.id;
    }

    const trovati = [];
    let saltateCarta = 0;
    const meseRiserva = ui.mese + '-01';
    function aggiungi(riga, colData, colImporto, colDescr, colCat, tipo, fase, carta) {
      if (!riga) return;
      const importo = leggiImporto(riga[colImporto]);
      if (!isFinite(importo) || importo <= 0) return;
      if (tipo === 'entrata' && norm(riga[colCat]) === 'carta di credito') { saltateCarta++; return; }
      trovati.push({
        id: nuovoId(), creato: Date.now() + trovati.length, tipo, fase, carta,
        data: dataDaExcel(riga[colData]) || meseRiserva,
        importo: Math.round(importo * 100) / 100,
        descrizione: riga[colDescr] == null ? '' : String(riga[colDescr]).trim().slice(0, 80),
        categoriaId: trovaCategoria(riga[colCat], tipo)
      });
    }

    // Fogli "Previste" ed "Effettive": spese in B-E, entrate in G-J, dalla riga 5
    [['Previste', 'previsto'], ['Effettive', 'effettivo']].forEach(([nome, fase]) => {
      const righe = foglio(nome);
      if (!righe) return;
      for (let i = 4; i < righe.length; i++) {
        aggiungi(righe[i], 1, 2, 3, 4, 'spesa', fase, false);
        aggiungi(righe[i], 6, 7, 8, 9, 'entrata', fase, false);
      }
    });
    // Fogli della carta di credito: A-D, dopo la riga con l'intestazione "Data"
    [['Spese Previste Carta Credito', 'previsto'], ['Spese Effettive Carta Credito', 'effettivo']].forEach(([nome, fase]) => {
      const righe = foglio(nome);
      if (!righe) return;
      const inizio = righe.findIndex(r => r && norm(r[0]) === 'data');
      for (let i = inizio + 1; i < righe.length; i++) aggiungi(righe[i], 0, 1, 2, 3, 'spesa', fase, true);
    });

    if (!trovati.length) {
      await chiedi('Nessun movimento trovato', '<p>Il file è quello giusto, ma non contiene spese o entrate compilate.</p>', { soloOk: true, ok: 'Ok' });
      return;
    }

    const conta = f => trovati.filter(f).length;
    const mesi = Array.from(new Set(trovati.map(m => meseDi(m.data)))).sort();
    const usate = nuoveCategorie.filter(c => trovati.some(m => m.categoriaId === c.id));
    const ok = await chiedi('Importare questi movimenti?', `
      <p>Nel file ho trovato:</p>
      <ul>
        <li><strong>${conta(m => m.tipo === 'spesa' && !m.carta)}</strong> spese</li>
        <li><strong>${conta(m => m.tipo === 'entrata')}</strong> entrate</li>
        ${conta(m => m.carta) ? `<li><strong>${conta(m => m.carta)}</strong> spese con la carta di credito</li>` : ''}
      </ul>
      <p>Mesi: ${mesi.map(m => esc(nomeMese(m))).join(', ')}.</p>
      ${saltateCarta ? '<p class="tenue piccolo">Le entrate "Carta Di Credito" del file non vengono importate: nell\'app si calcolano da sole.</p>' : ''}
      ${usate.length ? `<p class="tenue piccolo">Verranno create queste categorie nuove (tra le spese extra): ${usate.map(c => esc(c.nome)).join(', ')}.</p>` : ''}
      <p class="tenue piccolo">I movimenti vengono aggiunti a quelli già presenti: se hai già importato questo file, li ritroverai doppi.</p>`,
      { ok: 'Importa' });
    if (!ok) return;

    usate.forEach(c => dati.categorie.push(c));
    trovati.forEach(m => dati.movimenti.push(m));
    if (trovati.some(m => m.carta)) dati.impostazioni.usaCarta = true;
    ui.mese = mesi[mesi.length - 1];
    salva(); renderPrincipale();
    mostraAvviso(trovati.length + ' movimenti importati');
  }

  // =====================================================================
  // Gestione dei clic (un solo ascoltatore per tutta l'app)
  // =====================================================================

  $app.addEventListener('click', async e => {
    const vista = e.target.closest('[data-vista]');
    if (vista) { ui.vista = vista.dataset.vista; renderPrincipale(); window.scrollTo(0, 0); return; }

    const el = e.target.closest('[data-azione]');
    if (!el) return;
    switch (el.dataset.azione) {
      case 'mese-prec': ui.mese = spostaMese(ui.mese, -1); renderPrincipale(); break;
      case 'mese-succ': ui.mese = spostaMese(ui.mese, 1); renderPrincipale(); break;
      case 'fase': ui.fase = el.dataset.fase; renderPrincipale(); break;
      case 'nuovo': apriMovimento({ tipo: el.dataset.tipo, carta: el.dataset.carta === '1' }); break;
      case 'modifica': apriMovimento({ id: el.dataset.id }); break;
      case 'nuova-cat': apriCategoria(); break;
      case 'modifica-cat': apriCategoria(el.dataset.id); break;
      case 'guida-stana': window.MF_GUIDA.avvia('stana'); break;
      case 'cambia-profilo': ui.profilo = null; ui.cambiaProfilo = true; render(); window.scrollTo(0, 0); break;
      case 'guida-budget': window.MF_GUIDA.avvia('budget', el.dataset.mese); break;
      case 'backup': scaricaBackup(); break;
      case 'esporta-excel': esportaExcel(); break;
      case 'promemoria-ics': promemoriaIcs(el.dataset.promemoria); break;
      case 'promemoria-google': promemoriaGoogle(el.dataset.promemoria); break;
      case 'installa':
        if (promptInstallazione) { promptInstallazione.prompt(); promptInstallazione = null; }
        break;
      case 'cancella-tutto': {
        const ok = await chiedi('Cancellare tutti i dati?', '<p>Verranno eliminati tutti i movimenti e le categorie da questo dispositivo. <strong>Non si può annullare.</strong></p><p>Se non hai una copia, scaricala prima dalla sezione Backup.</p>', { ok: 'Cancella tutto', pericolo: true });
        if (!ok) return;
        dati = datiIniziali(); ui.passo = 1; ui.guida = null; salva(); render();
        break;
      }
    }
  });

  // Invio da tastiera sulle righe dei movimenti
  $app.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('li[data-azione="modifica"]')) apriMovimento({ id: e.target.dataset.id });
  });

  // Chiudendo la finestra con un clic sullo sfondo
  $finestra.addEventListener('click', e => { if (e.target === $finestra) $finestra.close(); });

  // =====================================================================
  // Installazione e avvio
  // =====================================================================

  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    promptInstallazione = e;
    if (haAccesso() && ui.vista === 'dati') renderPrincipale();
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }

  // Funzioni a disposizione del percorso guidato (guida.js)
  window.MF_APP = {
    dati: () => dati, ui, GRUPPI, salva, render, renderPrincipale,
    esc, euro, perc, nomeMese, spostaMese, meseDi, oggiISO, dataBreve, nuovoId, leggiImporto,
    categoria, categorieDi, calcolaRiepilogo, mostraAvviso, chiedi
  };

  caricaDati();
  if (haAccesso()) chiediArchivioPermanente();
  render();
})();
