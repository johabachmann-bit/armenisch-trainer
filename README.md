# Rochade · Learn Eastern Armenian

An offline Eastern Armenian vocabulary trainer with English as the base language. Start it from the project folder with `python3 -m http.server 4400 --bind 127.0.0.1 --directory app` and [open the app](http://127.0.0.1:4400/). No installation or sign-in. Only the contents of `app/` are served. The chat and the raw data do not belong in the project.

The published copy lives at https://johabachmann-bit.github.io/armenisch-trainer/app/. On an iPhone, open it in Safari and choose Share → Add to Home Screen. After the first complete load a service worker keeps the files available offline. Progress is stored in the localStorage of that address; clearing the website data removes it. There is no sync. Audio only appears when the device has a local Armenian system voice.

## Playing

The board opens every lesson directly. Keys 1–4 pick answers and Enter moves on. In typing mode the shown transliteration and every English variant separated by / count. Case, spaces, punctuation, brackets, a leading “to”/“a”/“the” and contractions such as “I'm” do not matter. A correct answer gives 10 XP, from the third in a row 15 XP. A mistake puts the card back up to two places in the round. On the board, the latest answer per card counts. A correct answer on a new or due card moves it to the next box, due again after 1, 3, 7, 14, 30 and then 60 days; practising a card before it is due keeps its schedule, and a mistake makes it due again at once. “Review” mixes due cards from all lessons in rounds of at most 20 cards. Manual practice is always possible.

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
    {"hy":"Սուրճ եմ ուզում","lat":"Soorj em oozoom","en":"I want coffee","image":"images/cafe.webp","aliases":["Surj em uzum"]}
  ]
}
```

Every lesson needs at least one card. The hy field is the unique key for the learning progress. For optional images put files in `app/images/` with simple file names without spaces. aliases and image are optional. From lesson 65 on a further board appears. With every change, raise the version number in cacheName in `app/sw.js`; installed copies then update and reload by themselves the next time they are opened. Keep the storage key in app.js.
