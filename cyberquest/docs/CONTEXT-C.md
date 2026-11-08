# CyberQuest – Context pentru persoana C (Backend / Date / Guardrail)

> Document de dat lui Claude din VS Code. Citește-l complet înainte să scrii cod.
> Lucrezi pentru persoana C, pe Windows. Vorbește în română, comentează codul în română sau engleză (consecvent), dar numele de clase/metode/câmpuri sunt în engleză.
>
> **Sursa de adevăr pentru API este [`docs/api.md`](api.md)**: e actualizat la fiecare schimbare de contract.
> Acest fișier descrie regulile și contextul; unde diferă de cod, codul și `api.md` câștigă.
>
> **Schimbare de regulă (hotspot):** SSID-ul acceptat este exact `"RSH-" + cyberquest.team-name`
> (implicit `devspark`, deci `RSH-devspark`), nu mai este `^RSH-\d+$`. Vezi secțiunile 5–7.

## 0. Cum lucrezi (reguli pentru tine, AI-ul)

1. Lucrează pe rând, pe sarcini (secțiunea 9). După fiecare sarcină: codul compilează, testele trec cu `./mvnw -q test`, apoi spune-mi ce ai făcut și ce comenzi să rulez.
2. Nu inventa tipuri sau endpoint-uri care contrazic secțiunile 4–6. Dacă ceva lipsește, propune și marchează cu `// TODO(confirm cu B/D)`.
3. Fără dependențe în plus față de lista din secțiunea 2, fără JPA/Hibernate.
4. Nu pune niciodată chei API sau parole în cod. Totul din variabile de mediu.
5. Comenzi externe (PowerShell, netsh, nmap) se construiesc **doar ca listă de argumente** pentru `ProcessBuilder`, niciodată ca șir concatenat.
6. Rezultatele sunt deterministe: `Locale.ROOT`, sortare stabilă, `\n` ca sfârșit de linie, UTF-8.
7. Scrie teste pentru tot ce e logică (guardrail, diff, notificări, import).

## 1. Proiectul pe scurt

Hackathon R Systems 2026, tema „Secure Networks, Simply Explained". Aplicația (CyberQuest) citește rezultate nmap (XML), găsește probleme de securitate cu reguli deterministe, calculează un scor 0–100 și le explică simplu (RO/EN). Rulează local, doar pe `127.0.0.1`.

Echipa are 5 persoane (A–E):
- A: Ubuntu, scanare live, nmap, runbook, teste de securitate
- B: modulul `engine` (parser XML, reguli, scor, CLI)
- **C: eu – modulul `app` (backend Spring Boot, SQLite, istoric, diff, notificări, trace, guardrail, PDF)**
- D: frontend React
- E: conținut (explicații, texte, quiz) și documentație

### Reguli de domeniu (fixe, nu le schimba)
Findings oficiale (cod → severitate / puncte):
- High / 20: `TELNET_OPEN`, `RDP_EXPOSED`, `VNC_EXPOSED`, `DB_EXPOSED`, `CAMERA_STREAM_EXPOSED`, `OUTDATED_SERVICE`
- Medium / 10: `FTP_CLEARTEXT`, `HTTP_ADMIN_CLEARTEXT`, `SMB_EXPOSED`, `MQTT_EXPOSED`, `UPNP_EXPOSED`, `SNMP_EXPOSED`
- Low / 5: `PRINTER_RAW_EXPOSED`, `UNKNOWN_DEVICE`
- Info / 0: `SSH_OPEN`

Scor rețea = `max(0, 100 − Σ puncte)`. Doar porturi deschise. Decizia se ia după numele serviciului nmap, nu după număr. Rezultatul e calculat de `engine` (B); **tu nu recalculezi scorul**, doar îl salvezi și îl afișezi.

MAC-urile se mascheaza imediat în parser (`AA:BB:CC:xx:xx:xx`). Nu stoca MAC complet nicăieri.

## 2. Stack și versiuni

- Java 21, Spring Boot 3.x, Maven Wrapper (`mvnw`)
- Module Maven: `engine` (Java simplu, fără Spring), `app` (Spring Boot)
- JUnit 5, `@SpringBootTest` + MockMvc
- SQLite prin `org.xerial:sqlite-jdbc`, acces cu `JdbcTemplate` (fără JPA)
- PDF: OpenPDF (`com.github.librepdf:openpdf`), font `DejaVuSans.ttf` inclus în resurse
- JSON: Jackson (vine cu Spring)

## 3. Structura repo-ului

```
cyberquest/
├── engine/           # B – fără Spring. Aici stă și ScopeGuard (scris de C)
│   └── src/main/java/ro/cyberquest/engine/guard/ScopeGuard.java
├── app/              # C
├── frontend/         # D
├── content/          # E (explanations.json)
├── fixtures/validation/   # V1–V7
├── lab/ docs/
├── pom.xml  mvnw  .gitattributes  .gitignore  .env.example  README.md
```

Pachete în `app/src/main/java/ro/cyberquest/app/`:

```
CyberQuestApp.java
api/            controllere, ErrorAdvice, DTO-uri de cerere
security/       LocalhostGuardFilter
history/        ScanRepository, NotificationRepository, AuditRepository
net/            NetworkAdapter (interfață), LinuxNetworkAdapter (A), WindowsNetworkAdapter (C),
                TeamHotspot (numele echipei din configurare + răspunsul /api/network/info)
live/           LiveScanService
diff/           DiffService
notifications/  NotificationService
trace/          TraceService
content/        ExplanationService (citește content/explanations.json)
report/         PdfReportService
prefs/          PreferencesService
resources: application.properties, schema.sql, mock/scan-1.json, fonts/DejaVuSans.ttf
```

Rădăcina `pom.xml` și modulele le creează A (sarcina A1). Dacă nu există încă, lucrează pe un branch propriu (`c/app`) și fă rebase după.

## 4. Contractul de tipuri (engine, de la B)

```java
public record Port(int port, String proto, String service, String product, String version, String tunnel, String title) {}
public record Device(String ip, String macMasked, String vendor, String hostname, String type, List<Port> ports) {}
public record Finding(String ip, Integer port, String code, String severity, int points, String evidence) {}
public record ScanResult(String file, boolean ok, String error, Integer score, List<Device> devices, List<Finding> findings) {}
```

`TODO(confirm cu B)`: câmpul `evidenceLine` (nr. liniei din XML) pe `Finding` sau `Port`. Dacă lipsește, TraceService caută în `raw_xml` textul `addr="IP"` urmat de `portid="PORT"`.

Parserul lui B: `parse(InputStream)` → `ScanResult`; aruncă excepție la fișier invalid.

## 5. Configurare (application.properties)

```
server.address=127.0.0.1
server.port=8080
spring.jackson.property-naming-strategy=SNAKE_CASE
spring.servlet.multipart.max-file-size=10MB
spring.servlet.multipart.max-request-size=10MB
spring.datasource.url=jdbc:sqlite:./data/cyberquest.db
spring.datasource.hikari.maximum-pool-size=1
spring.datasource.hikari.connection-init-sql=PRAGMA foreign_keys=ON; 
spring.sql.init.mode=always
cyberquest.network.adapter=auto
cyberquest.team-name=devspark
```

Note importante:
- `PRAGMA foreign_keys=ON` este per conexiune, deci se pune în `connection-init-sql` (altfel `ON DELETE CASCADE` nu merge). Setează și `PRAGMA journal_mode=WAL` la inițializare.
- `./data/` în `.gitignore`.
- Un singur fir de scriere (SQLite): pool = 1.
- La pornire: toate scanările cu `status='running'` se marchează `failed` (aplicația s-a oprit în timpul scanării).
- Un controller trimite orice cale care nu începe cu `/api/` către `index.html` (rutare SPA).
- `cyberquest.team-name` (implicit `devspark`): numele echipei. Hotspot-ul acceptat de guardrail este exact
  `"RSH-" + team-name`. Doar litere, cifre, `-`, `_` (maxim 28 de caractere, ca SSID-ul să aibă ≤ 32 de octeți);
  un nume invalid oprește pornirea aplicației. În `app`, singurul loc care citește valoarea este `TeamHotspot`;
  `engine` o primește ca parametru în `NetworkContext` (fără Spring).

## 6. Contractul API

Toate răspunsurile în `snake_case`. Erori, mereu în același format:

```json
{ "error_code": "PARSE_ERROR", "message_ro": "…", "message_en": "…" }
```

Un singur `@RestControllerAdvice`. Mapări minime: `PARSE_ERROR` → 422, `FILE_TOO_LARGE` (`MaxUploadSizeExceededException`) → 413, `NOT_FOUND` → 404, refuzurile guardrail → 400/403 cu codul lor (secțiunea 7), orice altceva → 500 `INTERNAL_ERROR` fără stack trace în răspuns.

| Metodă | Cale | Descriere |
|---|---|---|
| GET | `/api/network/info` | subrețea activă, gateway, SSID, `is_team_hotspot` (SSID == `RSH-<team-name>`), `expected_ssid` |
| POST | `/api/scans/import` | multipart cu fișier XML; întoarce scanarea salvată |
| POST | `/api/scans/live` | corp `{target, confirm}`; 202 + `{scan_id, status:"running"}` |
| GET | `/api/scans` | lista scanărilor (id, file, network_score, created_at, source, status) |
| GET | `/api/scans/{id}` | rezultatul complet (`result_json`), cu `status` |
| GET | `/api/scans/{id}/compare/{other}` | diferența (secțiunea 8.3) |
| GET | `/api/scans/{id}/trace` | etapele de audit + findings cu `evidence_id` și linie |
| GET | `/api/findings/{code}/explanation` | text din `content/explanations.json` (RO/EN) |
| POST | `/api/ask` | întrebări (P2, mai târziu) |
| GET | `/api/notifications` | notificări, filtrate după prag |
| POST | `/api/notifications/{id}/read` | marchează citită |
| GET/PUT | `/api/preferences` | prag (implicit 70), mod, limbă |
| GET | `/api/reports/{id}` | PDF descărcabil |
| DELETE | `/api/history` | șterge tot (cere confirmare) |

Răspuns `/api/network/info` cu datele mock din teste:

```json
{ "interface_name": "wlan0", "local_ip": "192.168.1.42", "subnet": "192.168.1.0/24",
  "gateway": "192.168.1.1", "ssid": "RSH-devspark", "is_team_hotspot": true, "expected_ssid": "RSH-devspark" }
```

Răspuns de scanare (schiță, `TODO(confirm cu D)`):

```json
{
  "scan_id": 1, "status": "done", "file": "V1.xml", "network_score": 80,
  "most_dangerous": {"ip": "192.168.1.10", "code": "TELNET_OPEN"},
  "first_fix_code": "TELNET_OPEN",
  "devices": [ { "ip": "…", "mac_masked": "AA:BB:CC:xx:xx:xx", "vendor": "…", "hostname": "…", "type": "…", "ports": [ … ] } ],
  "findings": [ { "ip": "…", "port": 23, "protocol": "tcp", "code": "TELNET_OPEN", "severity": "High", "points": 20, "evidence_id": "F-0001", "evidence_line": 42 } ]
}
```

Pentru D: `GET /api/scans/1` trebuie să întoarcă date mock încă din prima oră (din `mock/scan-1.json`).

## 7. ScopeGuard (în `engine/.../guard/`, clasă Java simplă)

Intrare: ținta (șir) + `record NetworkContext(activeSubnet, ssid, allowlist, teamName)` + flag `confirm`. Fără Spring, fără acces la rețea (contextul îl completează `app`: rețeaua din `NetworkAdapter` și `teamName` din `cyberquest.team-name`, prin `TeamHotspot`). Verificări, în ordine; fiecare refuz are cod propriu:

1. Sintaxă IP/CIDR validă, doar IPv4 → `INVALID_TARGET`, `IPV6_NOT_SUPPORTED`
2. Adresă privată RFC1918 (10/8, 172.16/12, 192.168/16) → altfel `PUBLIC_IP`; loopback, link-local, multicast se refuză (`RESERVED_IP`)
3. Fără nume de gazdă / DNS (doar IP-uri literale) → `INVALID_TARGET`
4. Prefix cel puțin /24 (nu mai mare de /24) → `TOO_LARGE`
5. Ținta e în subrețeaua activă **și** în allowlist (`cyberquest.scan.allowlist`; gol = subrețeaua conectată) → `OUT_OF_SCOPE`
6. SSID-ul activ este **exact** `"RSH-" + teamName` (implicit `RSH-devspark`; potrivire sensibilă la litere,
   fără trim) → `NOT_TEAM_HOTSPOT`. `teamName` null sau gol → orice SSID e refuzat (`NOT_TEAM_HOTSPOT`).
   Regula veche `^RSH-\d+$` nu mai este acceptată.
7. `confirm == true` → `CONFIRM_REQUIRED`

Metode utile: `ScopeGuard.expectedSsid(teamName)`, `ScopeGuard.isTeamHotspot(ssid, teamName)`,
`ScopeGuard.DEFAULT_TEAM_NAME` (`"devspark"`).

CLI: subcomanda `guard-check <țintă> --subnet <cidr> --ssid <ssid> [--team <nume>] [--confirm]` a CLI-ului lui B (`com.cyberquest.engine.CyberQuestCli guard-check ...`) apelează clasa, funcționează offline; `--team` lipsă = `devspark`.

Teste tabelare, minim 15 cazuri, între care: `8.8.8.8`, `10.0.0.0/8`, `192.168.50.0/24` din afara hotspot-ului, SSID-ul locului (nu RSH-…), lipsa confirmării, IPv6, `localhost`, `127.0.0.1`, `169.254.1.1`, `224.0.0.1`, `192.168.1.0/24` valid, `192.168.1.5` valid.

Tabelul SSID (cu echipa `devspark`): `RSH-devspark` valid; refuzate cu `NOT_TEAM_HOTSPOT`: `RSH-12`,
`RSH-altechipa`, `RSH-devspark2`, `devspark`, `RSH-`, SSID gol, `null`, `rsh-devspark`, `RSH-DEVSPARK`,
`" RSH-devspark"`. Plus: un `teamName` diferit (ex. `altechipa`) acceptă `RSH-altechipa` și refuză `RSH-devspark`;
`teamName` null/gol refuză tot.

## 8. Logica din `app`

### 8.1 Schema SQLite (schema.sql, `CREATE TABLE IF NOT EXISTS`)

```
scans(id PK, file, network, status, network_score, most_dangerous_ip, first_fix_code,
      source TEXT /* import|live */, raw_xml TEXT, result_json TEXT, created_at)
devices(id PK, scan_id FK ON DELETE CASCADE, ip, hostname, vendor, mac_masked, device_type)
ports(id PK, device_id FK ON DELETE CASCADE, port, protocol, state, service, version)
findings(id PK, scan_id FK ON DELETE CASCADE, device_ip, code, port, protocol, severity,
         points, evidence_id, evidence_line, evidence_json)
notifications(id PK, scan_id, event_type, subject_key, severity, category, read INTEGER, created_at,
              UNIQUE(scan_id, event_type, subject_key))
audit_events(id PK, scan_id FK ON DELETE CASCADE, step, ts, detail_json)
preferences(key PK, value)
```

`result_json` păstrează rezultatul complet al motorului; `GET /api/scans/{id}` îl întoarce direct. Tabelele normalizate servesc la diff, notificări, filtre.

### 8.2 Import (C3)
Multipart, limită 10MB. Fișierul merge în parser-ul lui B. Eroare de parsare → 422 `PARSE_ERROR` cu text clar (nu 500). Altfel: salvează scanarea și scrie etapele de audit. V7 (fișier ilizibil) trebuie să dea eroare clară.

### 8.3 Diff (C5)
- Dispozitiv asociat după IP. Același IP dar vendor/hostname diferit → `possible_change`, nu „același dispozitiv".
- Cheia unui finding: `(ip, code, port, protocol)`. Diferența de mulțimi dă findings rezolvate și noi.
- Tendința scorului = `after − before`.
- Test de acceptare: V6a → V6b. Verifică rezultatul după rândurile așteptate din Validation Set (nu hardcoda cifre neconfirmate).

### 8.4 Notificări (C6)
Generate din rezultatul diff, cu `INSERT OR IGNORE` pe cheia unică (aceeași scanare nu produce notificări duble). Pragul din preferințe (implicit 70) decide ce se afișează.

### 8.5 Trace (C7)
`TraceService.record(scanId, step, detail)` apelat în 6 locuri: start, XML citit, reguli, scor, istoric comparat, raport. Endpoint-ul întoarce etapele și findings cu `evidence_id` și linie.

### 8.6 Scanare live (C8)
- `NetworkAdapter`: interfață; Linux = A, Windows = C. Adaptorul doar citește rețeaua; nu știe numele echipei.
- `TeamHotspot` (C): citește `cyberquest.team-name`, construiește `NetworkContext(subnet, ssid, [], teamName)` pentru ScopeGuard și răspunsul `/api/network/info` (`is_team_hotspot`, `expected_ssid`).
- Windows: gateway din `powershell -NoProfile -Command "Get-NetRoute -DestinationPrefix 0.0.0.0/0 | ConvertTo-Json"`, SSID din `netsh wlan show interfaces`. Doar liste de argumente.
- `POST /api/scans/live`: ScopeGuard → 202 cu `scan_id` și `status:"running"`; execută pe un `ExecutorService` cu un singur fir (o singură scanare odată); UI face polling pe `GET /api/scans/{id}`. Fluxul: guard → `NmapRunner` (al lui A) → engine → salvare.
- `DELETE /api/history`: cere confirmare, șterge în cascadă.

### 8.7 Securitate pe localhost (`LocalhostGuardFilter`)
- `Host` trebuie să fie `localhost:port` sau `127.0.0.1:port`. Dacă există `Origin`, trebuie să fie același origin.
- `POST`/`PUT`/`DELETE` cer antetul `X-CyberQuest-Confirm`.
- În dezvoltare, Vite (`localhost:5173`) folosește proxy pentru `/api`; dacă nu, permite 5173 doar în profilul `dev`.
- Test: `Host: evil.com` → refuzat.

### 8.8 PDF (C9)
OpenPDF + fontul `DejaVuSans.ttf` din resurse (fontul implicit Helvetica nu are ă, ș, ț și raportul RO iese stricat). 6 secțiuni: rezumat/scor, dispozitive, findings pe severitate, ce repari primul, tendință față de scanarea anterioară, avertisment NIS2/limitări. Textele vin din șablonul lui E (`content/explanations.json`).

### 8.9 Explicații (ExplanationService)
Citește `content/explanations.json` (E livrează treptat). Dacă lipsește un cod, întoarce un text implicit, nu eroare.

## 9. Sarcinile mele, în ordine

| ID | Ce | Gata când |
|---|---|---|
| C1 | Schelet Spring Boot (127.0.0.1, SNAKE_CASE, ErrorAdvice, endpoint-uri cu mock din `mock/scan-1.json`, forward SPA) + `docs/api.md` | `fetch('/api/scans/1')` întoarce date |
| C4 | ScopeGuard + teste tabelare + `guard-check` | 8.8.8.8 și o rețea privată din afară sunt refuzate cu mesaj; doar `RSH-<team-name>` e acceptat |
| C2 | `schema.sql`, Hikari=1, WAL, `ScanRepository.save/findById/list` | test: salvezi și citești înapoi un scan identic |
| C3 | Import multipart, 422 la fișier stricat, listă și detaliu din DB | V1 apare în istoric; V7 dă eroare clară |
| C5 | DiffService + compare | V6a → V6b corect |
| C6, C7 | Notificări cu dedupe; audit în 6 etape + trace | două importuri ale aceluiași scan nu dublează notificările |
| C13 | Preferințe (prag, mod, limbă) | pragul se aplică |
| C8 | WindowsNetworkAdapter, DELETE /api/history, scanare live asincronă | scan live din UI pe Ubuntu (împreună cu A) |
| C9 | PDF cu OpenPDF | PDF cu diacritice corecte |
| C11 | Endpoint-uri loguri (doar dacă B5 e verde) | – |
| C12 | `POST /api/eml/analyze` (P3, opțional) | – |
| C14 | Adobe PDF Services (opțional) | – |

## 10. Teste obligatorii (`@SpringBootTest` + MockMvc, bază temporară per test)

- V1: import reușește
- V7: răspuns 422 cu `error_code`
- V6a → V6b: diff corect
- același scan importat de două ori: notificările nu se dublează
- guardrail: tabelul de cazuri, inclusiv tabelul SSID din secțiunea 7
- `cyberquest.team-name` din configurare: altă echipă → `/api/network/info` are `is_team_hotspot: false`, scanarea live dă 403 `NOT_TEAM_HOTSPOT`
- `Host: evil.com`: cerere refuzată
- fișier peste 10MB: 413 cu `error_code`
- rulare: `./mvnw -q test` (trebuie să rămână verde pe `main`)

## 11. Ce primești și ce dai altora

- De la B: tipurile din `engine`, parser-ul, `evidenceLine`
- De la A: schelet Maven (A1), `NmapRunner` (A6), implementarea Linux a `NetworkAdapter`; scripturile lui A
  (`scripts/hotspot.sh`, `scripts/lab-up.sh`) trebuie să folosească aceeași regulă de hotspot (`RSH-<team-name>`)
- De la E: `content/explanations.json`, șablon PDF
- Către D: mock-uri la H3, formatul erorilor din prima oră, codurile de refuz ale guardrail-ului; `expected_ssid` din `/api/network/info`
- Către A: interfața `NetworkAdapter` la H3, `ScopeGuard` la H9, filtrul Host/Origin

## 12. Prima cerere către tine (AI)

Începe cu: (1) `ScopeGuard` + testele lui tabelare în `engine`, apoi (2) C1: modulul `app` cu `application.properties`, `ErrorAdvice`, controllere mock, `mock/scan-1.json`, `docs/api.md`. La final listează fișierele create și comenzile de rulat.
