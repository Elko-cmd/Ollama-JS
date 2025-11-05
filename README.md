# Ollama Web Client (einfach)

Eine minimalistische Ein-Seiten-Web-App, die eine Ollama-Instanz per HTTP anspricht.

## Anforderungen
- Eine laufende Ollama-Instanz im Netzwerk, standardmäßig hier: `http://192.168.1.206:11434`
- Ein moderner Browser

## Start
1. Öffne die Datei `index.html` direkt im Browser (Doppelklick oder per Rechtsklick → Öffnen mit → Browser).
2. Stelle oben die API-URL ein (voreingestellt ist `http://192.168.1.206:11434`).
3. Warte, bis die Modellliste geladen wurde.
4. Prompt eingeben und auf „Senden“ klicken. Die Antwort erscheint unten, optional als Stream.

## Hinweise
- Die App nutzt `GET /api/tags` zum Laden der Modelle und `POST /api/generate` für Textgenerierung.
- Streaming ist standardmäßig aktiviert. Bei Verbindungsproblemen Streaming testweise deaktivieren.
- Falls der Browser CORS-Fehler meldet, muss die Ollama-Instanz CORS erlauben (neuere Versionen setzen in der Regel `Access-Control-Allow-Origin: *`). Alternativ kann ein lokaler Proxy verwendet werden.

## Anpassung
- UI-Anpassungen: `styles.css`
- API- und Streaming-Logik: `script.js`


