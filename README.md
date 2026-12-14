# Rochade · Ostarmenisch lernen

Im Projektordner mit `python3 -m http.server 4400 --bind 127.0.0.1 --directory app` starten und [die App öffnen](http://127.0.0.1:4400/). Keine Installation oder Anmeldung. Nur der Inhalt von `app/` wird ausgeliefert. Der Chat und die Rohdaten gehören nicht ins Projekt.

Nach dem ersten vollständigen Laden speichert ein Service Worker die Dateien offline, sofern der Browser dies erlaubt. Der Lernstand liegt im localStorage dieser Browseradresse. Das Löschen der Websitedaten entfernt ihn. Audio erscheint nur mit einer lokalen armenischen Systemstimme.

Die Vorschauadresse ist nur am Mac erreichbar. Für ein iPhone muss der Ordner separat auf dem Gerät über einen lokalen statischen Server unter localhost geöffnet werden. Für den Offline-Cache braucht der Browser localhost oder HTTPS. Es gibt keine Synchronisierung.

## Spielen

Das Brett öffnet jede Lektion direkt. Die Tasten 1–4 wählen Antworten, Enter geht weiter. Im Eingabemodus gelten auch die angezeigte Umschrift und die mit / getrennten deutschen Varianten. Großschreibung, Leer- und Satzzeichen spielen keine Rolle. Treffer geben 10 XP, ab dem dritten in Folge 15 XP. Auf dem Brett zählt die zuletzt richtige Antwort pro Karte. Ein Fehler stellt die Karte in der Runde bis zu zwei Plätze zurück. „Wiederholen“ mischt fällige Karten aus allen Lektionen in Runden mit höchstens 20 Karten. Manuelles Training bleibt jederzeit möglich.

## Wortschatz und Lizenzen

* Felder 1–12 enthalten 147 private Lernkarten nach Jaquelins Unterricht, redaktionell ergänzt und ins Deutsche übersetzt. Die lateinischen Schreibweisen folgen ihren Notizen, teils vereinheitlicht. Bei „er/sie ist nicht“ steht die selbstständige Verneinung չէ. Die Unterrichtsform չի wird als Hilfsverb gebraucht.
* Felder 13–64 enthalten 1.092 Einträge. Grundlage sind die Autorinnen und Autoren des [englischen](https://en.wiktionary.org/wiki/Category:Armenian_lemmas) und [deutschen Wiktionary](https://de.wiktionary.org/), extrahiert mit Wiktextract von Tatu Ylonen über [Kaikki Armenisch](https://kaikki.org/dictionary/Armenian/) und [Kaikki Deutsch](https://kaikki.org/dewiktionary/rawdata.html), abgerufen am 14.12.2026. Bearbeiteter Grundwortschatz unter [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Die Versionsgeschichten der jeweiligen Stichwörter nennen die Mitwirkenden.
* Für die Auswahl wurden die armenischen Wörter mit den armenischen Einträgen des englischen Wiktionary abgeglichen. Alltagswörter und redigierte deutsch-armenische Übersetzungspaare ergänzen häufige Wörter aus der [Leipzig Corpora Collection](https://downloads.wortschatz-leipzig.de/corpora/hye_wikipedia_2021_100K.tar.gz), Universität Leipzig, SAW Leipzig und InfAI, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Verwendet wurde die Wortliste der armenischen Wikipedia 2021 mit 100.000 Sätzen zur Gewichtung. Der Korpus enthält entsprechend auch formellere Sprache. Deutsche Bedeutungen wurden ausgewählt, übersetzt und gekürzt. ≈ markiert automatisch angenäherte Umschriften, keine geprüfte Lautschrift. Mehrdeutige Wörter zeigen eine Auswahl ihrer Bedeutungen. Keine vollständige muttersprachliche Prüfung.

## Buchlektionen ergänzen

Nach Prüfung der Scans für jede Lektion ein Objekt ans Array in `app/vocab.json` anhängen, etwa

```json
{
  "title": "Im Café",
  "source": "Buch · Kapitel 1",
  "cards": [
    {"hy":"Սուրճ եմ ուզում","lat":"Soorj em oozoom","de":"Ich möchte Kaffee","image":"images/cafe.webp","aliases":["Surj em uzum"]}
  ]
}
```

Jede Lektion braucht mindestens eine Karte. Das Feld hy dient als eindeutiger Schlüssel für den Lernstand. Für optionale Bilder Dateien in `app/images/` mit einfachen Dateinamen ohne Leerzeichen nutzen. aliases und image sind optional. Ab Lektion 65 erscheint ein weiteres Brett. Bei jeder Änderung in `app/sw.js` die Versionsnummer in cacheName erhöhen und nach der Installation neu laden. Den Speicherschlüssel in app.js beibehalten.
