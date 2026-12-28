import { useState } from 'react';
import { initializeStarterArticles } from '../services/blog';
import { useI18n } from '../i18n';
export function StarterArticlesImport() {
  const { locale } = useI18n();
  const sv = locale === 'sv';
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  return (
    <section className="experience-card space-y-3">
      <h2 className="text-xl font-bold">
        {sv
          ? 'Startguider till artikelbiblioteket'
          : 'Starter guides for your article library'}
      </h2>
      <p>
        {sv
          ? 'Sex guider på engelska och svenska (12 artiklar): träning, teknik, skadehänsyn, mat, sömn och återhämtning. Import skapar endast saknade startposter som publicerade artiklar. Befintliga poster, inklusive utkast och ändringar, bevaras.'
          : 'Six guides in English and Swedish (12 articles): training, technique, injury awareness, food, sleep and recovery. Import creates only missing starter records as published articles. Existing records, including drafts and edits, are preserved.'}
      </p>
      <p className="text-sm">
        {sv
          ? 'Inbyggda guider visas när inga CMS-artiklar är publicerade. Importera för att redigera dem i Blogg & CMS. De är redaktionella texter, inte medicinsk rådgivning eller professionellt granskade.'
          : 'Built-in guides appear when no CMS articles are published. Import to edit them in Blog & CMS. They are editorial education, not medical advice or professionally reviewed.'}
      </p>
      <button
        type="button"
        className="experience-button secondary"
        disabled={busy}
        onClick={async () => {
          if (
            !window.confirm(
              sv
                ? 'Publicera saknade startartiklar? Befintliga artiklar ändras inte.'
                : 'Publish missing starter articles? Existing articles will not be changed.'
            )
          )
            return;
          setBusy(true);
          setNotice('');
          try {
            const result = await initializeStarterArticles();
            setNotice(
              sv
                ? `${result.created} artiklar skapade, ${result.preserved} befintliga bevarade.`
                : `${result.created} articles created; ${result.preserved} existing records preserved.`
            );
          } catch {
            setNotice(
              sv
                ? 'Importen kunde inte slutföras. Några artiklar kan ha skapats. Kontrollera administratörsinloggning och Firestore-regler. Nytt försök bevarar befintliga poster.'
                : 'Import could not complete. Some articles may have been created. Check verified Google admin access and Firestore rules. Retrying preserves existing records.'
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy
          ? sv
            ? 'Importerar…'
            : 'Importing…'
          : sv
            ? 'Importera saknade startartiklar'
            : 'Import missing starter articles'}
      </button>
      <p role="status" className="text-sm">
        {notice}
      </p>
    </section>
  );
}
