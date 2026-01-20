import { ChessService } from './chessService';
import { StockfishService } from './engineService';
import { injectOverlay } from './ui';
import { ProbabilityEngine } from './coach/probability';
import { ExplanationEngine } from './coach/explanationEngine';
import { GameState } from './coach/gameState';

console.log('ChessCoach Content Script loaded');

const chessService = new ChessService();
const engine = new StockfishService();
const explainer = new ExplanationEngine();
// Initialize GameState with empty FEN or wait for first invalid position?
// Ideally we reset GameState on new game. 
// For now, let's lazy init or init with start.
let gameState = new GameState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

// Initialize listening
chessService.init();

// Track previous eval to calculate delta
let previousEvalCp: number | null = null;
let previousFen: string | null = null;

// 1. Subscribe Engine logic
chessService.subscribe((fen, lastMove) => {
    console.log('Valid Position Reconstructed (Index):', fen);

    // Check if new game (start position)
    if (fen === 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1') {
        gameState = new GameState(fen);
        previousEvalCp = null;
    }

    // Evaluate
    engine.evaluate(fen, 10, (result) => {
        // Coach Logic
        let winChance = null;
        let explanation = null;

        if (result.cp !== undefined) {
            winChance = ProbabilityEngine.getWinChance(result.cp);

            if (previousEvalCp !== null && previousFen !== null && lastMove) {
                explanation = explainer.getExplanation(
                    lastMove,
                    previousEvalCp,
                    result.cp,
                    fen
                );

                // Add to GameState
                gameState.addMove({
                    fen: fen,
                    move: lastMove,
                    cp: result.cp,
                    winChance: winChance ? winChance.w : 50, // rough approx
                    label: result.label
                });
            }

            previousEvalCp = -result.cp;
        }
        previousFen = fen;

        // Bundle data for UI
        const data = {
            ...result,
            winChance,
            explanation,
            summary: gameState.getSummary() // Send summary on every move so UI has it ready
        };

        window.postMessage({ type: 'ENGINE_RESULT_LOCAL', data: data }, '*');
    });
});

// We need to pass the engine or a way to subscribe to the Overlay
injectOverlay(chessService);
