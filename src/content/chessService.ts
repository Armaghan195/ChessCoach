import { Chess } from 'chess.js';
import { MoveExtractor } from './moveExtractor';

type StateChangeCallback = (fen: string, lastMove: string | null) => void;

export class ChessService {
    private chess: Chess;
    private extractor: MoveExtractor;
    private listeners: StateChangeCallback[] = [];
    private isAnalysisMode: boolean = false;

    // MVP 0.2: Coach History
    private history: { fen: string, move: string | null }[] = [];
    // private realGameFen: string = ''; 

    constructor() {
        this.chess = new Chess();
        this.extractor = new MoveExtractor();
    }

    public init() {
        this.extractor.listen((state) => {
            if (!this.isAnalysisMode) {
                this.rebuildGame(state.moves);
            }
        });
    }

    public subscribe(callback: StateChangeCallback) {
        this.listeners.push(callback);
        // Immediately notify with current state if valid
        if (this.chess.fen() !== 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1') {
            callback(this.chess.fen(), null);
        }
    }

    public getFen(): string {
        return this.chess.fen();
    }

    public getPgn(): string {
        return this.chess.pgn();
    }

    public getHistory() {
        return this.history;
    }

    public toggleAnalysisMode(enabled: boolean) {
        this.isAnalysisMode = enabled;
        if (enabled) {
            // this.realGameFen = this.chess.fen();
        } else {
            // Revert to real game
            // We need to trigger a rebuild or just wait for next update.
            // Better to force an update from extractor logic if possible, 
            // but extractor only sends on mutation. 
            // We can just ask extractor for current moves or cache them.
            // For MVP simplicity, we might desync until next move if we don't cache moves.
            // Let's modify rebuildGame to store last moves.
            this.rebuildGame(this.extractor.getLastMoves());
        }
    }

    public makeVirtualMove(san: string): boolean {
        if (!this.isAnalysisMode) return false;

        try {
            const result = this.chess.move(san);
            if (result) {
                this.notifyListeners(result.san);
                return true;
            }
        } catch {
            return false;
        }
        return false;
    }

    public makeLegalMove(san: string): boolean {
        try {
            this.chess.move(san);
            return true;
        } catch {
            return false;
        }
    }

    private notifyListeners(lastMove: string | null) {
        const fen = this.chess.fen();
        this.listeners.forEach(cb => cb(fen, lastMove));
    }

    private rebuildGame(moves: string[]) {
        // Reset board
        this.chess.reset();
        this.history = [{ fen: this.chess.fen(), move: null }];

        let valid = true;
        let lastMoveStr = null;

        for (const move of moves) {
            try {
                const result = this.chess.move(move);
                if (result) {
                    lastMoveStr = move;
                    this.history.push({ fen: this.chess.fen(), move: move });
                }
            } catch (e) {
                console.warn(`ChessCoach: Invalid move sequence at "${move}". Stopping rebuild.`);
                valid = false;
                break;
            }
        }

        if (valid) {
            const fen = this.chess.fen();
            console.log('ChessService: Rebuilt valid game. FEN:', fen);
            this.listeners.forEach(cb => cb(fen, lastMoveStr));
        } else {
            console.warn('ChessService: Game rebuild failed.');
        }
    }
}
