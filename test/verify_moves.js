import fs from 'fs';
import { JSDOM } from 'jsdom';
import { Chess } from 'chess.js';

// Read mock file
const html = fs.readFileSync('test/mock_moves.html', 'utf8');
const dom = new JSDOM(html);
const document = dom.window.document;

// Extraction Logic (matches src/content/index.ts goal)
function extractMoves(doc) {
    const moves = [];
    // Selector for standard move list
    const nodes = doc.querySelectorAll('.vertical-move-list .node');

    nodes.forEach(node => {
        const text = node.textContent.trim();
        // Filter out move numbers (1., 2., etc) and empty strings
        if (!text.match(/^\d+\.?$/) && text) {
            moves.push(text);
        }
    });
    return moves;
}

const extractedFunc = extractMoves(document);
console.log('Extracted Moves:', extractedFunc);

// Verification with Chess.js
try {
    const chess = new Chess();
    extractedFunc.forEach(move => chess.move(move));
    console.log('Reconstructed FEN:', chess.fen());
    console.log('Verification: SUCCESS');
} catch (e) {
    console.error('Verification: FAILED', e);
}
