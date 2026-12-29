import { CmsImageUpload } from './CmsImageUpload';
import { useEffect, useState } from 'react';
import { communityAction } from '../services/community';
import { DEFAULT_INVITATION_TEMPLATE } from '../utils/invitationTemplate';
import { InvitationCard } from './FriendInvitations';
const loadDefault = () =>
  communityAction<{ template: typeof DEFAULT_INVITATION_TEMPLATE }>(
    'getInvitationTemplate'
  );
const saveDefault = (template: typeof DEFAULT_INVITATION_TEMPLATE) =>
  communityAction('saveInvitationTemplate', template);
export function AdminInvitationTemplate({
  onDirtyChange,
  loadTemplate = loadDefault,
  saveTemplate = saveDefault,
}: {
  onDirtyChange: (dirty: boolean) => void;
  loadTemplate?: () => Promise<{
    template: typeof DEFAULT_INVITATION_TEMPLATE;
  }>;
  saveTemplate?: (
    template: typeof DEFAULT_INVITATION_TEMPLATE
  ) => Promise<unknown>;
}) {
  const [draft, setDraft] = useState({ ...DEFAULT_INVITATION_TEMPLATE }),
    [notice, setNotice] = useState(''),
    [baseline, setBaseline] = useState(
      JSON.stringify(DEFAULT_INVITATION_TEMPLATE)
    ),
    [busy, setBusy] = useState(false),
    [uploading, setUploading] = useState(false);
  useEffect(() => {
    let active = true;
    loadTemplate()
      .then((r) => {
        if (active) {
          setDraft(r.template);
          setBaseline(JSON.stringify(r.template));
        }
      })
      .catch(() => {
        if (active)
          setNotice('Kunde inte läsa mall. Uppdaterad backend krävs.');
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const dirty = JSON.stringify(draft) !== baseline || busy || uploading;
    onDirtyChange(dirty);
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    if (dirty) window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      onDirtyChange(false);
    };
  }, [draft, baseline, busy, uploading, onDirtyChange]);

  return (
    <section className="experience-card mt-6 space-y-4">
      <h2 className="text-2xl font-bold">
        Väninbjudningar: utseende och text / Invitation design
      </h2>
      <CmsImageUpload
        label="Ladda upp inbjudningsbild / Upload invitation image"
        onBusy={setUploading}
        onUploaded={(url) => setDraft((d) => ({ ...d, imageUrl: url }))}
      />
      <form
        className="space-y-3"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          try {
            await saveTemplate(draft);
            setBaseline(JSON.stringify(draft));
            setNotice(
              'Mall sparad. Nya inbjudningar använder denna version. / Template saved for new invitations.'
            );
          } catch {
            setNotice('Mallen kunde inte sparas. / Template save failed.');
          } finally {
            setBusy(false);
          }
        }}
      >
        {(['title', 'body', 'button', 'footer', 'imageUrl'] as const).map(
          (key) => (
            <label className="block" key={key}>
              {key}
              <textarea
                className="experience-input"
                required={key !== 'imageUrl'}
                value={draft[key]}
                onChange={(e) =>
                  setDraft((d) => ({ ...d, [key]: e.target.value }))
                }
              />
            </label>
          )
        )}
        <label className="block">
          Accentfärg / Accent color
          <input
            type="color"
            value={draft.accent}
            onChange={(e) =>
              setDraft((d) => ({ ...d, accent: e.target.value }))
            }
          />
        </label>
        <label className="flex gap-2">
          <input
            type="checkbox"
            checked={draft.emailEnabled}
            onChange={(e) =>
              setDraft((d) => ({ ...d, emailEnabled: e.target.checked }))
            }
          />
          Aktivera mejlkö ENDAST efter att Firebase Trigger Email med SMTP har
          installerats och testats. / Enable email queue only after mail
          integration setup.
        </label>
        <p className="text-sm">
          E-postutskick kräver Firebase Trigger Email på samlingen mail och en
          mejlleverantör. En bock här installerar inte mejltjänsten. Bilden ska
          vara en offentlig CMS-bild, inte en privat medlemsbild. Inbjudaren kan
          lägga till egen hälsning.
        </p>
        <button className="experience-button" disabled={busy || uploading}>
          Spara inbjudningsmall / Save invitation template
        </button>
      </form>
      <p role="status">{notice}</p>
      <InvitationCard
        template={draft}
        inviter="Inbjudarens namn / Inviter name"
        greeting="Personlig hälsning från inbjudaren / Personal greeting"
      />
    </section>
  );
}
