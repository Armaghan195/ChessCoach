import React, { useEffect, useState } from 'react';
import { ChessService } from './chessService';

interface OverlayProps {
    chessService: ChessService;
}

export const Overlay: React.FC<OverlayProps> = ({ chessService }) => {
    const [fen, setFen] = useState<string>('');
    const [isOpen, setIsOpen] = useState(true);
    const [evaluation, setEvaluation] = useState<any>(null);

    // New features state
    const [learningMode, setLearningMode] = useState(false);
    const [analysisMode, setAnalysisMode] = useState(false);
    const [virtualMove, setVirtualMove] = useState('');
    const [isSummaryOpen, setIsSummaryOpen] = useState(false);

    useEffect(() => {
        // Subscribe to chess updates
        chessService.subscribe((newFen, _move) => {
            setFen(newFen);
            // Reset eval on new move
            setEvaluation(null);
        });

        // Listen for engine results from local window
        const messageListener = (event: MessageEvent) => {
            if (event.source !== window) return;
            const msg = event.data;
            if (msg && msg.type === 'ENGINE_RESULT_LOCAL') {
                setEvaluation(msg.data);
            }
        };
        window.addEventListener('message', messageListener);
        return () => window.removeEventListener('message', messageListener);
    }, []);

    const handleAnalysisToggle = () => {
        const newState = !analysisMode;
        setAnalysisMode(newState);
        chessService.toggleAnalysisMode(newState);
        setEvaluation(null); // Clear old eval
    };

    const handleVirtualMove = (e: React.FormEvent) => {
        e.preventDefault();
        if (chessService.makeVirtualMove(virtualMove)) {
            setVirtualMove('');
        }
    };

    const handleExportPgn = () => {
        const pgn = chessService.getPgn();
        const blob = new Blob([pgn], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'game.pgn';
        a.click();
        URL.revokeObjectURL(url);
    };

    const getEvalColor = (label?: string) => {
        if (label === 'Strong') return '#81b64c'; // Green
        if (label === 'Risky') return '#fa412d'; // Red
        return '#fab42d'; // Yellow/Orange
    };

    const getEvalColorHex = (type?: string) => {
        switch (type) {
            case 'BLINDER': return '#fa412d';
            case 'MISTAKE': return '#ff9f1c';
            case 'INACCURACY': return '#ffd166';
            case 'GOOD': return '#06d6a0';
            case 'BEST': return '#81b64c';
            default: return '#888';
        }
    };

    return (
        <div style={{
            position: 'fixed',
            top: '80px',
            right: '20px',
            width: '320px',
            backgroundColor: '#262421',
            color: '#e5e5e5',
            borderRadius: '8px',
            boxShadow: '0 4px 6px rgba(0,0,0,0.3)',
            zIndex: 9999,
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
        }}>
            <div style={{ padding: '12px', borderBottom: '1px solid #3c3b39', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>ChessCoach</h3>
                <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                        onClick={() => setLearningMode(!learningMode)}
                        title="Toggle Learning Mode"
                        style={{ background: learningMode ? '#81b64c' : '#444', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer', fontSize: '12px', padding: '2px 6px' }}
                    >
                        Learn
                    </button>
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer' }}
                    >
                        {isOpen ? '▼' : '▲'}
                    </button>
                </div>
            </div>

            {isOpen && (
                <div style={{ padding: '16px' }}>
                    <div style={{ marginBottom: '12px' }}>
                        <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>CURRENT FEN</div>
                        <code style={{ display: 'block', padding: '8px', background: '#1e1e1e', borderRadius: '4px', fontSize: '10px', wordBreak: 'break-all' }}>
                            {fen || 'Waiting for game...'}
                        </code>
                    </div>

                    <div style={{ marginBottom: '12px' }}>
                        <div style={{ fontSize: '12px', color: '#888', marginBottom: '4px' }}>COACH'S INSIGHT</div>
                        {evaluation ? (
                            learningMode ? (
                                <div style={{ padding: '12px', background: '#1e1e1e', borderRadius: '4px', textAlign: 'center', color: '#888', fontStyle: 'italic' }}>
                                    <span>Hidden (Learning Mode)</span>
                                </div>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                    {/* Evaluation Header */}
                                    <div style={{ padding: '8px', background: '#1e1e1e', borderRadius: '4px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                                            <span style={{ fontWeight: 'bold', fontSize: '14px', color: getEvalColor(evaluation.label) }}>
                                                {evaluation.cp !== undefined ? (evaluation.cp > 0 ? `+${evaluation.cp / 100}` : `${evaluation.cp / 100}`) : (evaluation.mate ? `#${evaluation.mate}` : '...')}
                                            </span>
                                            <span style={{ fontSize: '10px', padding: '2px 4px', borderRadius: '4px', background: getEvalColor(evaluation.label), color: '#000', fontWeight: 'bold' }}>
                                                {evaluation.label || 'Eval'}
                                            </span>
                                        </div>

                                        {/* Win Probability Bar */}
                                        {evaluation.winChance && (
                                            <div style={{ display: 'flex', height: '6px', borderRadius: '3px', overflow: 'hidden', marginTop: '4px' }}>
                                                <div style={{ flex: evaluation.winChance.w, background: '#81b64c' }} title={`Win: ${evaluation.winChance.w.toFixed(0)}%`}></div>
                                                <div style={{ flex: evaluation.winChance.d, background: '#888' }} title={`Draw: ${evaluation.winChance.d.toFixed(0)}%`}></div>
                                                <div style={{ flex: evaluation.winChance.l, background: '#fa412d' }} title={`Loss: ${evaluation.winChance.l.toFixed(0)}%`}></div>
                                            </div>
                                        )}

                                        <div style={{ fontSize: '12px', marginTop: '4px' }}>Best: <span style={{ color: '#e5e5e5', fontWeight: 'bold' }}>{evaluation.bestMove}</span></div>
                                        <div style={{ fontSize: '10px', color: '#888', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            PV: {evaluation.pv}
                                        </div>
                                    </div>

                                    {/* Explanation Box */}
                                    {evaluation.explanation && (
                                        <div style={{ padding: '8px', background: '#2b2b2b', borderRadius: '4px', borderLeft: `3px solid ${getEvalColorHex(evaluation.explanation.type)}` }}>
                                            <div style={{ fontSize: '11px', fontWeight: 'bold', marginBottom: '2px', color: getEvalColorHex(evaluation.explanation.type) }}>
                                                {evaluation.explanation.type}
                                            </div>
                                            <div style={{ fontSize: '12px', color: '#ccc', lineHeight: '1.4' }}>
                                                {evaluation.explanation.message}
                                            </div>
                                            {evaluation.explanation.themes && (
                                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '6px' }}>
                                                    {evaluation.explanation.themes.map((theme: string, i: number) => (
                                                        <span key={i} style={{ fontSize: '9px', padding: '2px 4px', background: '#444', borderRadius: '3px', color: '#aaa' }}>
                                                            {theme}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )
                        ) : (
                            <div style={{ fontStyle: 'italic', color: '#666' }}>
                                {fen ? 'Analyzing...' : 'Idle'}
                            </div>
                        )}
                    </div>

                    <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <button
                            onClick={handleAnalysisToggle}
                            style={{
                                width: '100%',
                                padding: '8px',
                                backgroundColor: analysisMode ? '#fa412d' : '#444',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontWeight: 'bold'
                            }}>
                            {analysisMode ? 'Exit Analysis' : 'Explore Candidate Moves'}
                        </button>

                        {analysisMode && (
                            <form onSubmit={handleVirtualMove} style={{ display: 'flex', gap: '4px' }}>
                                <input
                                    type="text"
                                    value={virtualMove}
                                    onChange={e => setVirtualMove(e.target.value)}
                                    placeholder="e.g. e4"
                                    style={{ flex: 1, padding: '4px', borderRadius: '4px', border: '1px solid #444', background: '#1e1e1e', color: 'white' }}
                                />
                                <button type="submit" style={{ padding: '4px 8px', background: '#81b64c', border: 'none', borderRadius: '4px', color: 'white', cursor: 'pointer' }}>Try</button>
                            </form>
                        )}

                        <button
                            onClick={handleExportPgn}
                            style={{
                                width: '100%',
                                padding: '6px',
                                backgroundColor: '#2b2b2b',
                                color: '#888',
                                border: '1px solid #444',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '12px'
                            }}>
                            Export PGN
                        </button>

                        <button
                            onClick={() => setIsSummaryOpen(true)}
                            style={{
                                width: '100%',
                                padding: '6px',
                                backgroundColor: '#2b2b2b',
                                color: '#e5e5e5',
                                border: '1px solid #444',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '12px'
                            }}
                        >
                            Game Summary
                        </button>
                    </div>
                </div>
            )}

            {/* Game Summary Modal */}
            {isSummaryOpen && evaluation?.summary && (
                <div style={{
                    position: 'fixed',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: '300px',
                    backgroundColor: '#262421',
                    border: '1px solid #444',
                    borderRadius: '8px',
                    boxShadow: '0 8px 16px rgba(0,0,0,0.5)',
                    padding: '16px',
                    zIndex: 10000,
                    color: '#e5e5e5'
                }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid #444', paddingBottom: '8px' }}>
                        <h3 style={{ margin: 0, fontSize: '16px' }}>Game Summary</h3>
                        <button onClick={() => setIsSummaryOpen(false)} style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: '16px' }}>×</button>
                    </div>

                    <div style={{ display: 'grid', gap: '12px' }}>
                        <div style={{ background: '#1e1e1e', padding: '12px', borderRadius: '6px' }}>
                            <div style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase' }}>Mistake Count</div>
                            <div style={{ fontSize: '24px', fontWeight: 'bold', color: evaluation.summary.mistakeCount > 2 ? '#fa412d' : '#81b64c' }}>
                                {evaluation.summary.mistakeCount}
                            </div>
                            <div style={{ fontSize: '12px', color: '#aaa' }}>Potential blunders/mistakes</div>
                        </div>

                        <div style={{ background: '#1e1e1e', padding: '12px', borderRadius: '6px' }}>
                            <div style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase' }}>Opening</div>
                            <div style={{ fontSize: '14px', fontWeight: '500' }}>{evaluation.summary.opening}</div>
                        </div>

                        <div style={{ background: '#1e1e1e', padding: '12px', borderRadius: '6px' }}>
                            <div style={{ fontSize: '11px', color: '#888', textTransform: 'uppercase' }}>Best Move Found</div>
                            <div style={{ fontSize: '14px', fontWeight: 'bold', color: '#81b64c' }}>
                                {evaluation.summary.bestMove || 'None yet'}
                            </div>
                        </div>
                    </div>

                    <p style={{ fontSize: '11px', color: '#666', marginTop: '16px', textAlign: 'center' }}>
                        Coach v0.2 Beta
                    </p>
                </div>
            )}
        </div>
    );
};
