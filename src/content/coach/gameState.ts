
export interface MoveData {
    fen: string;
    move: string;
    cp: number;
    winChance: number; // 0-100
    label: string | undefined;
}

export class GameState {
    private moves: MoveData[] = [];
    private startFen: string = '';

    constructor(startFen: string) {
        this.startFen = startFen;
    }

    public addMove(data: MoveData) {
        this.moves.push(data);
    }

    public getSummary(): {
        opening: string,
        turningPoint: number | null,
        bestMove: string | null,
        mistakeCount: number
    } {
        let maxDrop = 0;
        let turningPointIndex = null;
        let bestMoveStr = null;
        let bestGain = 0;
        let mistakeCount = 0;

        for (let i = 1; i < this.moves.length; i++) {
            const prev = this.moves[i - 1];
            const curr = this.moves[i];

            // Assume simple CP diff for now
            const diff = curr.cp - prev.cp;

            // NOTE: This logic needs to know whose turn it was.
            // If it was white's turn, a drop in CP (positive to negative) is bad for white.
            // If it was black's turn, a rise in CP (negative to positive) is bad for black.
            // But we are storing raw engine CP (usually relative to side to move).
            // Let's assume we fixed CP to be ALWAYS WHITE RELATIVE for storage in previous steps?
            // Wait, in index.ts I used `previousEvalCp = -result.cp`.
            // So `previousEvalCp` is from opponent perspective.
            // Let's rely on labels if available, or just simple heuristic.

            if (curr.label === 'Risky') mistakeCount++;
            if (curr.label === 'Strong') {
                // Potential best move candidate
            }
        }

        return {
            opening: "Unknown Opening",
            turningPoint: turningPointIndex,
            bestMove: bestMoveStr,
            mistakeCount
        };
    }
}
