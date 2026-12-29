# Publicera `community` från GitHub – utan privata nycklar

Efter denna engångskoppling kan du godkänna publicering i webbläsaren. Du behöver inte köra Firebase CLI på din egen dator. **PR:n skapar bara flödet och instruktionerna. Den skapar inte Google-behörigheter, GitHub-miljöskydd eller en Firebase-publicering åt dig.**

## Vad flödet gör

- På relevanta PR:er: Node 22, låsta funktionsberoenden, serverns tester, lokala mål-/CI-kontroller och import av servermodulen. Inga Google-credentials eller OIDC-tokenbehörigheter i testjobbet. Inga Firebase-anrop till produktionsdata.
- På relevanta ändringar till `main`, eller manuell start på `main`: samma tester först. Publiceringsjobbet är **avstängt** tills repository-variabeln `FIREBASE_COMMUNITY_DEPLOY_ENABLED` har värdet `true`.
- Godkänn publiceringsjobbet i den skyddade miljön `firebase-production`. Jobbet kör bara den exakta commit som visas. Om `main` har flyttats när förkontrollen körs nekas den äldre körningen; starta om på senaste main. Pågående deploy avbryts inte automatiskt.
- Nyckelfri Workload Identity Federation (WIF) skapar kortlivad ADC-autentisering via ett dedikerat servicekonto. Inga JSON-privatnycklar och ingen `FIREBASE_TOKEN`/`firebase login:ci`.
- Kör endast `firebase deploy --project calathltx --only functions:community:community --non-interactive`. Första `community` är codebase, andra är funktionsnamnet. Den explicita avgränsningen skyddar mot att framtida funktioner i samma codebase publiceras av misstag. Ingen `--force`, regelpublicering, användarmigrering, dataimport eller kampanjaktivering.
- Action-versioner är låsta till granskade Git-commits, Firebase CLI till `16.0.1`. Dependencies installeras **innan** Google-autentisering. Auth-actionens tillfälliga ADC-fil rensas efter jobbet och ignoreras av Git. Inga artifacts laddas upp. Flödet installerar inte nya API-nycklar i Vercel.

## 0. Lägg till workflow-filen en gång i GitHub

**Mallen i denna PR är ännu inget aktivt workflow.** GitHubs publiceringsbehörighet för Vercel Agent tillåter inte filer under `.github/workflows/`; ändra inte GitHub-appens installation för att försöka lösa det. Själva YAML-innehållet finns i [docs/github-actions/firebase-community.yml](github-actions/firebase-community.yml). Ingen Google-koppling behövs för att lägga in filen; publiceringen förblir avstängd.

Efter att denna PR är sammanslagen:
1. Öppna mallfilen och kopiera hela dess innehåll.
2. I GitHub-repots rot: **Add file → Create new file**.
3. Filnamn exakt **`.github/workflows/firebase-community.yml`**. Klistra in YAML-innehållet, välj **Commit changes…** och skapa helst en separat branch/PR för granskning. Slå ihop den när testerna är godkända.
4. Följ steg 1–3 nedan. Ännu sker ingen Firebase-publicering.

Mallen och guard-testerna ligger på en vanlig dokumentationssökväg så att även PR:n med själva workflow-filen kan testas utan Google-åtkomst. Behåll mallen i repot. När du senare uppdaterar mallen behöver samma ändring också granskas i den installerade workflow-filen; en malländring uppdaterar inte den aktiva filen automatiskt. [GitHubs guide för nya filer](https://docs.github.com/en/repositories/working-with-files/managing-files/creating-new-files).

## 1. Skapa GitHub-miljön FÖRST

I GitHub-repot **Performile1/Calathltx**:

1. **Settings → Environments → New environment**, namn exakt **`firebase-production`**, sedan **Configure environment**.
2. Aktivera **Required reviewers**, välj ditt GitHub-konto och **Save protection rules**. Om du är ensam behöver **Prevent self-review** vara av så du kan godkänna din egen start; med flera ansvariga rekommenderas separat granskare.
3. Avmarkera **Allow administrators to bypass configured protection rules** om kontrollen är tillgänglig.
4. Under **Deployment branches and tags**, välj **Selected branches and tags** och tillåt enbart **Branch: `main`**, inga taggar.
5. Kontrollera att miljön verkligen har reviewer-skydd. Bara `environment:` i YAML skapar **inte** ett godkännandekrav. **Aktivera inte deploy-variabeln om skyddet saknas.** Om repot senare blir privat kan GitHub-planens skyddsstöd ändras; stäng av publicering tills det är kontrollerat.

[GitHubs miljöguide](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments).

## 2. Engångskoppling i Google Cloud Shell

Öppna Google Cloud-projektet **calathltx** och aktivera **Cloud Shell** i webbläsaren. Använd ditt befintliga Google-projektägarkonto. Det måste få skapa WIF-resurser/servicekonto, aktivera API:er och ändra IAM. Du ska inte skicka nycklar eller lösenord till någon, inte heller hit. Blaze/fakturering krävs för Cloud Functions; sätt en lämplig budgetvarning. **Stegen nedan ändrar IAM och aktiverar tjänster – läs igenom dem först. Kör dem själv först när GitHub-skyddet i steg 1 är färdigt.**

Kör blocken i samma Cloud Shell-session. ID:n avser just detta repo/projekt, inte ett generiskt upplägg.

### Kontrollera projektet och aktivera API:er

```sh
set -euo pipefail
PROJECT=calathltx
NUMBER=192910872393
POOL=github-community
PROVIDER=github
DEPLOY_SA=github-community-deploy@calathltx.iam.gserviceaccount.com

test "$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')" = "$NUMBER"
gcloud services enable \
  iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  cloudresourcemanager.googleapis.com firebase.googleapis.com \
  cloudfunctions.googleapis.com cloudbuild.googleapis.com \
  artifactregistry.googleapis.com run.googleapis.com \
  --project="$PROJECT"
```

### Skapa WIF och dedikerat deploy-konto

```sh
gcloud iam service-accounts create github-community-deploy \
  --display-name='GitHub community deploy' --project="$PROJECT"

gcloud iam workload-identity-pools create "$POOL" \
  --location=global --display-name='Calathltx community GitHub' --project="$PROJECT"

gcloud iam workload-identity-pools providers create-oidc "$PROVIDER" \
  --project="$PROJECT" --location=global --workload-identity-pool="$POOL" \
  --issuer-uri='https://token.actions.githubusercontent.com' \
  --attribute-mapping='google.subject=assertion.sub,attribute.repository_id=assertion.repository_id,attribute.repository_owner_id=assertion.repository_owner_id,attribute.ref=assertion.ref,attribute.workflow_ref=assertion.workflow_ref,attribute.event_name=assertion.event_name' \
  --attribute-condition="assertion.repository_id == '1514077227' && assertion.repository_owner_id == '229891863' && assertion.ref == 'refs/heads/main' && assertion.workflow_ref == 'Performile1/Calathltx/.github/workflows/firebase-community.yml@refs/heads/main' && assertion.sub == 'repo:Performile1/Calathltx:environment:firebase-production' && (assertion.event_name == 'push' || assertion.event_name == 'workflow_dispatch')"

gcloud iam service-accounts add-iam-policy-binding "$DEPLOY_SA" \
  --project="$PROJECT" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$NUMBER/locations/global/workloadIdentityPools/$POOL/attribute.repository_id/1514077227"
```

Restriktionen använder numeriska repo-/ägar-ID:n, exakt `main`, exakt workflow och miljösubject. Forkar, PR:er, taggar och andra workflows ska inte kunna få Google-åtkomst. Namnbyten/överföring av repo kräver ny granskning; lossa inte villkoret till wildcard. Inga Token Creator- eller Owner-roller till GitHub. Om en resurs redan finns: **stanna och granska befintlig provider/bindning**, inte radera/återskapa eller ignorera fel. Kommandona är avsiktligt inte en blind, självreparerande IAM-installation.

### Ge deploy-kontot standardroller för funktionspublicering

```sh
for ROLE in roles/cloudfunctions.admin roles/firebase.viewer roles/serviceusage.serviceUsageConsumer; do
  gcloud projects add-iam-policy-binding "$PROJECT" \
    --member="serviceAccount:$DEPLOY_SA" --role="$ROLE" --condition=None
done
```

`cloudfunctions.admin` är en kraftfull **projektomfattande funktionsroll**, inte en IAM-begränsning till bara `community`. Det är workflow-kommandot som avgränsar vilken funktion som publiceras. Den som godkänner ny kod kan indirekt ge den runtime-kontots rättigheter: granska funktionskod och dependencies, inte bara YAML. Kontot får inte Project Owner/Editor, Firestore Admin eller rätt att publicera regler av dessa kommandon. Cloud Functions Admin har bland annat rättigheter för funktioner och deras invoker-policy; utöka inte till Owner vid ett fel.

### Bekräfta runtime-/build-konton innan `actAs`

För andra generationens funktioner är standard-runtime normalt `192910872393-compute@developer.gserviceaccount.com`. Men ett befintligt anpassat konto ska **inte** bytas ut. Läs befintlig funktion om den redan publicerats:

```sh
gcloud functions describe community --gen2 --region=us-central1 \
  --project="$PROJECT" \
  --format='yaml(serviceConfig.serviceAccountEmail,buildConfig.serviceAccount)' \
  || { echo 'STOPP: läs felet. Fortsätt bara efter att NOT_FOUND bekräftats för en ännu opublicerad funktion, eller kontobehörigheterna rättats.'; }

gcloud builds get-default-service-account --region=us-central1 --project="$PROJECT"
```

`NOT_FOUND` är väntat om funktionen aldrig skapats; kontrollera att det inte är ett permission-/API-fel. Vid första publicering kontrollera att det vanliga runtime-kontot finns med `gcloud iam service-accounts describe 192910872393-compute@developer.gserviceaccount.com --project=calathltx`. Om det saknas, eller org-policy kräver anpassat runtime/build-konto: låt projektadministratören konfigurera det först. Denna PR byter inga runtime-konton.

Ge **Service Account User på exakt de runtime- och build-konton som gäller**, inte på hela projektet. Ersätt exemplen nedan om beskrivningen visar anpassade konton:

```sh
RUNTIME_SA=192910872393-compute@developer.gserviceaccount.com
# Vanligt för nya projekt; kontrollera get-default-service-account ovan.
# Om buildConfig.serviceAccount är satt, använd det i stället för standardkontot.
BUILD_SA=192910872393-compute@developer.gserviceaccount.com

for SA in "$RUNTIME_SA" "$BUILD_SA"; do
  gcloud iam service-accounts add-iam-policy-binding "$SA" \
    --project="$PROJECT" --member="serviceAccount:$DEPLOY_SA" \
    --role=roles/iam.serviceAccountUser
done
```

Cloud Build-kontot behöver egna byggbehörigheter. Om det saknar dem får ägaren efter granskning ge standardrollen enligt Googles funktionsguide:

```sh
gcloud projects add-iam-policy-binding "$PROJECT" \
  --member="serviceAccount:$BUILD_SA" \
  --role=roles/cloudbuild.builds.builder --condition=None
```

Detta ger byggkontot (inte GitHub-kontot) rättigheter att bland annat bygga och lagra artifacts. Granska om mer begränsade egna build-roller behövs. Bygg-/runtime-kontot ska inte ha onödiga Editor-rättigheter. Vi ändrar inga befintliga roller automatiskt. Service agents/API-provisionering kan ta några minuter; organisationspolicy kan kräva ytterligare ägarhänder. Se [Firebase IAM](https://firebase.google.com/docs/projects/iam/permissions), [funktionsroller och actAs](https://docs.cloud.google.com/functions/docs/reference/iam/roles) och [Cloud Build-kontona](https://docs.cloud.google.com/functions/docs/building).

### Artifact-lagring vid första publicering

Firebase kan kräva att en cleanup-policy beslutas för `gcf-artifacts`. Om workflow misslyckas därför: ägaren ska först granska önskad lagringstid och konfigurera policyn, sedan starta om publiceringen. Ge inte automatiskt deploy-kontot Artifact Registry Admin för att tysta felet. Ett exempel efter granskning, när repositoryt finns, i Cloud Shell:

```sh
npx --yes --package firebase-tools@16.0.1 firebase functions:artifacts:setpolicy \
  --project calathltx --location us-central1 --days 7
```

Autentisera som ägaren i Cloud Shell om Firebase CLI ber om det; inget `login:ci`-token behövs. Policyn tar bort gamla byggbilder enligt tiden, inte dina CMS-bilder. Läs [Firebase artifact-guide](https://firebase.google.com/docs/functions/manage-functions#clean_up_deployment_artifacts). Flödet använder inte `--force` för att gå runt ett sådant beslut.

## 3. Aktivera och publicera i GitHub

När PR:n är sammanslagen, workflow-filen installerad enligt steg 0, GitHub-skyddet kontrollerat och Google-kopplingen klar:

1. I repo **Settings → Secrets and variables → Actions → Variables**, skapa **repository variable** `FIREBASE_COMMUNITY_DEPLOY_ENABLED` med värde `true`. Inte en environment-variabel: jobbets `if` läses innan environment-variabler laddas. Värdet är inte hemligt; inga Google-nycklar ska läggas här eller i Vercel.
2. Öppna repo **Actions**, välj **Firebase community**, **Run workflow**, välj **main** och starta. Relevanta framtida pushar till main startar också tester och väntar på miljögodkännande.
3. Kontrollera commit-SHA och ändringarna, välj **Review deployments**, välj `firebase-production`, sedan **Approve and deploy**. **Enbart PR-sammanslagning är inte en lyckad Firebase-publicering.** Godkänn inte okänd kod.
4. Kontrollera att `deploy` är grön och att Firebase/Google Cloud visar funktionen `community` i `us-central1`. Ett lyckat import-/testjobb är inte en publicering. `skipped` betyder ofta att flaggan inte aktiverats eller att körningen är en PR.
5. Testa Google-inloggning som ägare, kontostart, ett CMS-sparande, enkätsparande och svarsläsning. Testa en vanlig medlem separat. Belöningar/betalningar testas inte automatiskt i produktion; publiceringsresultatet bevisar inte att alla formulär fungerar.

[GitHub variables](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables) · [manuell start](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow) · [granska deployments](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/review-deployments).

## Vad du fortfarande gör separat

- **Firestore- och Storage-regler publiceras inte av detta flöde.** Publicera den senaste granskade regelfilen separat om nya funktioner kräver den. Ingen databas eller bildbucket skapas av workflow.
- Behåll `VITE_FIREBASE_API_KEY` i Vercel för frontend. Den variabeln ger inte GitHub serverbehörighet och ska inte kopieras in i detta flöde.
- Detta tilldelar inga enkätrewards, publicerar inga utkast, initierar inga CMS-poster och ändrar ingen leverantörsdebitering vid själva CI-körningen.

## Felsökning och avstängning

- **Ingen deploy:** kontrollera repository-variabeln, main-ref, godkännandet och att rätt workflow har sammanfogats. Lägg inte OIDC-behörigheter på testjobbet.
- **OIDC denied:** jämför provider-ID, projektNUMMER, numeriska repo/owner-ID, workflow/ref och environment-subject. Vänta på IAM-propagation och försök igen; lossa inte villkor till alla repos eller PR:er.
- **Authentication failed:** ADC är rekommenderat för CI. CLI-versionen är låst, Node är 22; kontrollera auth-steget och WIF-bindningen. Skriv inte ut credentials-filen/token och byt inte till långlivad privatnyckel.
- **Permission denied:** läs vilket servicekonto och vilken permission som saknas. Deployer, build-servicekonto och runtime-servicekonto är olika roller. Lägg inte till Owner/Editor som generell lösning.
- **Non-interactive/cleanup-policy:** se artifact-avsnittet ovan. **Main changed:** ny manuell körning på senaste main, inte återpublicering av ett gammalt godkänt SHA.
- **Akut stopp:** ändra repository-variabeln till `false` och avbryt väntande/pågående GitHub-körningar. Flaggan återkallar inte en redan utfärdad token. För hård avstängning, inaktivera providern som Google-ägare:

```sh
gcloud iam workload-identity-pools providers update-oidc github \
  --project=calathltx --location=global --workload-identity-pool=github-community \
  --disabled
```

Redan utfärdade kortlivade credentials kan gälla tills de löper ut. För en dålig funktionsrelease: granska en revert-PR, slå ihop och godkänn en ny körning på main. Låt inte workflow ta en valfri gammal ref utan granskning.

## Verifieringsgränser

CI-guards och YAML kan testas lokalt utan Google. En verklig OIDC-växling, IAM-funktionalitet, miljögodkännande, Cloud Build och live-deploy kan inte verifieras innan ägaren gjort engångskopplingen. Därför rapporterar PR:n dessa steg som **inte verifierade**. Ingen faktisk IAM-ändring eller Firebase-deploy gjordes när koden förbereddes.

Källor: [Google WIF](https://docs.cloud.google.com/iam/docs/workload-identity-federation-with-deployment-pipelines) · [Google auth action](https://github.com/google-github-actions/auth) · [Firebase ADC i CI](https://firebase.google.com/docs/cli#cli-ci-systems).
