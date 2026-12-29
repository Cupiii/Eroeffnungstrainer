# Fremde Bestandteile

- **Stockfish.js 10.0.2** (`stockfish.js`, `stockfish-wasm.js`): GPL v3, siehe `lizenzen/stockfish-GPL-3.0.txt`. Quelltext: https://github.com/niklasf/stockfish.js. In `stockfish-wasm.js` ist die WebAssembly-Datei als Text eingebettet, sonst ist nichts geändert. Der Trainer spricht mit Stockfish nur über Textnachrichten (UCI).
- **Maia-3, 23M** (`maia.bin`, `maia-zuege.json`): CSSLab, Universität Toronto, GNU AGPL v3, siehe `lizenzen/maia-3-AGPL-3.0.txt`. Quelltext und Originalgewichte: https://github.com/CSSLab/maia3 und https://huggingface.co/UofTCSSLab. Geändert am 29.12.2026: ONNX-Fassung auf 8 Bit verkleinert, nur die Ausgabe der Zugwahrscheinlichkeiten behalten. Der Quelltext der Einbindung ist `maia-arbeiter.js` in diesem Verzeichnis.
- **ONNX Runtime Web 1.31.1** (`ort.js`, `ort.wasm`): Microsoft, MIT-Lizenz, siehe `lizenzen/onnxruntime-MIT.txt`.
- **chess.js 0.10.3** (`chess.js`): BSD-Lizenz, siehe `lizenzen/chess.js-BSD.txt`.
- **Schachfiguren** (`figuren.js`): Colin M. L. Burnett, CC BY-SA 3.0, https://creativecommons.org/licenses/by-sa/3.0/deed.de
- **Schrift Figtree**: SIL Open Font License, wird von Google Fonts geladen.
