import { DemoExperience, parseDemoMode } from './components/DemoExperience';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ExerciseMediaProvider } from './context/ExerciseMediaContext';
import { CommunityProvider } from './context/CommunityContext';

const demoMode = parseDemoMode(window.location.search);

createRoot(document.getElementById('root')!).render(
  <CommunityProvider readOnly={Boolean(demoMode)}>
    <ExerciseMediaProvider>
      {demoMode ? <DemoExperience mode={demoMode} /> : <App />}
    </ExerciseMediaProvider>
  </CommunityProvider>
);
