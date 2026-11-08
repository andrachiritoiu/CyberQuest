# Modificări pentru Windows

Inventar al adaptărilor Windows aprobate (punctele 0–8). Responsabilul probabil
este proprietarul componentei; autorul unei adaptări sau al unui merge nu devine
automat proprietarul întregii componente. Nu include o schimbare a logicii ACL
(punctul 9 nu este aprobat).

| # | Fișier / modificare | Înainte → după | Proprietar probabil și evidență |
|---|---|---|---|
| 0 | Integrarea `origin/main` în `bianca` | Baza anterioară → include A11 și polish-ul UI; merge-ul curent include `38c18e4`, fără conflicte | Integrare: C / Bianca; A11: A / `alee30e`; UI: D / Andra. Istoric Git, nu reasignare de componente |
| 1 | `app/.../net/WindowsNetworkAdapter.java` | SSID luat de la o placă Wi-Fi disponibilă → numai blocul interfeței selectate, cu SSID păstrat exact, fără trim | C / Bianca: adaptorul Windows și integrarea backend; istoricul `775429b`, adaptare `0525f31` |
| 1 | `app/.../net/WindowsNetworkAdapterTest.java` | Acoperire Windows inițială → cinci cazuri noi: CRLF/spații, SSID exact, deconectare, Ethernet cu Wi-Fi, două plăci Wi-Fi | C / Bianca, `0525f31`; mostra `netsh` este anonimizată |
| 2 | `scripts/windows/check-env.ps1` | Fără diagnostic Windows centralizat → verificări doar citire, remediere indicată, avertismente de administrator/rețea/proprietar pairing.key | Adaptare Windows: C / Bianca, `0525f31`; infrastructură/Nmap: A pentru consultare |
| 3 | `scripts/windows/run.cmd`, `run.ps1` | Build și pornire manuale → frontend, copiere static, Maven, detectare Nmap, aplicație localhost și agent opțional. `npm ci` rulează doar când `node_modules` lipsește sau e mai vechi decât `package-lock.json` (al doilea build merge offline) | Scripturi de pornire/infrastructură: A / `alee30e`; integrare Windows/backend: C / Bianca; frontend: D / Andra |
| 3, 7 | `scripts/windows/runtime.ps1` | Detectare repetată sau PATH implicit → selecție comună a executabilelor reale Java, Git Bash, Python și a celorlalte unelte Windows | Infrastructură: A / `alee30e`; adaptare Windows: C / Bianca |
| 4 | `scripts/windows/verify-live.ps1` | Verificare manuală cu risc de a scrie istoricul demo → instanță localhost separată, bază/cheie temporare, importuri Before/After și șase cazuri guard (țintă validă, `8.8.8.8`, rețea privată din afară, `/24` față de `/28` = `OUT_OF_SCOPE`, fără confirmare, SSID greșit), raportate într-un tabel PASS/FAIL | Verificări live/fixture-uri: A / `alee30e`; API/persistență Windows: C / Bianca |
| 4 | `verify-live.ps1 -UseCurrentDb` | Nicio opțiune controlată → folosire excepțională a bazei curente numai după textul explicit `USE CURRENT DB` și verificări de concurență | C / Bianca pentru datele aplicației; A pentru harness |
| 5 | `agent/src/distribution/start-agent.cmd` | Numai `java` din PATH → preferă executabilul existent din `JAVA_HOME`, apoi PATH | Distribuția agentului: `ioanavlad3` (`76691da`); adaptare Windows: Bianca (`0525f31`) |
| 6 | `app/.../scan/NmapScanException.java` | Numai `NMAP_FAILED` → adaugă `NMAP_NOT_FOUND`, `NMAP_PERMISSION` | Runner Nmap: A / `alee30e` (`126bf48`); adaptare Windows: Bianca (`0525f31`) |
| 6 | `app/.../scan/ProcessNmapRunner.java` | Erori de proces grupate → clasificare executabil lipsă/raw/Npcap și refuzul fallback-ului `connect()`; opțiunile Nmap rămân cele oficiale | A / `alee30e`, runnerul inițial; adaptare Windows: Bianca, `0525f31` |
| 6 | `app/.../live/LiveScanService.java` | Eșecurile runnerului persistate generic → codul specific păstrat în câmpul `error` | C / Bianca, serviciul async (`775429b`, `0525f31`) |
| 6 | `ProcessNmapRunnerTest.java`, `LiveScanApiTest.java` | Acoperire generică → patru teste cu ieșiri simulate și un test API pentru ambele coduri | A pentru runner; C pentru propagarea API; autor adaptare: Bianca, `0525f31` |
| 7 | `scripts/windows/check.cmd`, `check.ps1`, `check-bridge.sh` | Invocări `.sh` prin PATH → Git Bash explicit, Python real prin adaptor `python3` temporar; rulează check și A11, propagă eșecurile | A / `alee30e`: `check.sh` (`fbc587d`) și A11 (`29c2f97`); adaptare Windows: C / Bianca |
| 8 | `docs/RUN-WINDOWS.md` | Fără ghid dedicat → dependențe, comenzi, telefon hotspot, altă țintă Windows, administrator, pairing, verificare izolată și gate-uri | C / Bianca pentru Windows/backend; A pentru live/infrastructură; D pentru frontend |
| 8 | `docs/RUNBOOK-LIVE.md` | Flux Ubuntu fără trimitere Windows → secțiune Windows și delimitarea recomandărilor root/capabilități; coduri Nmap actualizate | A / `alee30e`, proprietar declarat al runbook-ului; C pentru specificul Windows |
| 8 | `docs/api.md` | Nmap lipsă documentat ca `NMAP_FAILED` → descrie codurile noi ca `error` al unei scanări async eșuate | C / Bianca pentru API; A pentru clasificarea runnerului |
| 8 | `docs/WINDOWS-CHANGES.md` | Fără inventar pe componente → lista schimbărilor și proprietarilor probabili | C / Bianca pentru coordonarea adaptării; fiecare componentă păstrează responsabilul de mai sus |
| — | `.gitignore` | Regula neancorată `data/` ignora orice director `data` → `/data/`, `/app/data/`, `/agent/data/`; baza, `pairing.key` și logurile rămân ignorate, iar directoarele `data` din codul sursă nu mai sunt ignorate | Configurare repo: A / `alee30e`; corecție: C / Bianca. Verificat cu `git check-ignore -v` |

`app/...` abreviază `app/src/main/java/ro/cyberquest/app/`; fișierele `*Test.java`
corespunzătoare sunt în `app/src/test/java/ro/cyberquest/app/`. Lucrările existente
1/2/5/6 au fost salvate în commitul `0525f31` (`schimbare mediu`). Documentul nu
afirmă că adaptările noi sunt comise sau publicate.

E / conținutul educațional (`content/`) nu este modificat. D / Andra trebuie
consultată pentru schimbările UI sau constatări în frontend; acest pachet doar
construiește frontend-ul existent. A / `alee30e` trebuie consultat pentru Nmap,
laborator și gate-urile shell; C / Bianca pentru API, SQLite, adaptor Windows și
pairing-ul backend. Aceste atribuiri sunt probabile, bazate pe componentă și Git,
nu un transfer de responsabilitate.

Blocaj frontend observat după prima integrare `origin/main`: `npm run build` raporta
`DemoDataProvider.ts` lipsă și un `evidenceLine` incompatibil în
`NetworkMapPage.test.tsx` (`string` în loc de `number`). Componenta Network Map are
probabil ca proprietar pe `otiliaai` (istoric `79c221a`, `6f3716b`).
**Cauza fișierului lipsă** nu ține de Windows: vechea regulă neancorată `data/` din
`cyberquest/.gitignore` ignora și `frontend/src/features/network-map/visualization/data/`
și `smart-home-topology/src/data/`, deci fișierul nu a fost comis.

**Rezolvare:** `origin/main` (PR #59–#62) a adus fișierul și corecția testului, plus
excepții `!` în `.gitignore`. La merge-ul `be2e9e7`, conflictul din `.gitignore` a fost
rezolvat în favoarea regulilor ancorate, care fac excepțiile inutile. `git check-ignore -v`
confirmă că `data/cyberquest.db`, `data/pairing.key`, `app/data/` și `agent/data/` rămân
ignorate, iar directoarele `data` din sursă nu mai sunt ignorate. După merge,
`run.cmd -BuildOnly` (cu frontend) și `npm run build` trec. Mai lipsește doar
`smart-home-topology/src/data/DemoDataProvider.ts` din modulul separat al lui Otilia,
care nu face parte din aplicație. Pe Node 22, `reportService.test.ts` pica pe
`blob instanceof Blob`: sub jsdom, `Response.blob()` întoarce Blob-ul din Node, nu
globalul jsdom. `frontend/src/services/reportService.ts` (D / Andra, `86869be`) folosește
acum o verificare structurală (`size`, `type`). Testul este neschimbat, iar refuzurile
pentru răspuns gol sau non-PDF rămân. Pe Node 22, `npm test` trece 120/120.

ACL-ul `data/pairing.key` este doar documentat; diagnosticul avertizează, fără
schimbări de permisiuni sau regenerare automată. Nu sunt relaxate `ScopeGuard`,
tipurile de scanare sau Gitleaks. Pentru `/24` cerut într-un subnet activ `/28`,
rezultatul rămâne `OUT_OF_SCOPE`.

Rezultatele se verifică prin `mvnw.cmd clean test`, `check-env.ps1`, `check.cmd`
și `verify-live.ps1`, cu ieșirile lor reale. Testele cu ieșiri Nmap simulate nu
certifică o scanare reală: aceasta cere manual Nmap, Npcap, administrator,
hotspotul telefonului și un alt dispozitiv autorizat.
