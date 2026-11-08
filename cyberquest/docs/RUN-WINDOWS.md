# CyberQuest pe Windows

Comenzile de mai jos se rulează în PowerShell, din directorul `cyberquest/`.
Scripturile Windows folosesc CRLF, conform `.gitattributes`; documentația și
scripturile `.sh` folosesc LF. Nu este necesar Maven instalat global.

## Pregătirea laptopului

Rulează diagnosticul înainte de build sau demo:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\windows\check-env.ps1
```

Diagnosticul este doar citire: nu instalează programe, nu schimbă rețeaua sau ACL-urile
și nu pornește scanări. `LIPSA` produce exit 1; `ATENTIE` singur nu produce eșec.
Raportează Java/JAVA_HOME, Node, Git/Git Bash, Python, Nmap/Npcap, administrator,
Docker, Gitleaks, rețeaua, VPN, porturile 8080/8765/5174 și proprietarul `pairing.key`.
Comenzile `winget` afișate sunt recomandări pe care le execuți separat.

| Unealtă | Necesitate |
|---|---|
| JDK 21, `JAVA_HOME` spre JDK | Maven, aplicație și agent |
| Node.js 22 și npm | Build și teste frontend; evită Node 25+ pentru testele care folosesc `localStorage` |
| Git for Windows, inclusiv Git Bash | Scripturile `.sh` și verificările complete |
| Python 3 real, `python.exe` | Validatoare, comparații CSV și verificări |
| Gitleaks 8.x | Gate-ul de securitate din `check.sh` |
| Nmap și driverul Npcap | Scanare live; importul XML funcționează și fără ele |
| Terminal de administrator | Scanare live Windows cu `-sS`/`-sU` |
| Docker Desktop cu Compose | Numai laboratorul Docker; opțional pentru importurile salvate |

Exemple de instalare manuală: `winget install EclipseAdoptium.Temurin.21.JDK`,
`winget install Git.Git`, `winget install Python.Python.3.12`,
`winget install Gitleaks.Gitleaks`, `winget install Insecure.Nmap`.
Instalează Npcap separat cu installer-ul de pe <https://npcap.com>, dacă lipsește.
Pentru Node 22 poți folosi nvm-windows (`nvm install 22`, apoi `nvm use 22`) sau fnm
(`winget install Schniz.fnm`, `fnm install 22`, `fnm default 22` și linia
`fnm env --use-on-cd --shell powershell | Out-String | Invoke-Expression` în `$PROFILE`).
Scripturile Windows aleg întâi `node` din PATH, deci versiunea activată de fnm/nvm,
și abia apoi `C:\Program Files\nodejs`.
După modificarea `PATH` sau `JAVA_HOME`, redeschide terminalul și editorul.

### Git Bash și Python explicit

Folosește **Git Bash și Python explicit**, nu `bash`/`python3` din PATH:
`bash.exe` din `WindowsApps` poate porni WSL, iar `python3.exe` poate fi aliasul
Microsoft Store. De exemplu, verifică Git Bash instalat de Git for Windows și
selectează executabilul Python real:

```powershell
& 'C:\Program Files\Git\bin\bash.exe' --version
$pythonExe = (Get-Command python.exe -CommandType Application |
    Where-Object { $_.Source -notlike '*\WindowsApps\*' } |
    Select-Object -First 1).Source
if (-not $pythonExe) { throw 'Instaleaza Python real, apoi redeschide terminalul.' }
& $pythonExe --version
```

`check.cmd` selectează Git Bash și un Python real, apoi creează un adaptor temporar
numit `python3` numai pentru subproces. Nu schimbă PATH-ul persistent sau aliasurile
Windows. Pentru scripturile de verificare folosește wrapper-ul, nu o invocare
`bash scripts/check.sh` dintr-un PowerShell cu un PATH neverificat.
Pentru instalări în alte directoare, poți seta numai pentru terminalul curent
`CYBERQUEST_GIT_BASH` la calea completă `bash.exe` a Git for Windows și
`CYBERQUEST_PYTHON` la calea completă a unui `python.exe` real.

## Pornire și build

```powershell
.\scripts\windows\run.cmd
# Deschide http://127.0.0.1:8080
```

Implicit: rulează `npm ci` doar dacă `frontend/node_modules` lipsește sau e mai vechi
decât `package-lock.json` (`npm ci` șterge `node_modules` și cere internet, deci
un al doilea build merge și offline), rulează `npm run build`, copiază
`frontend/dist/` în `app/src/main/resources/static/`, construiește reactorul Maven
și pornește `app/target/cyberquest.jar` cu UTF-8, pe `127.0.0.1:8080`.
Directorul de lucru rămâne `cyberquest/`, deci istoricul normal este
`data/cyberquest.db`. Copia `static/` și artefactele de build sunt ignorate de Git.
Prima instalare npm/Maven necesită internet; un JAR complet construit poate servi
interfața și importa XML offline.

| Opțiune | Comportament |
|---|---|
| `-BuildOnly` | Pregătește frontend-ul și JAR-urile, apoi se oprește |
| `-SkipFrontend` | Omite instalarea, build-ul și copierea frontend-ului; construiește Maven |
| `-SkipBuild` | Folosește JAR-ul existent; omite frontend-ul și Maven |
| `-Port 8081` | Schimbă portul aplicației; adresa rămâne `127.0.0.1` |
| `-WithAgent` | Pornește și API-ul local al agentului pe `127.0.0.1:8765` |

**Blocaj frontend cunoscut după integrarea `origin/main`:** `npm run build` eșuează
deoarece lipsește `frontend/src/features/network-map/visualization/data/DemoDataProvider.ts`
și există un ID de finding cu tip incompatibil în `NetworkMapPage.test.tsx`.
Proprietar probabil: `otiliaai`, componenta Network Map. Aceste remedieri UI sunt
în afara adaptării Windows aprobate.

Cauza fișierului lipsă: vechea regulă `data/` din `cyberquest/.gitignore` (gândită
pentru istoricul SQLite) ignora **orice** director numit `data`, deci și
`frontend/src/features/network-map/visualization/data/` și
`smart-home-topology/src/data/`. Regula este acum ancorată (`/data/`, `/app/data/`,
`/agent/data/`), iar `git check-ignore -v` confirmă că sursele din aceste directoare
nu mai sunt ignorate. Fișierul există probabil doar pe laptopul autoarei și trebuie
adăugat de ea. Până atunci:

```powershell
.\scripts\windows\run.cmd -BuildOnly -SkipFrontend
# Pentru pornire backend cu JAR-ul existent:
.\scripts\windows\run.cmd -SkipBuild
```

Aceasta permite verificarea backend/importurilor offline. Nu confirmă un build
complet al interfeței: dacă lipsesc resursele `static/` construite anterior,
interfața nu este disponibilă; dacă există, pot fi dintr-o versiune anterioară.

Wrapper-ul caută `nmap.exe` și în directoarele uzuale din Program Files; o lipsă
este avertisment pentru utilizarea offline. Nu instalează Nmap și nu schimbă tipul
scanării. Oprește aplicația cu Ctrl+C în terminalul în care ai pornit-o.

### Agent opțional

`-WithAgent` cere `CYBERQUEST_AGENT_TOKEN` deja setat, conform
[agent/README.md](../agent/README.md). Nu pune tokenul în cod sau în loguri partajate.
Logurile API-ului agentului sunt `data/windows-agent.stdout.log` și
`data/windows-agent.stderr.log`. Wrapper-ul oprește propriul proces agent la ieșire;
nu oprește un agent pe care l-ai pornit separat.

Pairing-ul din Management este un flux separat: descarcă distribuția, extrage-o,
apoi rulează `start-agent.cmd pair` sau `start-agent.cmd resume` din acel director.
`start-agent.cmd` preferă `%JAVA_HOME%\bin\java.exe` dacă există, apoi `java` din PATH.
Vezi [LOCAL-AGENT-PAIRING.md](LOCAL-AGENT-PAIRING.md).

## Hotspot și scanare live

**Hotspotul se face pe telefon, cu SSID exact `RSH-devspark`.** Laptopul Windows
se conectează ca client Wi-Fi. Nu activa hotspotul Windows pentru acest flux.
Pe iPhone, numele telefonului determină SSID-ul. Literele mari/mici și spațiile
contează: `RSH-devspark ` nu este acceptat.

**Laptopul Windows nu poate fi ținta propriei scanări live SYN/UDP.** Alege alt
dispozitiv de pe hotspot, deținut de echipă sau autorizat explicit. Folosește IP-ul
lui real din subrețeaua detectată; nu scana întreaga subrețea implicit.
Importurile XML și verificările offline nu au această condiție.

**Scanarea live cere terminal de administrator**, plus Nmap și Npcap instalate.
Pornește aplicația din acel terminal. Nu înlocui `-sS` cu `-sT` ca să eviți cerința.
Recomandările Linux despre `setcap` și JVM fără root nu se aplică Windows.

Pornește aplicația **mereu în același mod, cu sau fără administrator**, ca să nu
strici accesul la `data/pairing.key`. Pentru un demo cu scanare live, păstrează
modul administrator de la prima pornire. Cheia are ACL pentru proprietar; o cheie
creată elevat poate fi inaccesibilă unei porniri normale. `check-env.ps1` doar
avertizează despre proprietar și acces. Această lucrare nu modifică logica ACL și
nu repară automat cheia. Nu șterge cheia: schimbarea ei invalidează pairing-ul;
dacă există o problemă, oprește aplicația și păstrează o copie înainte de orice
migrare manuală sau refacere explicită a pairing-ului.

Într-un al doilea PowerShell, verifică rețeaua și trimite o cerere confirmată:

```powershell
$base = 'http://127.0.0.1:8080'
Invoke-RestMethod "$base/api/network/info"
# Verifica: ssid = expected_ssid = RSH-devspark; is_team_hotspot = True.
$target = Read-Host 'IP-ul altui dispozitiv autorizat de pe hotspot'
$body = @{ target = $target; confirm = $true } | ConvertTo-Json
$accepted = Invoke-RestMethod "$base/api/scans/live" -Method Post `
    -Headers @{ 'X-CyberQuest-Confirm' = '1' } `
    -ContentType 'application/json' -Body $body
Invoke-RestMethod "$base/api/scans/$($accepted.scan_id)"
```

Cererea acceptată răspunde 202, apoi trebuie urmărit `GET /api/scans/{id}` până la
`done` sau `failed`. `NMAP_NOT_FOUND` și `NMAP_PERMISSION` apar în câmpul `error`
al scanării eșuate; vezi [api.md](api.md). Dacă subnetul este `172.20.10.0/28`,
ținta `172.20.10.0/24` trebuie refuzată cu **`OUT_OF_SCOPE`**: include adrese din
afara subnetului, chiar dacă `/24` este dimensiunea maximă permisă în general.

## Verificare izolată și Before/After

```powershell
.\scripts\windows\run.cmd -BuildOnly -SkipFrontend
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\windows\verify-live.ps1
```

`verify-live.ps1` pornește o instanță separată pe `127.0.0.1:18080`, cu baza,
cheia de pairing, XML-urile live și logurile într-un director temporar. Implicit
nu atinge `data/cyberquest.db`. Refuză un port ocupat și oprește numai instanța
pe care a pornit-o. Opțiuni: `-Port 18081`, `-StartupTimeoutSeconds 120`.

Verifică `network/info` cu adaptorul real, importă `lab/before.xml` și
`lab/after.xml`, verifică scorurile **0 → 55**, **5 findings rezolvate**, zero noi
și zero neverificate. Execută șase cazuri `guard-check` offline, în subrețeaua
`172.20.10.0/28` cu SSID `RSH-devspark`: țintă validă (`ALLOWED OK`), `8.8.8.8`
(`PUBLIC_IP`), rețea privată din afară `192.168.50.10` (`OUT_OF_SCOPE`), `/24` față
de `/28` (**`OUT_OF_SCOPE`**), fără confirmare (`CONFIRM_REQUIRED`) și SSID greșit
(`NOT_TEAM_HOTSPOT`). La final afișează un tabel PASS/FAIL; o verificare eșuată nu
le oprește pe celelalte, iar codul de ieșire este 1 dacă există vreun FAIL.
Scriptul **nu execută Nmap live** și poate verifica importurile chiar dacă laptopul
nu este conectat la hotspot.
`-SkipFrontend` din exemplu evită blocajul UI cunoscut; după remedierea lui, poți
construi și interfața prin `run.cmd -BuildOnly` fără această opțiune.

`-UseCurrentDb` este o excepție deliberată care scrie importurile în baza curentă.
Necesită confirmarea interactivă exactă **`USE CURRENT DB`**; lipsa răspunsului
sau alt text nu autorizează scrierea. Oprește mai întâi aplicația curentă și
fă o copie a bazei, inclusiv fișierele WAL/SHM dacă există. Modul refuză o altă
instanță CyberQuest sau scanări rămase `running`; necesită Python real pentru
verificarea SQLite doar citire. Numai calea bazei se schimbă: cheia de pairing,
XML-urile și logurile rămân temporare și în acest mod; nu atinge cheia existentă
sau ACL-ul ei. Importurile și notificările create rămân în istoricul curent.
Folosește implicit modul temporar pentru verificări de rutină.

## Teste și gate-uri

```powershell
.\mvnw.cmd clean test
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\windows\check-env.ps1
.\scripts\windows\check.cmd
```

`clean test` rulează testele Maven fără Nmap real. `check.cmd` execută atât
`scripts/check.sh`, cât și `scripts/a11-xml-edge-cases.sh`, cu Git Bash și Python
explicit; rezultatul este nenul dacă oricare eșuează. Gate-ul `check.sh` include
testele, packaging-ul, Validation Set, determinismul și Gitleaks. Setează
`CYBERQUEST_VALIDATION_DIR` dacă fixture-urile oficiale nu sunt descoperite.

Problemele Gitleaks deja documentate (`AgentTest.java`, token sintetic, și
`frontend/src/contexts/MissionProgressContext.tsx`, `STORAGE_KEY`) pot păstra
gate-ul roșu. Lipsa Gitleaks este tot eșec. Raportează ieșirea reală și lasă
responsabilii să rezolve constatările; nu adăuga excepții și nu dezactiva gate-ul.
Rezultatele Maven, `check-env`, `check.sh` și A11 se raportează separat.

## Depanare

| Simptom | Cauză probabilă | Ce faci |
|---|---|---|
| `mvnw.cmd`: „JAVA_HOME environment variable is not defined correctly” | `JAVA_HOME` setat după pornirea terminalului/editorului sau setat spre un JRE | Redeschide terminalul și VS Code; `JAVA_HOME` trebuie să fie directorul JDK 21 (cu `bin\javac.exe`). `run.cmd` îl găsește și din variabila de sistem |
| `npm test` pică în `SeniorLearnPage.test.tsx` cu `reading 'clear'` | Node 25+ (aici 26) are `localStorage` nativ care îl ascunde pe cel din jsdom | Folosește Node 22 (`nvm install 22`, `nvm use 22`). Testul aparține lui D; nu îl modifica |
| `Portul 8080/8765/18080 este ocupat` | O instanță anterioară încă rulează | `Get-NetTCPConnection -LocalPort 8080 -State Listen` arată PID-ul; oprește-l cu `Stop-Process -Id <PID>` doar dacă e procesul tău CyberQuest. Altfel `run.cmd -Port 8081`. Notă: laboratorul Docker publică nginx pe `127.0.0.1:8081` |
| Scanarea live devine `failed` cu `NMAP_NOT_FOUND` | Nmap neinstalat sau instalat după pornirea aplicației | Instalează Nmap, redeschide terminalul, pornește din nou cu `run.cmd` (detectează `nmap.exe` și trimite `--cyberquest.nmap.binary`) |
| Scanarea live devine `failed` cu `NMAP_PERMISSION` | Npcap lipsă, Npcap restricționat la administratori sau terminal fără drepturi | Instalează Npcap (<https://npcap.com>), pornește aplicația dintr-un terminal **Run as administrator** și păstrează același mod la fiecare pornire (vezi `pairing.key`) |
| `NOT_TEAM_HOTSPOT`, deși telefonul are hotspot | SSID diferit (litere mari/mici, spațiu), laptopul pe alt Wi-Fi, ruta activă pe Ethernet/VPN sau Windows 11 24H2+ fără permisiunea Location | `Invoke-RestMethod http://127.0.0.1:8080/api/network/info`: `ssid` trebuie să fie exact `RSH-devspark`. Deconectează Ethernet/VPN. Pentru `netsh`: Settings › Privacy & security › Location: activează Location și „Let desktop apps access your location” |
| Scanarea se termină `done`, dar fără dispozitive | Izolarea clienților pe hotspot (AP/client isolation) sau ținta este chiar laptopul | Dezactivează izolarea clienților în setările hotspotului telefonului, dacă există. Alege alt dispozitiv ca țintă. Verifică pe telefon că ambele dispozitive sunt conectate |
| Ținta nu mai răspunde la IP-ul folosit ieri | Telefonul a dat altă adresă DHCP | Citește IP-ul curent al dispozitivului în lista de clienți a hotspotului sau pe dispozitiv, chiar înainte de scanare. Subrețeaua o dă `network/info` |
| Porturi deschise lipsă pe țintă, deși serviciile rulează | Firewall-ul țintei (de exemplu Windows Defender pe alt laptop) blochează conexiunile din rețeaua hotspotului | Pe dispozitivul-țintă, permite temporar serviciul demonstrativ în firewall sau folosește un dispozitiv de laborator dedicat. Nu dezactiva firewall-ul laptopului care scanează |
| Laboratorul Docker de pe laptop nu apare în scanarea live | Windows nu poate scana raw propria mașină, iar IP-urile containerelor Docker Desktop nu se văd din Windows | Laboratorul rămâne pentru capturi și import (`lab/before.xml`, `lab/after.xml`); ținta live este alt dispozitiv |
| `bash scripts/check.sh` pornește WSL sau `python3` deschide Microsoft Store | Aliasurile `WindowsApps` din PATH | Folosește `scripts\windows\check.cmd` |

### Plan de rezervă offline

Dacă hotspotul, Nmap sau ținta nu funcționează în timpul demo-ului:

1. Pornește aplicația cu JAR-ul deja construit: `.\scripts\windows\run.cmd -SkipBuild`
   (nu cere internet, Nmap sau hotspot).
2. Importă `lab/before.xml`, apoi `lab/after.xml` din interfață (sau prin API) și
   arată comparația: scor **0 → 55**, **5 findings rezolvate**.
3. Arată raportul PDF și Scan Trace pentru scanarea importată.
4. Pentru guardrail, rulează `verify-live.ps1`: tabelul arată refuzurile pentru
   `8.8.8.8`, rețeaua din afară și `/24` față de `/28`, fără nicio scanare.

Construiește JAR-ul (`run.cmd -BuildOnly`) cu o zi înainte, cât ai internet, și
verifică planul de rezervă o dată, offline.
