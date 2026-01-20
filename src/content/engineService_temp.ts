import { EvaluationResult } from '../common/types';

export class StockfishService {
    private worker: Worker;

    private onEval: ((result: EvaluationResult) => void) | null = null;

    constructor() {
        // We assume stockfish.js is in the public/assets folder or at root
        const workerUrl = chrome.runtime.getURL('stockfish.js');
        console.log('Initializing Stockfish Worker from:', workerUrl);

        this.worker = new Worker(workerUrl);

        this.worker.onmessage = (e) => this.handleMessage(e);
        this.worker.postMessage('uci');
    }

    public evaluate(fen: string, depth: number = 10, cb?: (result: EvaluationResult) => void) {
        if (cb) this.onEval = cb;

        // Stop any previous search
        this.worker.postMessage('stop');
        this.worker.postMessage('setoption name MultiPV value 3');
        this.worker.postMessage(`position fen ${fen}`);
        this.worker.postMessage(`go depth ${depth}`);
    }

    private handleMessage(e: MessageEvent) {
        const line = e.data;
        // Simple console log for debug
        // console.log('SF:', line);

        if (line === 'uciok') {

            console.log('Stockfish Ready');
        }

        if (line.startsWith('bestmove')) {
            const bestMove = line.split(' ')[1];
            // We might parse the rest later
            if (this.onEval) {
                this.onEval({
                    bestMove,
                    pv: '', // TODO: parse from info
                    depth: 0
                });
            }
        }
    }
}
