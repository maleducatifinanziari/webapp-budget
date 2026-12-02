// =====================================================================
// TESTI DEL PERCORSO GUIDATO — BOZZA DA RIVEDERE (Dora e Davide)
// Qui ci sono tutte le domande e i messaggi che l'app mostra durante
// "Stana le tue spese" e il "Budget guidato".
// Si possono modificare liberamente: basta cambiare il testo tra le virgolette.
// =====================================================================

// Domande per ogni categoria, nel budget guidato.
// Ogni "voce" diventa una riga del budget con la sua descrizione.
// variabile: true  → spesa che cambia ogni mese: l'app propone la media di "Stana le tue spese"
// soloCarta: true  → la domanda compare solo a chi usa la carta di credito
window.MF_DOMANDE = {
  // ---- ENTRATE ----
  'stipendio1': [{ id: 'stipendio', descrizione: 'Stipendio', domanda: 'Quanto ti arriverà di stipendio questo mese?' }],
  'stipendio2': [{ id: 'stipendio', descrizione: 'Secondo stipendio', domanda: 'E il secondo stipendio (il tuo o quello del partner)?' }],
  'entrate-piva': [{ id: 'incassi', descrizione: 'Incassi P.IVA', domanda: 'Quanto pensi di incassare con la partita IVA?', aiuto: 'Meglio essere prudenti: metti solo quello che sei sicuro di incassare.' }],
  'buoni-pasto': [{ id: 'buoni', descrizione: 'Buoni pasto', domanda: 'Quanto riceverai di buoni pasto questo mese?' }],
  'regali-famiglia': [{ id: 'regali', descrizione: 'Regali dalla famiglia', domanda: 'Ti arriveranno soldi in regalo dalla famiglia?' }],
  'rimborsi': [{ id: 'rimborsi', descrizione: 'Rimborsi', domanda: 'Aspetti dei rimborsi? (730, assicurazioni, spese anticipate…)' }],
  'fondo-accantonamenti': [{ id: 'fondo', descrizione: 'Dal fondo accantonamenti', domanda: 'Questo mese userai dei soldi messi da parte negli accantonamenti? (regali di Natale, tagliando dell\'auto…)', aiuto: 'Scrivi quanto prendi dal fondo. La spesa vera e propria la inserirai nella sua categoria (per esempio Regali o Trasporti).' }],
  'altre-entrate': [{ id: 'altre', descrizione: 'Altre entrate', domanda: 'Hai altre entrate in arrivo?' }],

  // ---- SPESE DI SOPRAVVIVENZA ----
  'casa': [
    { id: 'affitto', descrizione: 'Affitto / Mutuo', domanda: 'Quanto pagherai di affitto o di rata del mutuo?' },
    { id: 'bollette', descrizione: 'Bollette', domanda: 'E di bollette? Luce, gas, acqua, internet.', aiuto: 'Guarda le ultime che ti sono arrivate: ti danno un\'idea precisa.' },
    { id: 'condominio', descrizione: 'Spese condominiali', domanda: 'Ci sono spese condominiali questo mese?' }
  ],
  'cibo': [
    { id: 'spesa', descrizione: 'Spesa al supermercato', domanda: 'Quanto spendi di solito per la spesa al supermercato in un mese?', variabile: true }
  ],
  'salute': [
    { id: 'medicine', descrizione: 'Medicine', domanda: 'Prevedi di comprare medicine?' },
    { id: 'visite', descrizione: 'Visite ed esami', domanda: 'Hai visite mediche o esami in programma?' }
  ],
  'tasse': [
    { id: 'tasse', descrizione: 'Tasse', domanda: 'Ci sono tasse in scadenza questo mese? TARI, bollo auto, IMU…' }
  ],
  'debiti': [
    { id: 'carta', descrizione: 'Addebito carta di credito', domanda: 'Quanto ti verrà addebitato per la carta di credito del mese scorso?', soloCarta: true, aiuto: 'È la somma delle spese con la carta che hai fatto il mese scorso.' },
    { id: 'rate', descrizione: 'Rate', domanda: 'Quanto paghi di rate questo mese? Finanziamenti, prestiti, acquisti a rate.' }
  ],
  'tasse-piva': [
    { id: 'tasse', descrizione: 'Tasse e contributi P.IVA', domanda: 'Ci sono tasse o contributi della partita IVA da pagare questo mese?' }
  ],
  'figli-essenziali': [
    { id: 'scuola', descrizione: 'Scuola', domanda: 'Spese per la scuola? Mensa, libri, trasporto.' },
    { id: 'altro', descrizione: 'Vestiti e salute dei figli', domanda: 'Vestiti, medicine o visite per i figli?' }
  ],

  // ---- SPESE IMPORTANTI ----
  'trasporti': [
    { id: 'carburante', descrizione: 'Carburante', domanda: 'Quanto spendi di carburante in un mese?', variabile: true },
    { id: 'mezzi', descrizione: 'Mezzi pubblici', domanda: 'Abbonamenti o biglietti dei mezzi pubblici?' },
    { id: 'auto', descrizione: 'Manutenzione e assicurazione auto', domanda: 'Tagliando, gomme o assicurazione dell\'auto in arrivo?' }
  ],
  'spese-piva': [
    { id: 'spese', descrizione: 'Spese P.IVA', domanda: 'Quali spese per la tua attività arriveranno questo mese?' }
  ],
  'vestiti': [
    { id: 'vestiti', descrizione: 'Vestiti e scarpe', domanda: 'Hai in programma di comprare vestiti o scarpe?' }
  ],
  'beauty': [
    { id: 'beauty', descrizione: 'Beauty', domanda: 'Parrucchiere, estetista, cosmetici: quanto prevedi?', variabile: true }
  ],
  'sport': [
    { id: 'sport', descrizione: 'Sport', domanda: 'Palestra, corsi, attrezzatura: quanto prevedi?' }
  ],
  'formazione': [
    { id: 'formazione', descrizione: 'Corsi e libri', domanda: 'Hai corsi o libri in programma?' }
  ],
  'assicurazioni': [
    { id: 'assicurazioni', descrizione: 'Assicurazioni', domanda: 'Ci sono assicurazioni da pagare questo mese? Vita, casa, infortuni…' }
  ],

  // ---- SPESE EXTRA ----
  'figli-extra': [
    { id: 'extra', descrizione: 'Extra per i figli', domanda: 'Regali, giochi, attività extra per i figli?' }
  ],
  'abbonamenti': [
    { id: 'abbonamenti', descrizione: 'Abbonamenti', domanda: 'Quanto paghi di abbonamenti? Netflix, Spotify, app…', aiuto: 'Controlla bene: sono le spese che ci si dimentica più facilmente.' }
  ],
  'viaggi': [
    { id: 'viaggi', descrizione: 'Viaggi', domanda: 'Hai viaggi o weekend in programma?' }
  ],
  'bar': [
    { id: 'bar', descrizione: 'Bar e ristoranti', domanda: 'Quanto spendi di solito tra bar, aperitivi, pizze e cibo da asporto?', variabile: true }
  ],
  'hobby': [
    { id: 'hobby', descrizione: 'Tempo libero', domanda: 'Cinema, musei, uscite: quanto prevedi?', variabile: true }
  ],
  'regali': [
    { id: 'regali', descrizione: 'Regali', domanda: 'Compleanni o ricorrenze questo mese? Pensa a chi festeggia.' }
  ],
  'tecnologia': [
    { id: 'tecnologia', descrizione: 'Tecnologia', domanda: 'Devi comprare qualcosa di tecnologia?' }
  ],
  'altro': [
    { id: 'altro', descrizione: 'Altre spese', domanda: 'Altre spese che non rientrano nelle categorie precedenti?' }
  ]
};

// Domanda usata per le categorie create dalla persona
window.MF_DOMANDA_GENERICA = function (nomeCategoria, tipo) {
  return [{
    id: 'principale', descrizione: nomeCategoria, variabile: tipo === 'spesa',
    domanda: tipo === 'spesa' ? 'Quanto prevedi di spendere per "' + nomeCategoria + '" questo mese?' : 'Quanto ti arriverà da "' + nomeCategoria + '" questo mese?'
  }];
};

// Messaggi dei momenti chiave
window.MF_TESTI = {
  stanaIntro: [
    'Prima di fare il budget, scopriamo dove vanno davvero i tuoi soldi.',
    'Apri l\'app della tua banca e guarda gli ultimi tre mesi. Per ogni categoria scrivi quanto hai speso in ogni mese.',
    'Non serve la precisione al centesimo: anche una stima va benissimo. Quello che non ricordi, lascialo vuoto.',
    '<strong>Nessun giudizio.</strong> Qui non si tratta di colpe, ma di consapevolezza.'
  ],
  stanaFine: 'Ecco la fotografia delle tue spese. È il punto di partenza per costruire il tuo primo budget.',
  budgetIntro: [
    'Ora costruiamo il tuo budget, una categoria alla volta.',
    'Partiamo dalle entrate, poi passiamo alle spese: prima quelle di sopravvivenza, poi quelle importanti, infine gli extra.',
    'Alla fine scoprirai la tua <strong>capacità di risparmio</strong>: quanto puoi mettere da parte ogni mese.'
  ],
  altreSpese: 'Ci sono altre spese di questa categoria in arrivo? Pensaci bene.',
  capacitaPositiva: 'Ogni mese puoi mettere da parte',
  capacitaNegativa: 'Le spese previste superano le entrate. Succede, ed è proprio per questo che facciamo il budget: <strong>adesso lo sai, e puoi scegliere dove intervenire.</strong>',
  domandaContento: 'Sei soddisfatto della tua capacità di risparmio?',
  tagliaIntro: 'Ecco le tue spese importanti ed extra. Sei disposto ad abbassarne qualcuna per mettere da parte di più? Ricorda: il budget non è una lista di rinunce. <strong>Serve a far andare i soldi verso le cose che contano davvero per te.</strong>',
  destinaIntro: 'Decidi come dividere la tua capacità di risparmio tra le spese future (gli accantonamenti) e i tuoi obiettivi di risparmio.',
  destinaNota: 'Presto l\'app ti aiuterà a scegliere le tue spese future e i tuoi obiettivi, e a decidere da quali partire.',
  fine: 'Il tuo budget è pronto. Adesso, man mano che il mese va avanti, traccia le spese nella scheda Effettive.'
};
