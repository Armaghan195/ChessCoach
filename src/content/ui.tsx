
import { createRoot } from 'react-dom/client';
import { Overlay } from './Overlay';
import { ChessService } from './chessService';

export function injectOverlay(chessService: ChessService) {
    // Create host element
    const host = document.createElement('div');
    host.id = 'chess-coach-overlay-host';
    document.body.appendChild(host);

    // Attach Shadow DOM
    const shadow = host.attachShadow({ mode: 'open' });

    // Create Root for React
    const rootEl = document.createElement('div');
    shadow.appendChild(rootEl);

    const root = createRoot(rootEl);
    root.render(<Overlay chessService={chessService} />);

    console.log('ChessCoach Overlay injected');
}
