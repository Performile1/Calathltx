import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ExerciseMediaProvider } from './context/ExerciseMediaContext';
import { CommunityProvider } from './context/CommunityContext';

createRoot(document.getElementById('root')!).render(
  <CommunityProvider>
    <ExerciseMediaProvider>
      <App />
    </ExerciseMediaProvider>
  </CommunityProvider>
);
