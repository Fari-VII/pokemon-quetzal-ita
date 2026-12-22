# Pokémon Quetzal ITA · 7B20

[![Apri Pokémon Quetzal ITA](assets/anteprima.png)](https://fari-vii.github.io/pokemon-quetzal-ita/)

**[Applica la patch italiana nel browser](https://fari-vii.github.io/pokemon-quetzal-ita/)**

1. Prepara una copia pulita del file `.gba` di Pokémon Emerald Version (USA, Europe) per Game Boy Advance. Estrai prima gli eventuali archivi ZIP.
2. Scegli il file nella pagina o trascinalo nell’area indicata. La traduzione viene applicata automaticamente.
3. Premi **Scarica la ROM** e salva il nuovo file separatamente. Conserva una copia dei tuoi salvataggi.

La versione italiana di Smeraldo e le ROM già modificate sono incompatibili. Non serve installare prima Quetzal. La patch non converte i salvataggi di Emerald.

## Privacy e verifiche

Il browser elabora la ROM con un Web Worker. La pagina scarica la patch BPS solo dopo aver verificato il gioco di partenza. La ROM rimane sul dispositivo. Il sito non contiene ROM, salvataggi, servizi di analisi o risorse di terze parti.

| File | Dimensione | SHA-256 |
| --- | ---: | --- |
| Emerald USA, codice BPEE rev. 0, CRC32 `1F1C08FB` | 16.777.216 byte | `A9DEC84DFE7F62AB2220BAFAEF7479DA0929D066ECE16A6885F6226DB19085AF` |
| [Patch BPS](https://fari-vii.github.io/pokemon-quetzal-ita/patch/Quetzal-ITA-7B20-da-Emerald-USA.bps) | 15.331.477 byte | `C308820B84F41C0FE5C397DF7067572809366A27116C963D5F27D42962CEE653` |
| Quetzal ITA 7B20, CRC32 `05112FD8` | 33.554.432 byte | `D1D5C4C10D3B355D18DD7E5A8FC1672155A6273E5AB3102EB08137222B12C6CC` |

## Avvio locale

È un sito statico che richiede HTTPS o localhost. Per provarlo con Python 3, esegui `python -m http.server 8000 --bind 127.0.0.1` nella cartella del sito e apri [localhost](http://127.0.0.1:8000/). Mantieni le ROM fuori dalla cartella servita.

## Crediti

[Pokémon Quetzal](https://www.pokemonquetzal.app/es/) è un progetto di [Tenma](https://www.youtube.com/watch?v=5dwB2iD1U_0) e collaboratori. Questa traduzione amatoriale in italiano è indipendente. Pokémon e i relativi marchi appartengono ai rispettivi titolari.
