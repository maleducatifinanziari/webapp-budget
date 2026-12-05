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
  'affitti': [{ id: 'affitti', descrizione: 'Affitti', domanda: 'Quanto incasserai di affitti questo mese?' }],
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

// =====================================================================
// STANA LE TUE SPESE — domande categoria per categoria
// Si cercano solo le spese che si fanno OGNI MESE.
// Tipi di domanda:
//   sino    → risposta Sì / No
//   scelta  → una risposta tra quelle in "opzioni"
//   importo → una cifra in euro (al mese). Con frequenza: true si chiede
//             anche se arriva ogni mese o ogni due mesi (es. bollette)
// se: 'id'        → la domanda compare solo se alla domanda "id" si risponde Sì
// se: 'id=valore' → compare solo se alla domanda "id" si sceglie quel valore
// Le cifre (importo) diventano le voci di partenza del budget guidato.
// =====================================================================

// Categorie che NON compaiono in Stana: non sono spese di tutti i mesi
// (le partite IVA avranno un percorso a parte)
window.MF_STANA_ESCLUSE = ['tasse-piva', 'spese-piva', 'viaggi', 'regali', 'tecnologia'];

window.MF_STANA = {
  'casa': { voci: [
    { id: 'affitto-si', tipo: 'sino', domanda: 'Paghi un affitto o un mutuo?' },
    { id: 'affitto', tipo: 'importo', se: 'affitto-si', descrizione: 'Affitto / Mutuo', domanda: 'Quanto paghi ogni mese?' },
    { id: 'condominio-si', tipo: 'sino', domanda: 'In aggiunta, paghi delle spese condominiali ogni mese?' },
    { id: 'condominio', tipo: 'importo', se: 'condominio-si', descrizione: 'Spese condominiali', domanda: 'Quanto paghi ogni mese di condominio?' },
    { id: 'energia', tipo: 'scelta', domanda: 'Hai sia la luce che il gas?', opzioni: [{ v: 'entrambi', t: 'Sì, luce e gas' }, { v: 'luce', t: 'Solo la luce' }] },
    { id: 'luce', tipo: 'importo', se: 'energia', frequenza: 'La bolletta della luce ti arriva…', descrizione: 'Luce', domanda: 'Quanto paghi in media a bolletta?' },
    { id: 'gas', tipo: 'importo', se: 'energia=entrambi', frequenza: 'La bolletta del gas ti arriva…', descrizione: 'Gas', domanda: 'Quanto paghi in media a bolletta?' },
    { id: 'telefono', tipo: 'importo', descrizione: 'Internet sullo smartphone', domanda: 'Quanto paghi ogni mese per internet sullo smartphone?' },
    { id: 'internet-si', tipo: 'sino', domanda: 'Hai internet anche in casa?' },
    { id: 'internet', tipo: 'importo', se: 'internet-si', descrizione: 'Internet casa', domanda: 'Quanto paghi ogni mese?' }
  ] },
  'cibo': { voci: [
    { id: 'spesa', tipo: 'importo', variabile: true, descrizione: 'Spesa al supermercato', domanda: 'Quanto spendi in media ogni mese al supermercato, per il cibo e l\'igiene?',
      aiuto: 'Non includere il delivery e i pasti fuori, nei ristoranti.' }
  ] },
  'salute': { voci: [
    { id: 'costanti-si', tipo: 'sino', domanda: 'Ci sono farmaci che compri in modo costante o visite mediche che fai tutti i mesi?' },
    { id: 'costanti', tipo: 'importo', se: 'costanti-si', descrizione: 'Farmaci e visite regolari', domanda: 'Quanto spendi ogni mese per questi farmaci e queste visite?' },
    { id: 'farmacia-si', tipo: 'sino', domanda: 'Sai più o meno quanto spendi in farmacia ogni mese?' },
    { id: 'farmacia', tipo: 'importo', se: 'farmacia-si', variabile: true, descrizione: 'Farmacia', domanda: 'Indicalo qui: anche una somma approssimativa va bene.' }
  ] },
  'tasse': { voci: [
    { id: 'mensili-si', tipo: 'sino', domanda: 'C\'è qualche tassa che paghi tutti i mesi?',
      aiuto: 'Per esempio la TARI: in alcuni comuni si paga ogni mese, in altri una o due volte l\'anno. Le tasse che non paghi tutti i mesi, per ora non indicarle: quando costruiremo il budget, mese per mese, vedremo quando inserirle.' },
    { id: 'mensili', tipo: 'importo', se: 'mensili-si', descrizione: 'Tasse mensili', domanda: 'Quanto paghi ogni mese?' }
  ] },
  'debiti': { intro: 'Qui vanno le rate che paghi ogni mese: per esempio il finanziamento dell\'auto, un prestito o un elettrodomestico a rate.', voci: [
    { id: 'rate-si', tipo: 'sino', domanda: 'Stai pagando delle rate?' },
    { id: 'rate', tipo: 'importo', se: 'rate-si', descrizione: 'Rate', domanda: 'Fai la somma delle rate che paghi ogni mese: quanto paghi in tutto?' },
    { id: 'carta', tipo: 'importo', soloCarta: true, descrizione: 'Addebito carta di credito', domanda: 'Quanto ti viene addebitato in media ogni mese per le spese fatte con la carta di credito il mese prima?' }
  ] },
  'figli-essenziali': { intro: 'Se hai figli, qui vanno tutte le spese essenziali che fai per loro regolarmente: spese scolastiche, vestiti, medicine, visite mediche, parrucchiere, mezzi pubblici. Non contare la spesa alimentare, perché quella la fai per tutti.', voci: [
    { id: 'essenziali', tipo: 'importo', descrizione: 'Spese essenziali per i figli', domanda: 'Prova a fare una stima: quanto spendi ogni mese?',
      aiuto: 'Non serve essere precisi: con il passare dei mesi avrai la situazione sempre più chiara. Al momento ci serve un numero indicativo.' }
  ] },
  'trasporti': { intro: 'Qui cerchiamo di stanare le spese che fai ogni mese per spostarti.', voci: [
    { id: 'auto-si', tipo: 'sino', domanda: 'Hai l\'auto?' },
    { id: 'carburante', tipo: 'importo', se: 'auto-si', variabile: true, descrizione: 'Carburante', domanda: 'Quanto spendi di benzina in media ogni mese?' },
    { id: 'manutenzione-si', tipo: 'sino', se: 'auto-si', domanda: 'C\'è qualche manutenzione che fai tutti i mesi?',
      aiuto: 'Le spese di manutenzione che non fai tutti i mesi, per ora non contarle.' },
    { id: 'manutenzione', tipo: 'importo', se: 'manutenzione-si', descrizione: 'Manutenzione auto', domanda: 'Quanto spendi ogni mese?' },
    { id: 'mezzi-si', tipo: 'sino', domanda: 'Prendi i mezzi pubblici e hai un costo mensile?',
      aiuto: 'Se paghi un abbonamento annuale, per ora non tenerne conto.' },
    { id: 'mezzi', tipo: 'importo', se: 'mezzi-si', descrizione: 'Mezzi pubblici', domanda: 'Quanto spendi ogni mese?' }
  ] },
  'vestiti': { voci: [
    { id: 'vestiti-si', tipo: 'sino', domanda: 'Compri qualcosa tutti i mesi?', aiuto: 'Se non compri tutti i mesi, per ora non indicare nulla.' },
    { id: 'vestiti', tipo: 'importo', se: 'vestiti-si', variabile: true, descrizione: 'Vestiti e scarpe', domanda: 'Quanto spendi in media ogni mese?' }
  ] },
  'beauty': { intro: 'Facciamo il totale della tua spesa beauty di ogni mese.', voci: [
    { id: 'parrucchiere-si', tipo: 'sino', domanda: 'Vai dal parrucchiere ogni mese, o anche più volte al mese?' },
    { id: 'parrucchiere', tipo: 'importo', se: 'parrucchiere-si', variabile: true, descrizione: 'Parrucchiere', domanda: 'Quanto spendi in tutto ogni mese per il parrucchiere?' },
    { id: 'estetista-si', tipo: 'sino', domanda: 'Vai dall\'estetista?' },
    { id: 'estetista', tipo: 'importo', se: 'estetista-si', variabile: true, descrizione: 'Estetista', domanda: 'Quanto spendi in media ogni mese?' },
    { id: 'cosmetici-si', tipo: 'sino', domanda: 'Compri cosmetici o profumi regolarmente?' },
    { id: 'cosmetici', tipo: 'importo', se: 'cosmetici-si', variabile: true, descrizione: 'Cosmetici e profumi', domanda: 'Quanto spendi in media ogni mese?' }
  ] },
  'sport': { intro: 'Se i costi non sono mensili ma saltuari, o se per esempio paghi l\'abbonamento una volta l\'anno, per ora non indicarli qui.', voci: [
    { id: 'palestra-si', tipo: 'sino', domanda: 'Hai un abbonamento in palestra che paghi tutti i mesi?' },
    { id: 'palestra', tipo: 'importo', se: 'palestra-si', descrizione: 'Palestra', domanda: 'Quanto paghi ogni mese?' },
    { id: 'attrezzatura-si', tipo: 'sino', domanda: 'Compri attrezzatura sportiva regolarmente?' },
    { id: 'attrezzatura', tipo: 'importo', se: 'attrezzatura-si', variabile: true, descrizione: 'Attrezzatura sportiva', domanda: 'Quanto spendi in media ogni mese?' }
  ] },
  'formazione': { voci: [
    { id: 'retta-si', tipo: 'sino', domanda: 'Paghi una retta mensile per qualche corso?' },
    { id: 'retta', tipo: 'importo', se: 'retta-si', descrizione: 'Corsi', domanda: 'Quanto paghi ogni mese?' },
    { id: 'libri-si', tipo: 'sino', domanda: 'Compri libri regolarmente, tutti i mesi?' },
    { id: 'libri', tipo: 'importo', se: 'libri-si', variabile: true, descrizione: 'Libri', domanda: 'Quanto spendi in media ogni mese?' },
    { id: 'altro-si', tipo: 'sino', domanda: 'Hai altri costi di formazione che paghi regolarmente ogni mese?' },
    { id: 'altro', tipo: 'importo', se: 'altro-si', descrizione: 'Altra formazione', domanda: 'Quanto spendi ogni mese?' }
  ] },
  'assicurazioni': { voci: [
    { id: 'mensili-si', tipo: 'sino', domanda: 'C\'è qualche assicurazione che paghi con una rata mensile?' },
    { id: 'mensili', tipo: 'importo', se: 'mensili-si', descrizione: 'Assicurazioni', domanda: 'Fai la somma delle polizze che paghi ogni mese: quanto paghi in tutto?' }
  ] },
  'figli-extra': { intro: 'Qui mettiamo le spese extra che fai per i figli: paghetta, giochi, sport e altri acquisti non essenziali.', voci: [
    { id: 'extra', tipo: 'importo', variabile: true, descrizione: 'Extra per i figli', domanda: 'Cerca di fare una media: quanto spendi ogni mese?',
      aiuto: 'Poi, mese dopo mese, andremo ad affinarla.' }
  ] },
  'abbonamenti': { voci: [
    { id: 'tv-si', tipo: 'sino', domanda: 'Hai la TV a pagamento?' },
    { id: 'tv', tipo: 'importo', se: 'tv-si', descrizione: 'Abbonamenti TV', domanda: 'Fai la somma degli abbonamenti TV che paghi ogni mese: quanto paghi in tutto?' },
    { id: 'app-si', tipo: 'sino', domanda: 'Hai abbonamenti ad app o giornali?' },
    { id: 'app', tipo: 'importo', se: 'app-si', descrizione: 'App e giornali', domanda: 'Quanto paghi in tutto ogni mese?' },
    { id: 'altri-si', tipo: 'sino', domanda: 'Hai altri tipi di abbonamenti che paghi ogni mese?' },
    { id: 'altri', tipo: 'importo', se: 'altri-si', descrizione: 'Altri abbonamenti', domanda: 'Quanto paghi in tutto ogni mese?' }
  ] },
  'bar': { intro: 'Prova a fare una media: guarda le spese del mese scorso sull\'app della tua banca e vai a memoria per le volte che hai pagato in contanti.', voci: [
    { id: 'bar', tipo: 'importo', variabile: true, descrizione: 'Bar', domanda: 'Quanto spendi ogni mese al bar per colazioni, merende o aperitivi?' },
    { id: 'ristoranti', tipo: 'importo', variabile: true, descrizione: 'Ristoranti', domanda: 'E per pranzi o cene al ristorante?' },
    { id: 'delivery', tipo: 'importo', variabile: true, descrizione: 'Delivery', domanda: 'E per il cibo a domicilio (delivery)?' }
  ] },
  'hobby': { voci: [
    { id: 'uscite-si', tipo: 'sino', domanda: 'Vai al cinema, a teatro o nei musei tutti i mesi?', aiuto: 'Se ci vai solo ogni tanto, per ora non indicare nulla.' },
    { id: 'uscite', tipo: 'importo', se: 'uscite-si', variabile: true, descrizione: 'Cinema, teatro, musei', domanda: 'Cerca di fare una media: quanto spendi ogni mese?' }
  ] },
  'altro': { voci: [
    { id: 'mensili-si', tipo: 'sino', domanda: 'C\'è qualche spesa mensile che non abbiamo incluso? Per esempio le sigarette, se fumi.' },
    { id: 'mensili', tipo: 'importo', se: 'mensili-si', variabile: true, descrizione: 'Altre spese mensili', domanda: 'Quanto spendi ogni mese?' }
  ] }
};

// Entrate di ogni mese (solo per chi è dipendente: le partite IVA avranno un percorso a parte).
// Gli "id" delle cifre sono gli stessi delle domande del budget: così il budget parte già compilato.
window.MF_STANA_ENTRATE = {
  'stipendio1': { voci: [
    { id: 'stipendio', tipo: 'importo', descrizione: 'Stipendio', domanda: 'Quanto ti arriva di stipendio ogni mese?',
      domandaMisto: 'Quanto arriva di stipendio ogni mese a chi di voi è dipendente?',
      aiuto: 'Lo stipendio netto, quello che ti arriva sul conto.' }
  ] },
  'stipendio2': { voci: [
    { id: 'stipendio', tipo: 'importo', descrizione: 'Stipendio del partner', domanda: 'E quanto arriva di stipendio al tuo partner ogni mese?' }
  ] },
  'buoni-pasto': { voci: [
    { id: 'si', tipo: 'sino', domanda: 'Prendi dei buoni pasto ogni mese?' },
    { id: 'buoni', tipo: 'importo', se: 'si', descrizione: 'Buoni pasto', domanda: 'A quanti soldi corrispondono, all’incirca?' }
  ] },
  'regali-famiglia': { voci: [
    { id: 'si', tipo: 'sino', domanda: 'Ricevi regolarmente dei soldi in regalo dalla famiglia?', aiuto: 'Se li ricevi solo ogni tanto, o non li ricevi, rispondi No: qui non va inserito nulla.' },
    { id: 'regali', tipo: 'importo', se: 'si', descrizione: 'Regali dalla famiglia', domanda: 'Quanto ricevi in media ogni mese?' }
  ] },
  'rimborsi': { voci: [
    { id: 'si', tipo: 'sino', domanda: 'Ricevi dei rimborsi ogni mese?' },
    { id: 'rimborsi', tipo: 'importo', se: 'si', descrizione: 'Rimborsi', domanda: 'Quanto ricevi in media ogni mese?' }
  ] },
  'affitti': { voci: [
    { id: 'si', tipo: 'sino', domanda: 'Hai delle proprietà per cui ti vengono pagati degli affitti?' },
    { id: 'affitti', tipo: 'importo', se: 'si', descrizione: 'Affitti', domanda: 'Quanto incassi di affitti ogni mese?' }
  ] }
};

// Entrata creata dalla persona con "Hai altre entrate che arrivano ogni mese?"
window.MF_STANA_ENTRATA_GENERICA = function (nomeCategoria) {
  return { voci: [{ id: 'principale', tipo: 'importo', descrizione: nomeCategoria, domanda: 'Quanto ti arriva ogni mese da "' + nomeCategoria + '"?' }] };
};

// Domanda di Stana per le categorie create dalla persona
window.MF_STANA_GENERICA = function (nomeCategoria) {
  return { voci: [{ id: 'principale', tipo: 'importo', variabile: true, descrizione: nomeCategoria, domanda: 'Quanto spendi in media ogni mese per "' + nomeCategoria + '"?' }] };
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
    'Categoria per categoria, ti chiediamo quanto spendi ogni mese. Cerchiamo solo le spese che fai <strong>tutti i mesi</strong>: quelle che arrivano ogni tanto le metteremo nel budget, mese per mese.',
    'Non serve la precisione al centesimo: l\'importante è avere un\'idea.',
    '<strong>Nessun giudizio.</strong> Qui non si tratta di colpe, ma di consapevolezza.'
  ],
  stanaIntroEntrate: 'Alla fine ti chiediamo anche le <strong>entrate</strong> che ti arrivano ogni mese.',
  stanaEntrateIntro: 'Ora le entrate. Anche qui cerchiamo solo quelle che arrivano tutti i mesi.',
  stanaAltreEntrate: 'Hai altre entrate che arrivano ogni mese?',
  stanaAltreEntrateAiuto: 'Scrivi che entrata è e quanto ti arriva al mese: per ognuna creiamo una nuova categoria di entrata.',
  stanaFine: 'Ecco cosa è emerso: le spese che hai tutti i mesi.',
  stanaFineEntrate: 'Ecco cosa è emerso: le spese che hai tutti i mesi e le entrate che ti arrivano ogni mese.',
  stanaEtichettaSpese: 'Le spese di tutti i mesi: circa',
  stanaEtichettaEntrate: 'Ogni mese ti entrano circa',
  // In fondo alla fotografia: le spese di Stana non sono tutte le spese
  stanaMesePerMese: '<strong>Attenzione: le spese che vedi qui non sono tutte le tue spese.</strong> Ogni mese ha anche le sue spese particolari: un regalo, una visita medica, il bollo dell’auto, una vacanza. Per questo il budget va costruito <strong>mese per mese</strong>, tutti i mesi. Adesso partiamo dal primo.',
  // Nel budget guidato, nella schermata delle entrate, se Stana ha dato delle cifre
  budgetEntrateDaStana: 'In <em>Stana le tue spese</em> hai indicato le entrate che ti arrivano ogni mese: le trovi già scritte qui sotto. Sono corrette anche per questo mese, o arriverà qualcosa in più o in meno? Correggi le cifre se serve.',
  // Nel budget guidato, per le categorie in cui Stana ha dato una cifra
  budgetDaStana: 'È corretta anche per questo mese, o per qualche motivo pagherai qualcosa in più o in meno? Correggi le cifre se serve.',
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
