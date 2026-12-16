# Rochade · Learn Eastern Armenian

An offline Eastern Armenian vocabulary trainer with English as the base language. Start it from the project folder with `python3 -m http.server 4400 --bind 127.0.0.1 --directory app` and [open the app](http://127.0.0.1:4400/). No installation or sign-in. Only the contents of `app/` are served. The chat and the raw data do not belong in the project.

The published copy lives at https://johabachmann-bit.github.io/armenisch-trainer/app/. On an iPhone, open it in Safari and choose Share → Add to Home Screen. After the first complete load a service worker keeps the trainer available offline. Progress is stored in the localStorage of that address. Clearing the website data removes it. There is no sync.

## Playing

The board opens every lesson directly. Keys 1–4 pick answers and Enter moves on. In typing mode the shown transliteration and every English variant separated by / count. Case, spaces, punctuation, brackets, a leading “to”/“a”/“the” and contractions such as “I'm” do not matter. A correct answer gives 10 XP, from the third in a row 15 XP. A mistake puts the card back up to two places in the round. On the board, the latest answer per card counts. A correct answer on a new or due card moves it to the next box, due again after 1, 3, 7, 14, 30 and then 60 days; practising a card before it is due keeps its schedule, and a mistake makes it due again at once. “Review” mixes due cards from all lessons in rounds of at most 20 cards. Manual practice is always possible.

## Pronunciation

A correct answer plays the Eastern Armenian pronunciation. Use the speaker button on the answer to hear it again. **Mute audio** applies to both automatic playback and replay and is remembered on the device.

Each clip is saved for offline use when played online. To make every pronunciation available before going offline, open the trainer from its Home Screen icon, tap **Download audio for offline use**, and leave the trainer open until it confirms completion. If interrupted, tap it again to download the remaining clips. The 1,239 mono MP3s take 6.62 MB in total.

Wikimedia Commons and Lingua Libre supplied 795 native recordings by Vahagn Petrosyan, Azniv Stepanian (WMAM) and other contributors. The recordings carry CC BY or CC BY-SA licences, versions 3.0 and 4.0. The per-card credits link to each author’s source file and licence. [Audio credits](app/audio/CREDITS.md)

The other 444 clips were generated locally with the Piper Gor `hy_AM` voice by Davit (`davit312`). The model and its training dataset are listed under GPL 2.0. [Model repository](https://huggingface.co/davit312/piper-TTS-Armenian) · [Piper voice card](https://huggingface.co/rhasspy/piper-voices/raw/0d907f158acc877ddeebcbf827659ee13bea8bcd/hy/hy_AM/gor/medium/MODEL_CARD)

## Vocabulary and licences

* Squares 1–12 hold 147 private cards based on Jaquelin’s lessons, edited, supplemented and translated into English. The Latin spellings follow her notes and write the pronunciation (for example *yerqel* for երգել), partly standardised. For “he/she is not” the standalone negation չէ is used; the classroom form չի is used as an auxiliary.
* Squares 13–64 hold 1,092 entries. They are based on the authors of the [English Wiktionary](https://en.wiktionary.org/wiki/Category:Armenian_lemmas), extracted with Wiktextract by Tatu Ylonen via [Kaikki Armenian](https://kaikki.org/dictionary/Armenian/), retrieved on 14 Dec 2026. The English meanings are chosen and shortened from those entries’ English senses. Edited core vocabulary under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The revision histories of the entries name the contributors.
* The words were selected by matching against the Armenian entries of the English Wiktionary. Everyday words and Armenian translations from the [German Wiktionary](https://de.wiktionary.org/) via [Kaikki German](https://kaikki.org/dewiktionary/rawdata.html) were added, ranked by frequent words from the [Leipzig Corpora Collection](https://downloads.wortschatz-leipzig.de/corpora/hye_wikipedia_2021_100K.tar.gz), Leipzig University, SAW Leipzig and InfAI, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The word list of the Armenian Wikipedia 2021 with 100,000 sentences was used for weighting, so the corpus also contains more formal language. ≈ marks automatically approximated transliterations, not checked phonetic spelling. Words with several meanings show a selection of them. No complete native-speaker review.

## Adding book lessons

After checking the scans, append one object per lesson to the array in `app/vocab.json`, for example

```json
{
  "title": "At the café",
  "source": "Book · Chapter 1",
  "cards": [
    {"id":"l65-c01","hy":"Սուրճ եմ ուզում","lat":"Soorj em oozoom","en":"I want coffee","image":"images/cafe.webp","aliases":["Surj em uzum"]}
  ]
}
```

Every lesson needs at least one card. The `hy` field is the unique key for learning progress. Give each card a stable, unique `id` and add a mono MP3 under `app/audio/` with that ID as the filename, for example `l65-c01.mp3`. Add the recording's credit to `app/audio/CREDITS.md`. For optional images put files in `app/images/` with simple file names without spaces. `aliases` and `image` are optional. From lesson 65 on a further board appears.

Raise `cacheName` in `app/sw.js` with each app update so installed copies update and reload automatically. Raise `audioCacheName` when replacing existing audio files so the app fetches the new clips. Keep the storage key in `app/app.js`.
