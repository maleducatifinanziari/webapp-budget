// Service worker: permette all'app di aprirsi anche senza connessione.
// Strategia: prima prova a scaricare la versione aggiornata dalla rete,
// se non c'è connessione usa la copia salvata.
// Quando si pubblica una versione nuova, aumentare il numero qui sotto.
const VERSIONE = 'budget-mf-v10';
const FILE = ['./', 'index.html', 'stile.css', 'app.js', 'categorie.js', 'domande.js', 'guida.js', 'config.js', 'manifest.webmanifest', 'icone/icona.svg', 'icone/icona-192.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSIONE).then(c => c.addAll(FILE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(chiavi => Promise.all(chiavi.filter(k => k !== VERSIONE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then(risposta => {
        if (risposta && (risposta.ok || risposta.type === 'opaque')) {
          const copia = risposta.clone();
          caches.open(VERSIONE).then(c => c.put(e.request, copia));
        }
        return risposta;
      })
      .catch(() => caches.match(e.request).then(r => r || caches.match('index.html')))
  );
});
