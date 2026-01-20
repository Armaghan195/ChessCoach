import { Chess } from 'chess.js';

export interface Explanation {
    type: 'BLINDER' | 'MISTAKE' | 'INACCURACY' | 'GOOD' | 'BEST' | 'BOOK';
    message: string;
    themes: string[];
}

export class ExplanationEngine {

    public getExplanation(
        _moveIdentifier: string,
        evalBefore: number | null,
        evalAfter: number | null,
        fenAfter: string
    ): Explanation {
        // If we don't have enough data (e.g. start of game), return generic
        if (evalBefore === null || evalAfter === null) {
            return {
                type: 'BOOK',
                message: "Opening theory.",
                themes: ['Opening']
            };
        }

        const diff = evalAfter - evalBefore;
        // Invert if it was Black's move (engine always gives score relative to white or side to move? 
        // Need to standardize. Usually engines give score relative to side-to-move, 
        // or absolute. Let's assume absolute (White +) for now, we'll verify.)
        // Actually, let's assume raw CP diff relative to the player who moved.
        // If I am White, and score went from +100 to -100, I lost 200.
        // We will pass in "Player's gain" as diff.

        const absDiff = Math.abs(diff);

        if (diff < -200) {
            return {
                type: 'BLINDER',
                message: "This move is a blunder. You significantly weakened your position.",
                themes: this.detectThemes(fenAfter, true)
            };
        } else if (diff < -100) {
            return {
                type: 'MISTAKE',
                message: "A mistake. There were much stronger alternatives.",
                themes: this.detectThemes(fenAfter, true)
            };
        } else if (diff < -50) {
            return {
                type: 'INACCURACY',
                message: "A slight inaccuracy. Not the best, but playable.",
                themes: this.detectThemes(fenAfter, false)
            };
        } else if (diff > 50) {
            return {
                type: 'GOOD',
                message: "Strong move! You improved your position.",
                themes: this.detectThemes(fenAfter, false)
            };
        }

        return {
            type: 'BEST',
            message: "Solid move. Maintains the balance.",
            themes: this.detectThemes(fenAfter, false)
        };
    }

    private detectThemes(fen: string, isNegative: boolean): string[] {
        const themes: string[] = [];
        const chess = new Chess(fen);

        // Simple heuristics using chess.js
        if (chess.isCheck()) themes.push('King Safety');

        // Check for isolated pawns or weird structure (very basic)
        // This is a placeholder for more advanced heuristic functions

        if (isNegative) {
            themes.push('Tactical Error');
        } else {
            themes.push('Positional');
        }

        return themes;
    }
}
