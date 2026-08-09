import * as Sentry from '@sentry/react';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const tracePropagationTargets = [
  'localhost',
  '127.0.0.1',
  /^\/api\//,
  /^https?:\/\/[^/]+\/api\//,
];

Sentry.init({
  dsn: 'https://321c50aa43b06c1cd4ba8964e02be916@o4511864882397184.ingest.de.sentry.io/4511864915886160',
  integrations: [
    Sentry.browserTracingIntegration(),
  ],
  tracesSampleRate: 1.0,
  tracePropagationTargets,
  dataCollection: {
    // To disable sending user data and HTTP bodies, uncomment the lines below.
    // userInfo: false,
    // httpBodies: [],
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
