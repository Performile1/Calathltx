import ShopPage from './components/ShopPage';
import { DemoExperience, parseDemoMode } from './components/DemoExperience';
import App from './App';
import { ExerciseMediaProvider } from './context/ExerciseMediaContext';
import { CommunityProvider } from './context/CommunityContext';

export default function ApplicationRoot() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('page') === 'shop') return <ShopPage />;
  const demoMode = parseDemoMode(window.location.search);
  return (
    <CommunityProvider readOnly={Boolean(demoMode)}>
      <ExerciseMediaProvider>
        {demoMode ? <DemoExperience mode={demoMode} /> : <App />}
      </ExerciseMediaProvider>
    </CommunityProvider>
  );
}
