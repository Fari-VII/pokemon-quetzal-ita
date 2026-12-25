'use strict';
const byId = id => document.getElementById(id);
const drop = byId('drop'), file = byId('file'), pick = byId('pick');
const download = byId('download'), reset = byId('reset'), progress = byId('progress');
const title = byId('title'), subtitle = byId('subtitle');
const intro = [title.textContent, subtitle.textContent];
const initialDetail = subtitle.cloneNode(true);
function instructions() {
  title.textContent = matchMedia('(max-width:525px)').matches ? 'Seleziona la tua ROM' : intro[0];
  subtitle.replaceChildren(...initialDetail.cloneNode(true).childNodes);
}
instructions();
matchMedia('(max-width:525px)').addEventListener('change', () => {
  if (!drop.dataset.state || drop.dataset.state === 'empty') instructions();
});
const stages = {
  read: 'Controllo della ROM…',
  fetch: 'Download della patch…',
  verify: 'Verifica della patch…',
  apply: 'Applicazione della patch…',
  check: 'Verifica della ROM italiana…'
};
const errors = {
  count: ['Scegli un solo file', 'Trascina un unico file .gba di Pokémon Emerald USA.'],
  archive: ['Estrai prima la ROM', 'Apri l’archivio e scegli il file .gba al suo interno.'],
  format: ['Serve un file .gba', 'Scegli la ROM di Pokémon Emerald USA per Game Boy Advance.'],
  size: ['Dimensione non compatibile', 'La ROM originale di Emerald USA deve essere di 16.777.216 byte.'],
  expanded: ['Questa ROM è da 32 MB', 'Se hai già Quetzal, riparti da una copia pulita di Emerald USA da 16 MB.'],
  italian: ['Hai scelto Smeraldo in italiano', 'La patch richiede Pokémon Emerald in inglese (USA, Europe).'],
  source: ['ROM non riconosciuta', 'Scegli una copia pulita di Emerald USA con CRC32 1F1C08FB.'],
  read: ['File non leggibile', 'Salva il file sul dispositivo e riprova a selezionarlo.'],
  https: ['Apri il sito con HTTPS', 'La verifica del file richiede una connessione sicura o localhost.'],
  network: ['Download della patch interrotto', 'Controlla la connessione e seleziona di nuovo la ROM.'],
  patch: ['Patch non valida', 'Non è stato creato alcun file. Ricarica la pagina e riprova.'],
  output: ['Verifica non riuscita', 'Il risultato non coincide con la 7B22. Ricarica la pagina e riprova.'],
  worker: ['Elaborazione interrotta', 'Riprova in un browser aggiornato, con sufficiente memoria libera.']
};
let worker = null, url = null, timeout = null;
function stop() {
  clearTimeout(timeout);
  if (worker) worker.terminate();
  worker = null;
}
function clearFile() {
  stop();
  if (url) URL.revokeObjectURL(url);
  url = null;
  download.removeAttribute('href');
  file.value = '';
}
function setView(state, heading, detail) {
  drop.dataset.state = state;
  title.textContent = heading;
  subtitle.textContent = detail;
  pick.hidden = !['empty','error'].includes(state);
  pick.querySelector('span').textContent = state === 'error' ? 'Scegli un altro file' : 'Scegli file';
  download.hidden = state !== 'ready';
  progress.hidden = state !== 'busy';
  reset.hidden = !['busy','ready'].includes(state);
  reset.textContent = state === 'busy' ? 'Annulla' : 'Applica a un altro file';
}
function fail(problem) {
  clearFile();
  setView('error', ...(errors[problem] || errors.worker));
  pick.focus({preventScroll:true});
}
function monitor() {
  clearTimeout(timeout);
  timeout = setTimeout(() => fail('network'), 90000);
}
function choose(files) {
  if (!files.length || worker) return;
  const rom = files[0];
  const count = files.length;
  clearFile();
  if (count !== 1) return fail('count');
  if (/\.(zip|7z|rar|gz)$/i.test(rom.name)) return fail('archive');
  if (!/\.gba$/i.test(rom.name)) return fail('format');
  if (rom.size !== 16777216) return fail(rom.size === 33554432 ? 'expanded' : 'size');
  if (location.protocol === 'file:' || !window.isSecureContext) return fail('https');
  progress.value = 0;
  setView('busy', stages.read, 'Il file viene elaborato sul tuo dispositivo.');
  try {
    const job = new Worker('worker.js?v=7b22');
    worker = job;
    job.onmessage = ({data}) => {
      if (worker !== job) return;
      if (data.stage === 'error') return fail(data.problem);
      if (data.stage === 'ready') {
        stop();
        if (!(data.data instanceof ArrayBuffer) || data.data.byteLength !== 33554432) return fail('output');
        try {
          url = URL.createObjectURL(new Blob([data.data], {type:'application/octet-stream'}));
          download.href = url;
          setView('ready', 'La ROM italiana è pronta!', 'Pokémon Quetzal ITA · 7B22 · 32 MB');
          download.focus({preventScroll:true});
        } catch { fail('worker'); }
        return;
      }
      monitor();
      title.textContent = stages[data.stage];
      progress.value = data.percent;
    };
    job.onerror = job.onmessageerror = () => { if (worker === job) fail('worker'); };
    monitor();
    job.postMessage(rom);
    reset.focus({preventScroll:true});
  } catch { fail('worker'); }
}
pick.disabled = false;
pick.addEventListener('click', () => file.click());
file.addEventListener('change', () => choose(file.files));
reset.addEventListener('click', () => {
  clearFile();
  setView('empty', ...intro);
  instructions();
  pick.focus({preventScroll:true});
});
for (const name of ['dragover','drop']) window.addEventListener(name, e => {
  e.preventDefault();
  if (name === 'drop') drop.classList.remove('dragging');
});
drop.addEventListener('dragover', e => {
  if (!worker) {
    e.dataTransfer.dropEffect = 'copy';
    drop.classList.add('dragging');
  }
});
drop.addEventListener('dragleave', e => {
  if (!drop.contains(e.relatedTarget)) drop.classList.remove('dragging');
});
drop.addEventListener('drop', e => {
  if (!worker) choose(e.dataTransfer.files);
});
for (const button of document.querySelectorAll('[data-open]')) {
  button.addEventListener('click', () => byId(button.dataset.open).showModal());
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.x').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', e => {
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  });
}
window.addEventListener('pagehide', e => { if (!e.persisted) clearFile(); });
