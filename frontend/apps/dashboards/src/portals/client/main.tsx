// The tokens and the page defaults, before React renders anything (TP-426).
import '@tourpass/ui/base.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app';

// The entry index.html loads for the client build. It only starts React; everything
// the portal shows is in app.tsx and its features.
const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
