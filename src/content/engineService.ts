import { EvaluationResult } from '../common/types';

export class StockfishService {
    private worker: Worker | null = null;
    private pendingCmds: string[] = [];
    private onEval: ((result: EvaluationResult) => void) | null = null;

    constructor() {
        this.initWorker();
    }

    private async initWorker() {
        try {
            const scriptUrl = chrome.runtime.getURL('stockfish.js');
            const wasmUrl = chrome.runtime.getURL('stockfish.wasm');

            console.log('Fetching Stockfish script from:', scriptUrl);
            const response = await fetch(scriptUrl);
            const scriptContent = await response.text();

            // Configure Module to locate WASM file correctly
            // We inject a global Module object that Emscripten-compiled scripts typically check
            const blobContent = `
        var Module = {
          locateFile: function(path, prefix) {
            if (path.indexOf('stockfish.wasm') > -1) {
              return '${wasmUrl}';
            }
            return prefix + path;
          }
        };
        ${scriptContent}
      `;

            const blob = new Blob([blobContent], { type: 'application/javascript' });
            const blobUrl = URL.createObjectURL(blob);

            console.log('Starting Worker from Blob URL');
            this.worker = new Worker(blobUrl);

            this.worker.onmessage = (e) => this.handleMessage(e);
            this.worker.onerror = (e) => console.error('Stockfish Worker Error:', e);

            // Flush pending
            this.pendingCmds.forEach(cmd => this.worker?.postMessage(cmd));
            this.pendingCmds = [];

            console.log('Stockfish Worker created, sending uci...');
            this.post('uci');

        } catch (e) {
            console.error('Failed to initialize Stockfish Worker:', e);
        }
    }

    private post(msg: string) {
        if (this.worker) {
            // console.log('Sending to Engine:', msg);
            this.worker.postMessage(msg);
        } else {
            console.log('Queueing command:', msg);
            this.pendingCmds.push(msg);
        }
    }

    public evaluate(fen: string, depth: number = 10, cb?: (result: EvaluationResult) => void) {
        if (cb) this.onEval = cb;
        console.log('Evaluating FEN:', fen);

        this.post('stop');
        this.post('setoption name MultiPV value 3');
        this.post(`position fen ${fen}`);
        this.post(`go depth ${depth}`);
    }

    private handleMessage(e: MessageEvent) {
        const line = e.data;

        // Log for debug
        // console.log('SF:', line);

        if (line === 'uciok') {
            console.log('Stockfish Ready (uciok received)');
        }

        // Parse info lines for depth, score, pv
        if (line.startsWith('info') && line.includes(' pv ')) {
            this.parseInfoLine(line);
        }

        if (line.startsWith('bestmove')) {
            // const bestMove = line.split(' ')[1];
            // parsing handled in info usually, but we ensure we emit if missing
            // For now, we rely on info updates for rich data
        }
    }

    private parseInfoLine(line: string) {
        // Example: info depth 10 ... score cp 50 ... pv e2e4 e7e5
        // We only care about multipv 1 (best line) for the main label usually, 
        // but if we support candidate moves, we can extract others.
        // For MVP, if it contains 'multipv' and it's not 1, we might skip or store separately.
        // Let's assume we focus on the primary line for the main callback for now.

        if (line.includes('multipv') && !line.includes('multipv 1')) return;

        const result: EvaluationResult = {
            bestMove: '',
            pv: '',
            depth: 0
        };

        // Extract Depth
        const depthMatch = line.match(/depth (\d+)/);
        if (depthMatch) result.depth = parseInt(depthMatch[1], 10);

        // Extract PV
        const pvIndex = line.indexOf(' pv ');
        if (pvIndex !== -1) {
            result.pv = line.substring(pvIndex + 4).trim();
            result.bestMove = result.pv.split(' ')[0];
        }

        // Extract Score
        const cpMatch = line.match(/score cp (-?\d+)/);
        const mateMatch = line.match(/score mate (-?\d+)/);

        if (mateMatch) {
            result.mate = parseInt(mateMatch[1], 10);
            result.label = result.mate > 0 ? 'Strong' : 'Risky';
        } else if (cpMatch) {
            result.cp = parseInt(cpMatch[1], 10);
            result.label = this.getLabel(result.cp);
        }

        if (this.onEval && result.bestMove) {
            this.onEval(result);
        }
    }

    private getLabel(cp: number): 'Strong' | 'Playable' | 'Risky' {
        // Perspective: Engine output is usually relative to side to move.
        // +100 means side-to-move is winning.
        if (cp > 100) return 'Strong';
        if (cp < -100) return 'Risky';
        return 'Playable';
    }
}
