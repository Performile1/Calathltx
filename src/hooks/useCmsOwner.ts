import { useEffect, useState } from 'react';
import { onIdTokenChanged } from 'firebase/auth';
import { auth, hasVerifiedAdminAccess } from '../firebase';
/** Fail closed on boot/account/token changes. Never trust persisted UI roles. */
export function useCmsOwner() {
  const [ownerUid, setOwnerUid] = useState<string | null>(null);
  useEffect(() => {
    let generation = 0;
    const stop = onIdTokenChanged(auth, async (user) => {
      const attempt = ++generation;
      setOwnerUid(null);
      if (!user) return;
      try {
        const allowed = await hasVerifiedAdminAccess(user);
        if (
          attempt === generation &&
          auth.currentUser?.uid === user.uid &&
          allowed
        )
          setOwnerUid(user.uid);
      } catch {
        /* Remain denied; ordinary member auth still works. */
      }
    });
    return () => {
      generation++;
      stop();
    };
  }, []);
  return ownerUid;
}
