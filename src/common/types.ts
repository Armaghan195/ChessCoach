export interface ChessMove {
    san: string;
    from: string;
    to: string;
    fen: string;
}

export interface MoveListState {
    moves: string[]; // SAN moves
    currentFen: string;
}

export interface EvaluationResult {
    bestMove: string;
    cp?: number; // centipawns
    mate?: number; // moves to mate
    pv: string; // principal variation
    depth: number;
    label?: 'Strong' | 'Playable' | 'Risky';
}

export interface EngineMessage {
    type: 'EVAL' | 'STOP' | 'CONFIG';
    fen?: string;
    depth?: number;
}

export interface EngineResponse {
    type: 'INFO' | 'BESTMOVE';
    data: EvaluationResult | string;
}
