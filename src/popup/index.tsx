import React from 'react';
import ReactDOM from 'react-dom/client';

const Popup = () => {
    return (
        <div style={{ width: '300px', padding: '16px' }}>
            <h1>ChessCoach</h1>
            <p>Learning Mode: ON</p>
            <button>Settings</button>
        </div>
    );
};

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
    <React.StrictMode>
        <Popup />
    </React.StrictMode>
);
