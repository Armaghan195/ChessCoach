# How ChessCoach Works

ChessCoach is a Chrome Extension that integrates the Stockfish 16 chess engine directly into chess.com's interface. It works by "injecting" itself into the page, reading moves as they happen, maintaining its own internal game state, and running an analysis engine in the background.

## Architecture Overview

The extension is split into three main parts:

1.  **Content Script (`src/content`)**: The "Brain". It lives in the chess.com tab, reads the DOM, and manages the UI.
2.  **Engine Service**: A dedicated worker running Stockfish WebAssembly.
3.  **UI Overlay**: A React component injected into the page via Shadow DOM.

---

## 1. Move Extraction (The "Eyes")

The most critical part of the extension is seeing what is happening on the board.

*   **Logic**: `src/content/moveExtractor.ts`
*   **Mechanism**: A `MutationObserver` watches the move list container (e.g., `<wc-simple-move-list>`) for changes.
*   **Parsing**:
    *   It extracts the text of moves (e.g., "e4", "Nf3").
    *   **Piece Detection**: Since chess.com sometimes hides piece names (using icons instead), we explicitly search for the `data-figurine` attribute (e.g., `data-figurine="N"` for Knight) to ensure we read specific moves correctly (e.g., distinguishing a Knight text move from a Pawn text move).

## 2. State Reconstruction (The "Internal Board")

To avoid relying on chess.com's internal API (which is obfuscated), we rebuild the game state ourselves.

*   **Logic**: `src/content/chessService.ts`
*   **Library**: `chess.js`
*   **Process**:
    1.  Receive a list of SAN moves (Standard Algebraic Notation) from the extractor.
    2.  Reset an internal `chess.js` board.
    3.  Replay every move from the start of the game.
    4.  If valid, generate the **FEN** (Forsyth-Edwards Notation) string representing the current board position.

## 3. The Engine (The "Brain")

We use Stockfish 16 compiled to WebAssembly (WASM) for high-performance analysis.

*   **Logic**: `src/content/engineService.ts`
*   **Challenge**: Chrome Extensions strictly limit where "Workers" can be loaded from due to Content Security Policy (CSP).
*   **Solution**: **Blob URL Injection**.
    1.  We fetch the `stockfish.js` code as a text string.
    2.  We modify it on-the-fly to point to the correct WASM binary location (`chrome.runtime.getURL`).
    3.  We create a `Blob` from this code and spawn a Worker from that Blob. This tricks the browser into thinking the worker is "local" to the page context.
*   **Communication**: Use standard UCI (Universal Chess Interface) protocol commands (`position fen ...`, `go depth 10`).

## 4. The UI (The "Face")

*   **Logic**: `src/content/Overlay.tsx`
*   **Isolation**: The UI is wrapped in a **Shadow DOM** (`#chess-coach-root`). This ensures that chess.com's CSS doesn't break our UI, and our styles don't leak out to break their site.
*   **Framework**: React.
*   **Updates**: The Overlay subscribes to the `ChessService`. When a FEN changes, it calculates a new evaluation and updates the "Best Move" display.

## System Flow

1.  **User moves** piece on board.
2.  **MutationObserver** triggers `MoveExtractor`.
3.  `MoveExtractor` parses HTML -> `['e4', 'e5', 'Nf3']`.
4.  `ChessService` replays moves -> Generates FEN.
5.  `StockfishService` receives FEN -> Spawns Worker -> Returns `bestmove` & score.
6.  `Overlay` receives score -> Updates Green Box.
