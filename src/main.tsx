import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { CommunityProvider } from './context/CommunityContext';

createRoot(document.getElementById('root')!).render(
  <CommunityProvider>
    <App />
  </CommunityProvider>
);
