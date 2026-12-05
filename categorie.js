// Categorie predefinite dell'app, prese dai file Excel "BUDGET (1)" e "BUDGET CDC".
// Ogni spesa appartiene a un gruppo del metodo:
//   sopravvivenza → spese indispensabili
//   importanti    → spese importanti ma non indispensabili
//   extra         → spese extra
//   risparmio     → Accantonamenti e Risparmio (sempre attive)
// Le descrizioni sono quelle del foglio "CategorieDiSpesa".
// Le descrizioni di Tasse P.IVA, Spese P.IVA, Accantonamenti e Risparmio non esistevano
// nel file Excel: le ho scritte io e sono da rileggere.

window.MF_GRUPPI = [
  { id: 'sopravvivenza', nome: 'Spese di sopravvivenza' },
  { id: 'importanti', nome: 'Spese importanti' },
  { id: 'extra', nome: 'Spese extra' },
  { id: 'risparmio', nome: 'Risparmio' }
];

window.MF_CATEGORIE_BASE = [
  // ---- SPESE DI SOPRAVVIVENZA ----
  { id: 'casa', tipo: 'spesa', gruppo: 'sopravvivenza', icona: '🏠', nome: 'Casa e Bollette',
    descrizione: 'Affitto / Mutuo; Bollette (Luce, Gas, Internet, Acqua); Spese Condominiali' },
  { id: 'cibo', tipo: 'spesa', gruppo: 'sopravvivenza', icona: '🛒', nome: 'Cibo / Spesa',
    descrizione: 'Quello che compri al supermercato: cibo e igiene' },
  { id: 'salute', tipo: 'spesa', gruppo: 'sopravvivenza', icona: '💊', nome: 'Salute',
    descrizione: 'Medicine; visite mediche varie' },
  { id: 'tasse', tipo: 'spesa', gruppo: 'sopravvivenza', icona: '🧾', nome: 'Tasse',
    descrizione: 'Tassa Rifiuti; Bollo Auto; IMU; altre tasse' },
  { id: 'debiti', tipo: 'spesa', gruppo: 'sopravvivenza', icona: '👛', nome: 'Debiti',
    descrizione: 'Rate per acquisti (per esempio auto, elettrodomestici, smartphone); Rate per prestiti; Addebito mensile della carta di credito' },
  { id: 'tasse-piva', tipo: 'spesa', gruppo: 'sopravvivenza', icona: '🧾', nome: 'Tasse P.IVA',
    descrizione: 'Tasse e contributi della tua partita IVA' },
  { id: 'figli-essenziali', tipo: 'spesa', gruppo: 'sopravvivenza', icona: '👦', nome: 'Figli (Spese Essenziali)',
    descrizione: 'Se hai figli, le spese indispensabili che fai per loro (Spese Scolastiche, Vestiti, Medicine, Visite Mediche, Parrucchiere)' },

  // ---- SPESE IMPORTANTI ----
  { id: 'trasporti', tipo: 'spesa', gruppo: 'importanti', icona: '🚗', nome: 'Trasporti',
    descrizione: 'Benzina Auto; Manutenzione Auto; Assicurazione Auto; Biglietti e Abbonamenti Mezzi Pubblici' },
  { id: 'spese-piva', tipo: 'spesa', gruppo: 'importanti', icona: '💼', nome: 'Spese P.IVA',
    descrizione: 'Le spese per la tua attività in partita IVA' },
  { id: 'vestiti', tipo: 'spesa', gruppo: 'importanti', icona: '🛍️', nome: 'Vestiti',
    descrizione: 'Abbigliamento e scarpe per la tua persona' },
  { id: 'beauty', tipo: 'spesa', gruppo: 'importanti', icona: '💅', nome: 'Beauty',
    descrizione: 'Parrucchiere, estetista, creme, cosmetici, profumi per la tua persona' },
  { id: 'sport', tipo: 'spesa', gruppo: 'importanti', icona: '💪', nome: 'Sport',
    descrizione: 'Sport per la tua persona (Abbonamenti in palestra; Costi di iscrizione per altri Sport; Attrezzatura sportiva)' },
  { id: 'formazione', tipo: 'spesa', gruppo: 'importanti', icona: '📚', nome: 'Formazione',
    descrizione: 'Corsi di formazione e libri per la tua persona' },
  { id: 'assicurazioni', tipo: 'spesa', gruppo: 'importanti', icona: '🛡️', nome: 'Assicurazioni',
    descrizione: "Assicurazione vita; Assicurazione infortuni; Assicurazione casa; Altre assicurazioni diverse da quella per l'auto" },

  // ---- SPESE EXTRA ----
  { id: 'figli-extra', tipo: 'spesa', gruppo: 'extra', icona: '👦', nome: 'Figli (Spese Extra)',
    descrizione: 'Se hai figli, le spese extra che fai per loro (Regali, Giochi, Sport, Soldi per Tempo Libero, acquisti non essenziali)' },
  { id: 'abbonamenti', tipo: 'spesa', gruppo: 'extra', icona: '🎫', nome: 'Abbonamenti',
    descrizione: 'Netflix; Sky; Amazon; Disney; Spotify; App; Riviste; Altri Abbonamenti' },
  { id: 'viaggi', tipo: 'spesa', gruppo: 'extra', icona: '✈️', nome: 'Viaggi',
    descrizione: 'Quello che spendi per viaggi e vacanze (Biglietti; Hotel; Cibo e Bevande in vacanza; Esperienze Ed Escursioni in Vacanza)' },
  { id: 'bar', tipo: 'spesa', gruppo: 'extra', icona: '🍔', nome: 'Bar e Ristoranti',
    descrizione: 'Caffè, colazioni e merende al Bar / Pasticceria; Aperitivi; Pizzerie e Ristoranti; Cibo da Asporto' },
  { id: 'hobby', tipo: 'spesa', gruppo: 'extra', icona: '🎷', nome: 'Hobby e Tempo Libero',
    descrizione: 'Cinema; Musei; Altre Esperienze a pagamento nel tempo libero' },
  { id: 'regali', tipo: 'spesa', gruppo: 'extra', icona: '🎁', nome: 'Regali',
    descrizione: 'Regali per compleanni, Natale o altre ricorrenze (No regali per i figli)' },
  { id: 'tecnologia', tipo: 'spesa', gruppo: 'extra', icona: '📱', nome: 'Tecnologia',
    descrizione: 'Smartphone; Tablet; PC; Accessori' },
  { id: 'altro', tipo: 'spesa', gruppo: 'extra', icona: '🌟', nome: 'Altro',
    descrizione: 'Altre spese (Sigarette o altri tipi di spese non incluse sopra)' },

  // ---- RISPARMIO (sempre attive) ----
  { id: 'accantonamenti', tipo: 'spesa', gruppo: 'risparmio', icona: '💸', nome: 'Accantonamenti', fissa: true,
    descrizione: 'I soldi che metti da parte ogni mese per le spese che sai già che arriveranno' },
  { id: 'risparmio', tipo: 'spesa', gruppo: 'risparmio', icona: '💸', nome: 'Risparmio', fissa: true,
    descrizione: 'I soldi che metti da parte per i tuoi obiettivi' },

  // ---- ENTRATE ----
  { id: 'stipendio1', tipo: 'entrata', icona: '💵', nome: 'Stipendio 1',
    descrizione: 'Il tuo stipendio, se lavori come dipendente' },
  { id: 'stipendio2', tipo: 'entrata', icona: '💵', nome: 'Stipendio 2',
    descrizione: 'Il tuo secondo stipendio se hai un secondo lavoro come dipendente, oppure lo stipendio del partner, se hai un partner e fate il budget insieme' },
  { id: 'entrate-piva', tipo: 'entrata', icona: '💵', nome: 'Entrate P.IVA',
    descrizione: 'Gli incassi della tua attività, se hai partita IVA' },
  { id: 'buoni-pasto', tipo: 'entrata', icona: '💵', nome: 'Buoni Pasto',
    descrizione: 'Il valore dei buoni pasto che ricevi dal lavoro' },
  { id: 'regali-famiglia', tipo: 'entrata', icona: '💵', nome: 'Regali Famiglia',
    descrizione: 'I soldi che regala la famiglia' },
  { id: 'rimborsi', tipo: 'entrata', icona: '💵', nome: 'Rimborsi',
    descrizione: 'I rimborsi, come il 730, quelli delle assicurazioni o qualsiasi altro tipo di rimborso' },
  { id: 'affitti', tipo: 'entrata', icona: '💵', nome: 'Affitti',
    descrizione: 'Gli affitti che ti pagano per le case o gli altri immobili di tua proprietà' },
  { id: 'fondo-accantonamenti', tipo: 'entrata', icona: '💵', nome: 'Fondo Accantonamenti',
    descrizione: 'I soldi che prendi da quelli messi da parte negli accantonamenti per pagare una spesa futura che è arrivata, come i regali di Natale o il tagliando dell\'auto' },
  { id: 'altre-entrate', tipo: 'entrata', icona: '💵', nome: 'Altre Entrate',
    descrizione: 'Qualsiasi altro tipo di entrata che non rientra tra quelle elencate finora' }
];

// Entrata speciale "Carta Di Credito": non si inserisce a mano,
// è la somma delle spese fatte con la carta nello stesso mese (previste o effettive).
window.MF_CATEGORIA_CARTA = {
  id: 'carta-credito', tipo: 'entrata', icona: '💳', nome: 'Carta Di Credito', automatica: true,
  descrizione: 'Si calcola da sola: è la somma delle spese che fai con la carta nel mese. Sono soldi esterni allo stipendio, che restituirai il mese dopo con l\'addebito (da inserire in Debiti).'
};

// Icone tra cui scegliere quando si crea una categoria nuova
window.MF_ICONE = ['🏷️', '🐾', '🏡', '🎓', '🎮', '🎨', '🍷', '🚲', '🧾', '💼', '🛡️', '🏥', '👶', '🎉', '🔧', '📦', '🌱', '⭐', '💡', '🍕', '✂️', '⛽', '🏋️', '📖', '💵'];
