import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { BrowserRouter } from 'react-router-dom';
import { GameProvider } from './contexts/GameContext';
import { PageProvider } from './contexts/PageContext';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <BrowserRouter>
    <PageProvider>
    <GameProvider>
      <App />
    </GameProvider>
    </PageProvider>
    </BrowserRouter>
  </React.StrictMode>
);