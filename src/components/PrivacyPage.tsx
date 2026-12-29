export function PrivacyPage() {
  return (
    <main className="max-w-3xl mx-auto p-6 space-y-5">
      <h1 className="text-3xl font-bold">
        Integritet och medlemsdata / Privacy & member data
      </h1>
      <p>
        Personuppgiftsansvarig för denna tjänst är webbplatsägaren. Kontakt:
        wigrund81@gmail.com. Denna information beskriver funktionerna;
        webbplatsägaren måste fastställa och dokumentera rättslig grund,
        lagringstid, mottagare och övrig tillämplig integritetsinformation innan
        skarp insamling.
      </p>
      <h2 className="font-bold">Vem får se vad? / Who can access data?</h2>
      <p>
        Medlemmar ser sin egen privata träningshistorik, profil, vikt, mått och
        bilder. Webbplatsens verifierade Google-ägare kan läsa och administrera
        medlemsdata för support, riktade notiser och tjänstens drift.
        Adminåtkomst och ändringar registreras i serverlogg. Google/Firebase
        behandlar uppgifterna för autentisering och lagring.
      </p>
      <h2 className="font-bold">Gamification och notiser</h2>
      <p>
        Servern beräknar XP, streak och milstolpar från sparade
        självrapporterade loggar. Det är inte verifierad fysisk prestation och
        ger inte automatiskt partnerpoäng eller ekonomiska förmåner. Publicerade
        notiskampanjer kan väljas utifrån din sparade aktivitet och riktas till
        ditt UID. Inkorgen uppdateras när appen används; ingen
        e-postmarknadsföring eller bakgrundspush aktiveras automatiskt.
      </p>
      <h2 className="font-bold">Utmaningar och publikt innehåll</h2>
      <p>
        Utmaningar kräver aktivt deltagande och delar resultat med deltagarna,
        inte din vikt, dina mått eller privata bilder. Publicerade produkter,
        artiklar och övningsbilder är offentliga. Ladda aldrig upp privata
        progressbilder som offentliga CMS-bilder.
      </p>
      <h2 className="font-bold">Väninbjudningar / Friend invitations</h2><p>En medlem kan ange en väns e-post och personlig hälsning. Inbjudan sparas med avsändarens namn och gäller i sju dagar; bara rätt verifierade mottagarkonto kan acceptera. Om ägaren aktiverat mejlintegrationen behandlar mejlleverantören adress och meddelande. Inget marknadsföringssamtycke eller köp skapas. Kontakta ägaren för radering eller oönskade inbjudningar.</p>
      <h2 className="font-bold">Vänmeddelanden / Friend messages</h2><p>Privata textmeddelanden kräver en accepterad vänförfrågan. Deltagarna kan läsa historiken, och den verifierade webbplatsägaren kan läsa den genom loggad administration. Ingen totalsträckskryptering, e-post eller push utlovas. Blockering stoppar nya meddelanden men tar inte bort redan skickad historik. Rapportering delar valt meddelande och din orsak med ägaren. Skriv inte känsliga hälsouppgifter; kontakta ägaren om lagringstid och radering.</p>
      <h2 className="font-bold">Kontroll och rättigheter</h2>
      <p>
        Du kan redigera din egen data och ta bort träningsloggar och
        bildreferenser. Kontakta webbplatsägaren för åtkomstbegäran,
        export/radering av all serverdata, lagringstid och frågor. Raderad
        bildreferens tar inte automatiskt bort motsvarande lagringsfil; ägaren
        måste hantera fullständig radering. Ingen automatisk obegränsad lagring
        ska förutsättas. Delade enkätsvar samlas först efter inskickande och
        tillhörande information/samtycke.
      </p>
      <p>
        In English: your private account data is isolated by Firebase UID; the
        verified site owner has audited administrative access. Saved
        self-reported activity drives nonfinancial XP and in-app campaign
        selection. Contact the owner for data access/deletion, retention policy
        and complete privacy terms. No background email/push or verified
        performance is implied.
      </p>
      <a className="underline" href="/">
        Till startsidan / Home
      </a>
    </main>
  );
}
