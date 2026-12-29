import {PrivateMemberSession} from './components/PrivateMemberSession';
import { DemoExperience, parseDemoMode } from './components/DemoExperience';
import App from './App';
import { ExerciseMediaProvider } from './context/ExerciseMediaContext';
import { CommunityProvider } from './context/CommunityContext';

export default function ApplicationRoot() {
  const demoMode = parseDemoMode(window.location.search);
  return (
    <CommunityProvider readOnly={Boolean(demoMode)}>
      <ExerciseMediaProvider>
        {demoMode ? <DemoExperience mode={demoMode} /> : <PrivateMemberSession><App /></PrivateMemberSession>}
      </ExerciseMediaProvider>
    </CommunityProvider>
  );
}
