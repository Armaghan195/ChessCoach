
export class ProbabilityEngine {
    /**
     * Converts centipawns to win percentage (0-100)
     * Using a simplified logistic formula: P(win) = 1 / (1 + 10^(-cp/400))
     * This is an approximation commonly used in engines.
     */
    public static getWinChance(cp: number): { w: number, d: number, l: number } {
        // Handle mate scores
        if (cp > 10000) return { w: 100, d: 0, l: 0 };
        if (cp < -10000) return { w: 0, d: 0, l: 100 };

        // const k = 4; // Sharpness factor
        const chance = 1 / (1 + Math.pow(10, -cp / 400));

        let win = chance * 100;
        let loss = (1 - chance) * 100;
        let draw = 0;

        // Draw probability is higher when score is close to 0
        // Simple heuristic: Draw soak from win/loss near 0
        const drawFactor = Math.max(0, 1 - Math.abs(cp) / 200) * 40; // Max 40% draw chance at 0cp

        // Redistribute
        win -= drawFactor / 2;
        loss -= drawFactor / 2;
        draw = drawFactor;

        // Clamp
        return {
            w: Math.max(0, Math.min(100, win)),
            d: Math.max(0, Math.min(100, draw)),
            l: Math.max(0, Math.min(100, loss))
        };
    }
}
