// 1. Elementi della pagina e dati caricati.
const elenco = document.getElementById('elenco-eventi');
const messaggio = document.getElementById('messaggio');
let eventi = [];
let sedi = [];

// Link di pubblicazione CSV da Google Sheets.
const URL_SEDI = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSzgJJklpT71OA6QIow3P7m_kotFpD3iekcDXpHzFZhP0PmheTq3XVGBnRnzzkWqf0MEGUzJcRLaxO4/pub?gid=1037900671&single=true&output=csv';
const URL_EVENTI = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vSzgJJklpT71OA6QIow3P7m_kotFpD3iekcDXpHzFZhP0PmheTq3XVGBnRnzzkWqf0MEGUzJcRLaxO4/pub?gid=1143634724&single=true&output=csv';

function creaElemento(tag, classe, testo) {
  const elemento = document.createElement(tag);
  if (classe) elemento.className = classe;
  if (testo !== undefined) elemento.textContent = testo;
  return elemento;
}

function dataLeggibile(data) {
  const pulita = String(data ?? '').trim();
  if (!pulita) return '';
  // L'ora locale evita che il giorno cambi per effetto del fuso orario.
  const giorno = new Date(pulita + 'T12:00:00');
  if (Number.isNaN(giorno.getTime())) return pulita;
  return giorno.toLocaleDateString('it-IT', {
    weekday: 'long', day: 'numeric', month: 'long'
  });
}

// 2. Ogni evento trova la propria sede attraverso la chiave esterna (confrontata come testo).
function creaScheda(evento) {
  const sedeIdEvento = String(evento.sede_id ?? '').trim();
  const sede = sedi.find(s => String(s.id ?? '').trim() === sedeIdEvento);
  if (!sede) console.warn('Sede inesistente per evento', evento.id, evento.sede_id);

  // 3. Le schede mantengono gli elementi e le classi del sito precedente.
  const scheda = creaElemento('article', 'event-card');
  const immagine = creaElemento('img');
  immagine.src = String(evento.immagine ?? '').trim();
  immagine.alt = String(evento.immagine_alt ?? '').trim();
  immagine.width = 900;
  immagine.height = 600;

  const corpo = creaElemento('div', 'event-body');
  const meta = creaElemento(
    'p',
    'event-meta',
    dataLeggibile(evento.data) + ' · ' + String(evento.orario ?? '').trim() + ' · ' + String(evento.categoria ?? '').trim()
  );
  const titolo = creaElemento('h3', '', String(evento.titolo ?? '').trim());
  const descrizione = creaElemento('p', '', String(evento.descrizione ?? '').trim());
  const luogo = creaElemento('p', 'event-place');
  const etichetta = creaElemento('strong', '', 'Sede: ');
  luogo.appendChild(etichetta);
  luogo.appendChild(document.createTextNode(sede ? String(sede.nome ?? '').trim() : 'Sede da definire'));

  corpo.append(meta, titolo, descrizione, luogo);
  scheda.append(immagine, corpo);
  return scheda;
}

// 4. Elenco vuoto oppure una scheda per ogni evento.
function mostraProgramma() {
  elenco.replaceChildren();
  if (eventi.length === 0) {
    messaggio.textContent = 'Nessun evento in programma.';
    return;
  }
  messaggio.textContent = eventi.length === 1
    ? '1 evento in programma.'
    : eventi.length + ' eventi in programma.';
  for (const evento of eventi) {
    elenco.appendChild(creaScheda(evento));
  }
}

// Scarica il CSV con fetch e lo converte in array di oggetti con Papa Parse.
async function leggiCSV(url) {
  const risposta = await fetch(url);
  if (!risposta.ok) {
    throw new Error('Errore HTTP ' + risposta.status + ' nel caricamento di ' + url);
  }
  const testoCSV = await risposta.text();
  const risultato = Papa.parse(testoCSV, {
    header: true,
    skipEmptyLines: true
  });
  if (risultato.errors && risultato.errors.length > 0 && (!risultato.data || risultato.data.length === 0)) {
    throw new Error(risultato.errors[0].message || 'Errore di parsing CSV');
  }
  return Array.isArray(risultato.data) ? risultato.data : [];
}

// 5. Richiesta dei due CSV e avvio del rendering.
async function caricaProgramma() {
  elenco.replaceChildren();
  messaggio.textContent = 'Caricamento del programma…';
  try {
    const [datiEventi, datiSedi] = await Promise.all([
      leggiCSV(URL_EVENTI),
      leggiCSV(URL_SEDI)
    ]);

    eventi = datiEventi.filter(
      ev => String(ev.id ?? '').trim() !== '' || String(ev.titolo ?? '').trim() !== ''
    );
    sedi = datiSedi.filter(
      s => String(s.id ?? '').trim() !== ''
    );

    mostraProgramma();
  } catch (errore) {
    elenco.replaceChildren();
    messaggio.textContent = 'Il programma non è disponibile. Riprova più tardi.';
    console.error('Errore caricaProgramma:', errore);
  }
}

caricaProgramma();