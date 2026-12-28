import type { BlogPost } from '../types/calcomp';
import { LIFESTYLE_POSTS } from './lifestylePosts';
const activitySource =
  'https://www.cdc.gov/physical-activity-basics/adding-adults/index.html';
const entries: Array<{
  id: string;
  category: BlogPost['category'];
  image: string;
  source: string;
  related: string[];
  en: [string, string, string];
  sv: [string, string, string];
}> = [
  {
    id: 'first-fifteen-minutes',
    category: 'training',
    image: 'home-training',
    source: activitySource,
    related: ['pushup_incline', 'squat_bodyweight', 'step_jacks'],
    en: [
      'Your first 15-minute home workout',
      'Build a manageable routine without turning every session into a test.',
      'Start with a clear floor space and a level of effort you can control. For the first session, choose easier variations and pause whenever you need to. A timer is a guide, not an instruction to ignore discomfort.\n\nUse the app’s 1:30 warm-up, 12-minute main block and 1:30 finish as a structure, not a requirement to work hard throughout. Try incline push-ups on a stable surface, a comfortable bodyweight squat and low-impact step jacks only if they suit you. Read the setup and alternatives before starting.\n\nLog what you actually completed, including a shorter or easier session. Increase one thing at a time only when the current routine feels manageable. There is no need to chase exhaustion or make up missed sessions.\n\nCDC guidance recommends 150 minutes of moderate-intensity aerobic activity and two days of muscle-strengthening activity each week for adults. A 15-minute routine can be a starting point; it does not automatically meet the whole recommendation. If you have a chronic condition or symptoms, ask a healthcare professional what activity is appropriate.',
    ],
    sv: [
      'Ditt första 15-minuterspass hemma',
      'Bygg en hanterbar rutin utan att göra varje pass till ett test.',
      'Börja med fri golvyta och en ansträngning du kan kontrollera. Välj enklare varianter första gången och pausa när du behöver. Timern är ett stöd, inte en uppmaning att ignorera obehag.\n\nAnvänd appens 1:30 uppvärmning, 12 minuter huvuddel och 1:30 avslut som struktur, inte som krav på hårt arbete hela tiden. Prova upphöjda armhävningar mot ett stabilt stöd, bekväma knäböj och step jacks utan hopp bara om de passar dig. Läs instruktioner och alternativ först.\n\nLogga det du faktiskt gjorde, även ett kortare eller lättare pass. Öka en sak i taget först när rutinen känns hanterbar. Du behöver varken bli helt utmattad eller ta igen missade pass.\n\nCDC rekommenderar vuxna 150 minuter pulshöjande aktivitet på måttlig intensitet och muskelstärkande aktivitet två dagar i veckan. Ett 15-minuterspass kan vara en start, men uppfyller inte automatiskt hela rekommendationen. Vid kronisk sjukdom eller symtom: fråga vårdpersonal vilken aktivitet som passar.',
    ],
  },
  {
    id: 'read-exercise-positions',
    category: 'technique',
    image: 'home-training',
    source: activitySource,
    related: ['burpees_controlled', 'pushup_incline'],
    en: [
      'How to follow start, middle and end positions',
      'Use the exercise images as a sequence—not a race between poses.',
      'Before starting the timer, open the exercise’s Form view and read the written setup. Check that you have enough room and that any support is stable. Review the easier alternative before deciding which version to try.\n\nFollow the numbered panels from Start through any intermediate positions to End. For a burpee variation, those panels might show standing, lowering, a plank, bringing the feet back in and returning upright. The exact steps depend on the variation; a push-up or jump is not compulsory in every burpee.\n\nImages describe selected moments, not every detail of a movement. Move at a pace that lets you stay in control and breathe comfortably. Pause the timer if you need to check a step. A caption, image or saved video link does not by itself mean a qualified coach reviewed it.\n\nIf the pictures disagree with the written variation, a body part is cropped out or a step is unclear, do not guess. Choose a familiar alternative or ask a qualified coach. Stop if there is pain.',
    ],
    sv: [
      'Så följer du start-, mellan- och slutpositioner',
      'Använd bilderna som en följd, inte som en tävling mellan poser.',
      'Öppna övningens teknikvy och läs instruktionerna innan du startar timern. Kontrollera utrymmet och att eventuella stöd står stadigt. Läs det enklare alternativet innan du väljer variant.\n\nFölj rutorna från Start via mellanpositionerna till Slut. En burpeevariant kan till exempel visa stående, nedsänkning, planka, fötterna tillbaka in och återgång till stående. Stegen beror på varianten; armhävning och hopp ingår inte i alla burpees.\n\nBilder visar utvalda ögonblick, inte rörelsens alla detaljer. Rör dig i ett tempo där du har kontroll och kan andas bekvämt. Pausa timern för att kontrollera ett steg. En bildtext, bild eller sparad videolänk betyder inte i sig att en kvalificerad tränare har granskat tekniken.\n\nOm bilderna inte stämmer med texten, en kroppsdel är bortbeskuren eller ett steg är otydligt: gissa inte. Välj ett bekant alternativ eller fråga en kvalificerad tränare. Avbryt vid smärta.',
    ],
  },
  {
    id: 'adapt-without-pushing-through-pain',
    category: 'injury',
    image: 'mobility',
    source: activitySource,
    related: ['step_jacks', 'pushup_incline', 'cat_cow'],
    en: [
      'Adapt a session without pushing through pain',
      'Exercise swaps are options to discuss—not a diagnosis or medical clearance.',
      'Tell the plan builder about your limitations, then check the proposed exercises yourself. An app cannot assess an injury, diagnose the cause of pain or decide that a movement is safe for your individual condition.\n\nAn easier option may mean a smaller comfortable range, a slower pace, a stable elevated support or a non-jumping movement. For example, step jacks remove the jump from jumping jacks. That does not make them suitable for every injury.\n\nIf an exercise causes pain, stop rather than finishing the interval for points. Rest is an available choice. For persistent symptoms, a recent injury or uncertainty about exercise restrictions, speak with a physiotherapist or other qualified healthcare professional before continuing.\n\nCDC advises people with chronic health conditions to discuss suitable types and amounts of activity with a doctor. Do not use an editorial OK tag, a streak or a friend challenge as medical clearance.',
    ],
    sv: [
      'Anpassa passet utan att träna igenom smärta',
      'Övningsbyten är alternativ att diskutera, inte diagnoser eller medicinska klartecken.',
      'Ange dina begränsningar i planbyggaren och kontrollera sedan förslagen själv. En app kan inte bedöma en skada, diagnostisera smärta eller avgöra om en rörelse passar just ditt tillstånd.\n\nEn lättare variant kan innebära mindre bekvämt rörelseutslag, lugnare tempo, stabilt upphöjt stöd eller rörelser utan hopp. Step jacks tar till exempel bort hoppet från jumping jacks. Det gör dem inte lämpliga för varje skada.\n\nAvbryt om övningen gör ont i stället för att slutföra intervallet för poäng. Vila är ett alternativ. Vid ihållande besvär, nylig skada eller osäkerhet om begränsningar: prata med fysioterapeut eller annan kvalificerad vårdpersonal innan du fortsätter.\n\nCDC rekommenderar personer med kroniska tillstånd att diskutera lämplig aktivitet och omfattning med läkare. Använd inte en redaktionell OK-markering, en träningssvit eller en vänutmaning som medicinskt klartecken.',
    ],
  },
];
const newGuides: BlogPost[] = entries.flatMap((entry) =>
  (['en', 'sv'] as const).map((locale) => ({
    id: `guide-${entry.id}${locale === 'sv' ? '-sv' : ''}`,
    slug: `${entry.id}${locale === 'sv' ? '-sv' : ''}`,
    category: entry.category,
    status: 'published',
    locale,
    title: entry[locale][0],
    excerpt: entry[locale][1],
    body: entry[locale][2],
    author: 'calathltx editorial',
    authorCredentials:
      locale === 'sv'
        ? 'Allmän information; inte medicinsk rådgivning'
        : 'General education; not medical advice',
    date: '2026-12-28',
    readMinutes: 3,
    imageUrl: `/article-images/${entry.image}.jpg`,
    imageAlt:
      locale === 'sv'
        ? 'Illustrationsbild av hemmaträning'
        : 'Illustrative home-training photograph',
    imageCaption:
      locale === 'sv'
        ? 'Illustrationsbild – inte en granskning av övningsteknik.'
        : 'Illustrative image—not a technique assessment.',
    sourceUrl: entry.source,
    relatedExerciseIds: entry.related,
    seoTitle: `${entry[locale][0]} | calathltx`,
    seoDescription: entry[locale][1],
    tags:
      locale === 'sv'
        ? 'hemmaträning, rutin, kroppsvikt'
        : 'home training, routine, bodyweight',
  }))
);
const lifestyleSwedish: BlogPost[] = [
  {
    ...LIFESTYLE_POSTS[0],
    id: 'lifestyle-food-sv',
    slug: 'mat-och-traningsrutin',
    locale: 'sv',
    title: 'Vardagsmat för en hållbar träningsrutin',
    excerpt:
      'Sikta på variation över dagen och veckan, inte en perfekt träningsmåltid.',
    body: 'NHS Eatwell Guide beskriver en varierad och balanserad kost med frukt och grönsaker, stärkelserika livsmedel, proteinkällor, mejeriprodukter eller alternativ samt oljor och matfetter. Balansen behöver inte uppnås i varje måltid; se till dagen eller veckan som helhet.\n\nVälj gärna fiberrika eller fullkornsbaserade alternativ när det fungerar för dig. Variera frukt och grönsaker och inkludera proteinkällor som bönor, linser, ägg eller fisk utifrån dina behov och preferenser.\n\nGör rutinen enkel: planera en måltid du redan tycker om och ha några lättlagade ingredienser hemma. Mat är inte en belöning du behöver förtjäna genom träning.\n\nTexten är allmän information, inte en kostordination. Allergier, graviditet, sjukdom eller problem kring ätande kan kräva individuella råd från vårdpersonal eller dietist.',
  },
  {
    ...LIFESTYLE_POSTS[1],
    id: 'lifestyle-sleep-sv',
    slug: 'somn-och-traning',
    locale: 'sv',
    title: 'Låt sömnen ingå i träningsplanen',
    excerpt:
      'En regelbunden kvällsrutin är viktig vid sidan av träningsrutinen.',
    body: 'Sömn är en del av hälsan, inte förlorad träningstid. CDC rekommenderar minst sju timmars sömn för vuxna 18–60 år; behovet varierar med ålder. Både längd och kvalitet spelar roll.\n\nFörsök lägga dig och gå upp vid liknande tider. Håll sovrummet lugnt och svalt. CDC föreslår också att stänga av skärmar minst 30 minuter före läggdags och undvika koffein på eftermiddagen och kvällen.\n\nKänner du dig ovanligt trött? Välj ett lugnare pass eller vila i stället för att se träningssviten som ett krav.\n\nÅterkommande sömnproblem, upprepade uppvaknanden eller ihållande sömnighet på dagen bör diskuteras med vårdpersonal. Appens dagliga check-in kan inte diagnostisera en sömnstörning.',
  },
  {
    ...LIFESTYLE_POSTS[2],
    id: 'lifestyle-recovery-sv',
    slug: 'kontinuitet-och-aterhamtning',
    locale: 'sv',
    title: 'Kontinuitet inkluderar återhämtningsdagar',
    excerpt:
      'Låt dagsformen avgöra om du väljer träning, lugn rörelse eller vila.',
    body: 'En träningsplan behöver kunna anpassas. Kontrollera dagsformen innan du börjar. På en planerad vilodag innebär det att följa planen att vila, inte att lägga in ett pass för att skydda en placering.\n\nOm du vill röra dig: välj bekvämt rörelseutslag och en lättare variant. Avbryt om en övning gör ont. Ihållande, kraftiga eller oroande symtom behöver bedömas av vårdpersonal.\n\nPoäng belönar deltagande, inte smärttålighet, kroppsvikt eller extrem ansträngning. Utmaningar är frivilliga och välmåendet viktigare än resultatlistan.\n\nÖvningsbilder är stöd, inte en individuell medicinsk bedömning. Läs instruktioner och alternativ och fråga en kvalificerad person om du är osäker.',
  },
];
export const STARTER_ARTICLES: BlogPost[] = [
  ...newGuides,
  ...LIFESTYLE_POSTS,
  ...lifestyleSwedish,
].map((post) => ({
  ...post,
  authorCredentials:
    post.locale === 'sv'
      ? 'Redaktionell information; inte medicinsk rådgivning'
      : post.authorCredentials,
  imageAlt:
    post.imageAlt ||
    (post.locale === 'sv'
      ? 'Illustrationsbild av en lugn hemmarutin'
      : 'Illustrative photograph of a home routine'),
  seoTitle: post.seoTitle || `${post.title} | calathltx`,
  seoDescription: post.seoDescription || post.excerpt,
  tags:
    post.tags ||
    (post.locale === 'sv'
      ? `${post.category}, vardagsrutiner`
      : `${post.category}, everyday routines`),
}));
