import { lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { firebaseConnection } from './config/firebaseConnection';
import { FirebaseSetupRequired } from './components/FirebaseSetupRequired';

const ApplicationRoot = lazy(() => import('./ApplicationRoot'));

createRoot(document.getElementById('root')!).render(
  firebaseConnection.ready ? (
    <Suspense fallback={<p className="p-8">Loading calathltx…</p>}>
      <ApplicationRoot />
    </Suspense>
  ) : (
    <FirebaseSetupRequired issues={firebaseConnection.issues} />
  )
);
