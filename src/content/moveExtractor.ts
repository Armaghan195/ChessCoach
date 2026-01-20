import { MoveListState } from '../common/types';

export class MoveExtractor {
    private observer: MutationObserver | null = null;
    private onMoveUpdate: ((state: MoveListState) => void) | null = null;
    private lastMoves: string[] = [];

    // Selectors for different chess.com layouts
    private static SELECTORS = [
        'wc-simple-move-list',
        'vertical-move-list',
        '.move-list',
        '[data-cy="move-list"]',
        '#move-list'
    ];

    constructor() { }

    public listen(callback: (state: MoveListState) => void) {
        this.onMoveUpdate = callback;
        this.startObserving();
    }

    public stop() {
        if (this.observer) {
            this.observer.disconnect();
            this.observer = null;
        }
    }

    public getLastMoves(): string[] {
        return this.lastMoves;
    }

    private startObserving() {
        const moveListEl = this.findMoveList();
        if (!moveListEl) {
            // Retry logic could go here, for now just warn
            console.warn('ChessCoach: Move list not found. Retrying in 1s...');
            setTimeout(() => this.startObserving(), 1000);
            return;
        }

        console.log('ChessCoach: Move list found', moveListEl);

        // Initial read
        this.handleUpdate(moveListEl);

        // Observer
        this.observer = new MutationObserver(() => {
            this.handleUpdate(moveListEl);
        });

        this.observer.observe(moveListEl, {
            childList: true,
            subtree: true,
            characterData: true
        });
    }

    private findMoveList(): Element | null {
        for (const selector of MoveExtractor.SELECTORS) {
            const el = document.querySelector(selector);
            if (el) return el;
        }
        return null;
    }

    private handleUpdate(container: Element) {
        const moves = this.extractMoves(container);

        // Simple diff to avoid spamming updates
        if (JSON.stringify(moves) !== JSON.stringify(this.lastMoves)) {
            this.lastMoves = moves;
            // We don't have FEN here yet, consumer will generate it
            if (this.onMoveUpdate) {
                this.onMoveUpdate({ moves, currentFen: '' });
            }
        }
    }

    private extractMoves(container: Element): string[] {
        const moves: string[] = [];

        // Selectors for wc-simple-move-list and legacy
        // We look for elements that explicitly look like moves
        const nodes = container.querySelectorAll('.move .text, .node, span.move-text-component');

        if (nodes.length > 0) {
            nodes.forEach(node => {
                let text = node.textContent?.trim() || '';

                // Filter out obviously non-move text like "1." or results
                if (!text) return;
                if (text.match(/^\d+\.?$/)) return;
                if (text.match(/^(1-0|0-1|1\/2-1\/2)$/)) return;

                // Log HTML for debugging piece detection failures
                if (!text.match(/^[KQRBN]/) && text.length < 4 && !text.match(/^[a-h]/)) {
                    // console.log('Inspecting potential piece move:', text, 'Outer:', node.outerHTML);
                }

                // Detect piece icon if present
                let piecePrefix = '';

                // Priority 1: Check for data-figurine on any descendant (most robust)
                const figurineNode = node.querySelector('[data-figurine]');
                if (figurineNode) {
                    const fig = figurineNode.getAttribute('data-figurine');
                    if (fig) piecePrefix = fig.toUpperCase();
                }

                // Priority 2: Check classes if figurine not found
                if (!piecePrefix) {
                    const getPieceFromClass = (cls: string) => {
                        if (cls.match(/knight/i) || cls.match(/\b[wb]n\b/)) return 'N';
                        if (cls.match(/bishop/i) || cls.match(/\b[wb]b\b/)) return 'B';
                        if (cls.match(/rook/i) || cls.match(/\b[wb]r\b/)) return 'R';
                        if (cls.match(/queen/i) || cls.match(/\b[wb]q\b/)) return 'Q';
                        if (cls.match(/king/i) || cls.match(/\b[wb]k\b/)) return 'K';
                        return '';
                    };

                    const checkElement = (el: Element | null) => {
                        if (!el) return '';
                        if (el.className && typeof el.className === 'string') {
                            const p = getPieceFromClass(el.className);
                            if (p) return p;
                        }
                        const nested = el.querySelector('[class*="icon"], [class*="piece"], .img');
                        if (nested && nested.className && typeof nested.className === 'string') {
                            return getPieceFromClass(nested.className);
                        }
                        return '';
                    };

                    piecePrefix = checkElement(node);
                    if (!piecePrefix && node.previousElementSibling) {
                        piecePrefix = checkElement(node.previousElementSibling);
                    }
                }

                // Priority 3: Check data-figurine on the node itself or parent (fallback)
                if (!piecePrefix) {
                    if (node.hasAttribute('data-figurine')) piecePrefix = node.getAttribute('data-figurine') || '';
                    else if (node.parentElement?.hasAttribute('data-figurine')) piecePrefix = node.parentElement.getAttribute('data-figurine') || '';
                }

                if (piecePrefix && !text.startsWith(piecePrefix)) {
                    // Only prepend if capital letter not already there (sometimes text includes it)
                    if (!/^[KQRBN]/.test(text)) {
                        text = piecePrefix + text;
                    }
                }

                // Final safety check: if clean text is just coordinate like "d6", but visually it was a piece,
                // we might have missed it. 
                // But we can't guess.

                const cleanText = text.replace(/[#\?!]/g, '');
                if (cleanText) moves.push(cleanText);
            });
        }

        console.log('Extracted moves:', moves);
        return moves;
    }
}
