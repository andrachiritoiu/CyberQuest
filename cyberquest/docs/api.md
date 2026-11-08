# CyberQuest API

Owner: C. Serverul ascultă doar pe `http://127.0.0.1:8080`. Toate câmpurile JSON sunt în `snake_case`.

> **Stare:** importul, lista și detaliul scanărilor sunt **reale**: parser-ul lui B, cele 15 reguli
> oficiale și scorul lui B (`max(0, 100 − Σ puncte)`, același cod ca CLI-ul care scrie CSV-urile), salvate în SQLite.
> `most_dangerous`, `first_fix_code` și `type` vin din B6 (motorul lui B); `network` este încă `null`.
> Compare (C5), notificările (C6), trace (C7), preferințele și scanarea live (C8) sunt reale; nu mai e nimic mock.
> Guardrail-ul folosește rețeaua **reală** a laptopului (Windows sau Linux). Raportul PDF (C9) este gata.
>
> **Pentru UI cu date complete:** porniți cu profilul `dev`. Dacă istoricul e gol, se încarcă două scanări
> demonstrative (60 → 100, 3 findings rezolvate).

## Reguli pentru client (D)

1. **Orice `POST`/`PUT`/`DELETE` pe `/api/**` trimite antetul `X-CyberQuest-Confirm: 1`.**
   Fără el: `403 CONFIRM_HEADER_REQUIRED`. (Protecție CSRF, nu confirmarea utilizatorului.)
2. Cererile vin de pe aceeași origine. În dezvoltare, Vite pe `localhost:5173` este permis doar cu
   profilul `dev` (vezi mai jos) sau prin proxy `/api` → `http://127.0.0.1:8080`.
3. Tot textul care vine din scanări (`hostname`, `title`, `evidence`, `file`...) este **nesigur**:
   se afișează doar ca text, fără `dangerouslySetInnerHTML`. Mock-ul are intenționat
   `"hostname": "<b>evil</b>"` ca să testați asta.
4. Câmpurile pot fi `null` (ex. `most_dangerous` și `first_fix_code` când scorul e 100).

## Formatul erorilor

Toate erorile, inclusiv 404 și refuzurile de securitate:

```json
{ "error_code": "PARSE_ERROR", "message_ro": "…", "message_en": "…" }
```

| HTTP | `error_code` | Când |
|---|---|---|
| 400 | `BAD_REQUEST` | JSON stricat, id nenumeric |
| 400 | `FILE_REQUIRED` | import sau analiză e-mail fără fișier |
| 400 | `INVALID_TARGET`, `IPV6_NOT_SUPPORTED`, `TOO_LARGE`, `CONFIRM_REQUIRED` | guardrail: cerere greșită |
| 400 | `SAME_SCAN`, `INVALID_CODE`, `INVALID_PREFERENCE` | validări |
| 403 | `PUBLIC_IP`, `RESERVED_IP`, `OUT_OF_SCOPE`, `NOT_TEAM_HOTSPOT` | guardrail: țintă nepermisă |
| 403 | `FORBIDDEN_HOST`, `FORBIDDEN_ORIGIN`, `CONFIRM_HEADER_REQUIRED` | filtrul localhost |
| 404 | `NOT_FOUND` | scanare sau rută inexistentă |
| 405 | `METHOD_NOT_ALLOWED` | |
| 409 | `SCAN_IN_PROGRESS` | o scanare live rulează deja |
| 409 | `SCAN_NOT_COMPLETE` | compare pe o scanare `running` sau `failed` |
| 413 | `FILE_TOO_LARGE` | fișier > 10 MB |
| 413 | `EML_TOO_LARGE` | e-mail (.eml) > 1 MB |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | |
| 422 | `PARSE_ERROR` | fișierul nu e nmap XML valid (ex. V7) |
| 422 | `EML_EMPTY`, `EML_INVALID` | e-mail gol / fișierul nu este un e-mail (fără antete valide, binar, > 200 de antete) |
| 500 | `INTERNAL_ERROR` | orice altceva, fără stack trace |
| 501 | `NOT_IMPLEMENTED` | endpoint care nu e gata încă |

Mesajele `message_ro` / `message_en` sunt gata de afișat utilizatorului.

## Endpoint-uri

### Autentificare locală (`/api/auth`)

Sesiune locală Spring (`JSESSIONID`, HttpOnly, SameSite=Strict). `POST` cere
`X-CyberQuest-Confirm: 1` și tokenul CSRF primit de la `GET /api/auth/session`.

`GET /api/auth/session` → `200`

```json
{
  "user": { "id": 1, "username": "demo", "email": "demo@example.com", "account_type": "family" },
  "csrf_token": "…"
}
```

Fără sesiune, `user` este `null` (tokenul CSRF este tot returnat).

`POST /api/auth/register` → `201`, corp:

```json
{ "username": "demo", "email": "demo@example.com", "password": "…", "account_type": "family" }
```

`account_type` este `family` sau `enterprise` (implicit `family` dacă lipsește).
Este doar preferința de experiență din interfață: **nu acordă roluri sau drepturi
suplimentare** și nu schimbă autorizarea API-urilor. Conturile existente primesc
`family` prin migrarea aditivă a coloanei.

`POST /api/auth/login` → `200` cu `{email, password}`. `POST /api/auth/logout` →
`204` și invalidează sesiunea. Toate răspunsurile de autentificare sunt
`Cache-Control: no-store`; erorile folosesc formatul comun.

### `GET /api/network/info`

```json
{ "interface_name": "Wi-Fi", "local_ip": "172.20.10.2", "subnet": "172.20.10.0/28",
  "gateway": "172.20.10.1", "ssid": "RSH-devspark", "is_team_hotspot": true,
  "expected_ssid": "RSH-devspark" }
```

Rețeaua **reală** a laptopului: `cyberquest.network.adapter=auto` (implicit) alege Windows
(`Get-NetRoute`/`Get-NetIPAddress` + `netsh wlan`) sau Linux (`ip -j` + `nmcli`) după sistem.
Orice câmp poate fi `null` dacă nu se poate afla (atunci guardrail-ul refuză scanarea live).
`mock` (192.168.1.0/24, RSH-devspark) se folosește doar în teste. Primul apel pe Windows poate dura ~3 s (PowerShell).

**Hotspot-ul echipei:** SSID-ul trebuie să fie **exact** `"RSH-" + cyberquest.team-name` (implicit `devspark`,
deci `RSH-devspark`); potrivirea ține cont de litere mari/mici și nu ignoră spațiile. `is_team_hotspot` spune
dacă rețeaua activă e hotspot-ul echipei, iar `expected_ssid` arată ce SSID se așteaptă (de afișat în UI când
`is_team_hotspot` e `false`). Numele echipei se schimbă cu `--cyberquest.team-name=<nume>` (doar litere, cifre,
`-`, `_`; maximum 28 de caractere; altfel aplicația nu pornește).

### `POST /api/scans/import`

`multipart/form-data`, câmpul `file`. Răspuns `201` cu scanarea (forma de la `GET /api/scans/{id}`).
Erori: `422 PARSE_ERROR` (XML stricat, gol, alt document decât `nmaprun`, DOCTYPE cu entități),
`413 FILE_TOO_LARGE`, `400 FILE_REQUIRED`. Un fișier refuzat nu se salvează; următorul import merge normal.

### `POST /api/scans/live`

Corp: `{ "target": "192.168.1.0/24", "confirm": true }`.
Răspuns `202`: `{ "scan_id": 1, "status": "running", "target": "192.168.1.0/24" }`.
UI-ul face apoi polling pe `GET /api/scans/{scan_id}` (de ex. la 2 s) până când `status` ≠ `running`.
Un /24 poate dura câteva minute (nmap TCP top 1000 + UDP pe 5 porturi, ~100 pachete/s).

- Refuzurile guardrail sunt imediate (400/403, vezi tabelul de erori) și nu creează nicio scanare.
- `409 SCAN_IN_PROGRESS`: o scanare live rulează deja (una singură odată).
- La final: `done` (cu findings, trace, notificări) sau `failed` cu `error`:
  `NMAP_NOT_FOUND` (executabilul nmap nu poate fi pornit fiindcă lipsește sau calea este greșită),
  `NMAP_PERMISSION` (acces raw refuzat: administrator/root, Npcap lipsă sau restricționat,
  inclusiv fallback-ul Nmap la `connect()` care este refuzat),
  `NMAP_FAILED` (alte erori de proces, timeout, stocare sau validare XML în runner),
  `PARSE_ERROR` (XML invalid în fluxul de import),
  un cod guardrail (ex. `NOT_TEAM_HOTSPOT` dacă laptopul a schimbat rețeaua între timp), `INTERRUPTED`
  (aplicația s-a oprit în timpul scanării), `INTERNAL_ERROR`.

Aceste erori de execuție sunt asincrone: cererea acceptată a răspuns deja `202`.
Se citesc din `GET /api/scans/{id}` cu `status: "failed"` și `error`, nu ca noi coduri
HTTP de refuz imediat. `NMAP_NOT_FOUND` cere instalarea Nmap sau configurarea
`cyberquest.nmap.binary` cu calea completă. Pe Windows, `NMAP_PERMISSION` cere Npcap
și pornirea aplicației dintr-un terminal de administrator. Opțiunile `-sS`/`-sU`
rămân neschimbate; aplicația nu acceptă automat un alt tip de scanare.
Clasificarea este acoperită de teste cu ieșiri de proces simulate și de un test
API care verifică păstrarea ambelor coduri în câmpul `error`.

Verificările guardrail, în ordine (primul refuz câștigă): IPv4 literal (fără nume de gazdă) →
nu e rezervată/publică → cel mult /24 → în subrețeaua activă și în allowlist → SSID exact `RSH-<nume echipă>`
(`RSH-devspark`; altfel `403 NOT_TEAM_HOTSPOT`) → `confirm: true`.

Allowlist: `cyberquest.scan.allowlist` (rețele IPv4 separate prin virgulă, ex. `192.168.1.0/25`). Gol (implicit) =
doar subrețeaua activă. Poate doar restrânge zona permisă; o intrare invalidă oprește pornirea aplicației.

### `GET /api/scans`

Cele mai noi primele:

```json
[ { "scan_id": 2, "file": "lab_after.xml", "network_score": 100,
    "created_at": "2026-11-07T12:00:00Z", "source": "import", "status": "done" } ]
```

`source`: `import` | `live`. `status`: `running` | `done` | `failed`.

### `GET /api/scans/{id}`

```json
{
  "scan_id": 1, "status": "done", "source": "import", "file": "lab_before.xml",
  "network": "192.168.1.0/24", "created_at": "…", "network_score": 60,
  "most_dangerous": { "ip": "192.168.1.1", "code": "TELNET_OPEN" },
  "first_fix_code": "TELNET_OPEN",
  "devices": [ { "ip": "…", "mac_masked": "AA:BB:CC:xx:xx:xx", "vendor": "…", "hostname": "…", "type": "router",
                 "ports": [ { "port": 80, "protocol": "tcp", "state": "open", "service": "http",
                              "product": "nginx", "version": "1.18", "title": "Admin Login", "tunnel": null } ] } ],
  "findings": [ { "ip": "192.168.1.1", "port": 23, "protocol": "tcp", "code": "TELNET_OPEN",
                  "severity": "high", "points": 20, "evidence_id": "TELNET_OPEN:11:192.168.1.1:3:tcp:23",
                  "evidence_line": null, "evidence": "state=open; service=telnet" } ]
}
```

- `severity`: `high` | `medium` | `low` | `info` (litere mici, ca în `findings.csv` din brief).
- Port: `version` = versiunea serviciului nmap, `title` = `http-title`, `tunnel` = ex. `ssl` (HTTPS).
- Ordinea e mereu aceeași: dispozitive după IP numeric; findings după IP, port, protocol, cod.
  Pentru lista „după risc” sortați în UI după `points`.
- `most_dangerous` și `first_fix_code` vin din backend, nu se calculează în UI. Sunt `null` când nu există
  niciun finding cu puncte (ex. doar `SSH_OPEN`). Regula este a motorului (B6, `engine/B6-POLICIES.md`):
  dispozitivul cu cele mai multe puncte pierdute, apoi severitatea; primul pas = finding-ul lui cel mai grav.
- `type` (B6): `router` | `printer` | `camera` | `phone` | `computer` | `unknown`. Este o presupunere
  explicabilă (servicii + hostname), nu o identificare sigură.
- `evidence_line`: linia din XML-ul original care susține finding-ul (vezi trace).

Răspunsul are și câmpul `error` după `status`: `null` dacă scanarea a reușit,
altfel un cod (`PARSE_ERROR`, `NMAP_FAILED`, `NMAP_NOT_FOUND`, `NMAP_PERMISSION`,
un cod guardrail, `INTERNAL_ERROR` sau `INTERRUPTED` – aplicația s-a oprit în timpul scanării).
Cât timp `status` este `running`, `devices` și `findings` sunt liste goale și `network_score` este `null`.

### `GET /api/scans/{id}/compare/{other}`

`id` = înainte, `other` = după.

```json
{ "before_scan_id": 1, "after_scan_id": 2, "score_before": 60, "score_after": 65, "score_delta": 5, "score_trend": "up",
  "devices_new": [ { "ip": "192.168.1.60", "hostname": null, "vendor": "HP", "mac_masked": "77:88:99:xx:xx:xx", "type": "printer" } ],
  "devices_gone": [],
  "devices_possible_change": [ { "ip": "…", "before": { "…": "…" }, "after": { "…": "…" } } ],
  "ports_opened": [ { "ip": "192.168.1.30", "port": 3389, "protocol": "tcp", "service": "ms-wbt-server" } ],
  "ports_closed": [ { "ip": "192.168.1.1", "port": 23, "protocol": "tcp", "service": "telnet" } ],
  "findings_resolved": [ { "ip": "192.168.1.1", "port": 23, "protocol": "tcp", "code": "TELNET_OPEN", "severity": "high", "points": 20 } ],
  "findings_new": [ { "ip": "192.168.1.30", "port": 3389, "protocol": "tcp", "code": "RDP_EXPOSED", "severity": "high", "points": 20 } ],
  "findings_unverified": [] }
```

- `score_trend`: `up` | `down` | `same` (`null` dacă lipsește un scor).
- `devices_possible_change`: același IP, dar hostname/vendor/MAC diferit (ambele valori prezente). Nu presupunem
  că e același dispozitiv. O valoare lipsă nu e o schimbare.
- Porturile (doar starea `open`) și findings rezolvate/noi se compară pentru dispozitivele prezente în ambele scanări.
  Findings pe un dispozitiv nou sunt în `findings_new`.
- `findings_unverified`: problemele unui dispozitiv **dispărut**. Nu le numim „rezolvate” (poate e doar oprit).
- Erori: `400 SAME_SCAN`, `404 NOT_FOUND`, `409 SCAN_NOT_COMPLETE` (o scanare `running` sau `failed`).

### `GET /api/scans/{id}/trace`

Scan Trace pentru Enterprise: cum s-a ajuns la rezultat, pas cu pas, și de unde din XML vine fiecare finding.

```json
{ "scan_id": 1, "status": "done", "file": "lab-small.xml",
  "steps": [
    { "step": "start",            "ts": "…", "detail": { "source": "import", "file": "lab-small.xml" } },
    { "step": "xml_read",         "ts": "…", "detail": { "bytes": 1367, "hosts": 2, "open_ports": 4 } },
    { "step": "rules",            "ts": "…", "detail": { "rules": 15, "findings": 4, "codes": ["…"], "located_in_xml": 4 } },
    { "step": "score",            "ts": "…", "detail": { "formula": "max(0, 100 - sum(points))", "points": 40, "network_score": 60 } },
    { "step": "history_compared", "ts": "…", "detail": { "previous_scan_id": null } },
    { "step": "report",           "ts": "…", "detail": { "stored": true, "most_dangerous_ip": "192.168.1.1", "first_fix_code": "TELNET_OPEN" } } ],
  "findings": [
    { "evidence_id": "TELNET_OPEN:…", "code": "TELNET_OPEN", "ip": "192.168.1.1", "port": 23, "protocol": "tcp",
      "evidence_line": 11, "xml_excerpt": "<port protocol=\"tcp\" portid=\"23\">…", "evidence": "state=open; service=telnet" } ] }
```

- Pentru o comparație, `history_compared.detail` are și `score_delta`, `findings_resolved`, `findings_new`, `devices_new`.
- `xml_excerpt` este linia din fișier: **text nesigur**, se afișează doar ca text.
- `evidence_line` e `null` doar dacă linia nu poate fi găsită; o scanare live eșuată are doar etapa `start`.
- Scanările încărcate cu profilul `dev` (date demo) nu au trace.

### `GET /api/findings/{code}/explanation?lang=ro|en`

Din `content/explanations.json` (E). Dacă textul lipsește: `"fallback": true` cu un text generic.

```json
{ "code": "TELNET_OPEN", "lang": "ro", "title": "…", "explanation": "…",
  "steps": ["…"], "references": ["…"], "fallback": false }
```

### `GET /api/notifications[?unread_only=true]` · `POST /api/notifications/{id}/read` → `204`

Cele mai noi primele. Generate automat după fiecare import.

```json
[ { "id": 2, "scan_id": 1, "event_type": "HIGH_FINDING", "subject_key": "192.168.1.1|TELNET_OPEN|23|tcp",
    "severity": "high", "category": "risk", "read": false, "created_at": "…",
    "message_ro": "Risc mare pe 192.168.1.1: Serviciu Telnet accesibil (port 23/tcp).",
    "message_en": "High risk on 192.168.1.1: Telnet service accessible (port 23/tcp)." } ]
```

| `event_type` | `category` | `subject_key` | Când |
|---|---|---|---|
| `SCORE_BELOW_THRESHOLD` | `score` | `score` | scorul scanării e sub pragul **curent** din preferințe |
| `HIGH_FINDING` | `risk` | `ip\|cod\|port\|protocol` | un finding `high` |
| `NEW_DEVICE` | `inventory` | `ip` | față de scanarea anterioară comparabilă |
| `NEW_PORT` | `inventory` | `ip\|port\|protocol` | față de scanarea anterioară comparabilă |
| `FINDING_RESOLVED` | `progress` | `ip\|cod\|port\|protocol` | față de scanarea anterioară comparabilă |

- Scanarea anterioară comparabilă = cea mai recentă scanare reușită, din aceeași rețea și cu cel puțin un IP comun.
  Două fișiere fără legătură nu se compară (altfel ar apărea zeci de „dispozitiv nou” false).
- Aceeași scanare nu produce niciodată notificări duble.
- Schimbarea pragului se vede imediat (filtrul se aplică la citire).
- `POST …/read` pe un id inexistent: `404 NOT_FOUND`.

### `GET /api/preferences` · `PUT /api/preferences`

Salvate în SQLite; rămân după repornire și după `DELETE /api/history`.

```json
{ "notification_threshold": 70, "mode": "family", "language": "ro" }
```

`PUT` acceptă câmpuri parțiale. `notification_threshold`: 0–100. `mode`: `family` | `enterprise`. `language`: `ro` | `en`.

### `DELETE /api/history?confirm=true` → `204` (șterge tot istoricul din SQLite)

Fără `confirm=true`: `400 CONFIRM_REQUIRED`.

### `GET /api/reports/{id}[?lang=ro|en]` → PDF (C9)

Raportul Enterprise local (OpenPDF, fără serviciu extern), descărcat ca fișier
`cyberquest-scan-{id}-{lang}.pdf`. Fără `lang` se folosește limba din preferințe. Pentru UI: un link/buton
de descărcare către acest URL (nu e JSON).

- Conținutul vine din `content/report.json` (E8): cele **6 secțiuni în ordine fixă**, într-o singură limbă,
  plus **avertismentul NIS2 obligatoriu**, într-o casetă vizibilă, mereu prezent.
- Date doar din scanarea selectată: valorile lipsă apar ca „nu se poate determina” sau „—”, niciodată
  inventate; un scor `0` rămâne `0`. Findings, severități, puncte și prioritatea sunt exact cele salvate.
- Scanare `running`/`failed`: raportul se generează totuși, cu toate secțiunile în starea „gol”, fără scor,
  și cu avertismentul.
- Textul din fișierul nmap (servicii, dovezi) e scris doar ca text; fontul DejaVuSans e inclus (diacritice).
- Erori: `404 NOT_FOUND`, `400 INVALID_LANGUAGE`.

### `POST /api/ask` (E6)

Deterministic scan-grounded answers; see [ASK-E6.md](ASK-E6.md) for the contract,
supported question grammar, evidence format, verification and authorization handoff.
Accepts `scan_id` (alias `scanId`), `question`, `language` (`ro` or `en`),
and optional `device_id` (alias `deviceId`, selecting an exact device IP).
Returns `answer`, `grounded`, `evidence`, `scan_id`.
Requires the existing confirmation header plus a trusted authenticated Principal
and scan ownership authorization. Without C's authentication/ACL integration,
requests fail closed with 401 or 503; localhost access is not authorization.

### `POST /api/assistant/ask` (FR-12, asistentul din pagina Agent)

Corp: `{"scan_id": 3, "question": "E sigur portul 9100?", "language": "ro"}` (`scanId` acceptat ca alias).
Răspuns `200`: `{"answer": "...", "source": "llm" | "fallback", "grounded": true, "scan_id": 3}`.

- `source: "llm"`: răspuns Claude care a trecut verificarea: fiecare IP, port și cod de finding menționat
  apare în dovezile scanării; un cod din întrebare nu devine automat dovadă. Orice CVE sau număr de
  telefon respinge răspunsul.
- `source: "fallback"`: răspuns din reguli interne (cheie lipsă, `cyberquest.assistant.enabled=false`,
  eroare de rețea, timeout, refuz, răspuns trunchiat sau verificare picată).
- `grounded: false` doar când scanarea nu poate răspunde („Scanarea nu arată informații despre asta.”).
- Contextul trimis este limitat la 64 de dispozitive, 32 de porturi pe dispozitiv și 128 de findings;
  când datele sunt trunchiate, acest lucru este explicit în dovezi și absența unei intrări nu dovedește
  că portul este închis sau că dispozitivul este sigur.
- Erori: `400 INVALID_ASSISTANT_REQUEST` (scan_id lipsă, întrebare goală sau peste 500 de caractere, limbă
  alta decât ro/en), `404 NOT_FOUND` (scanare inexistentă), `409 SCAN_NOT_READY` (scanare nefinalizată),
  `429 ASSISTANT_RATE_LIMIT` (peste 20 de întrebări pe minut; `cyberquest.assistant.rate-limit-per-minute`).
- Acces ca la `/api/scans/{id}`: doar localhost și antetul `X-CyberQuest-Confirm` la POST.
- Findings, severitățile și scorul nu sunt produse și nici modificate de LLM. Conversația nu se stochează;
  în log și în mecanismul existent de audit apar doar `scan_id`, sursa și durata. Ștergerea istoricului
  golește și conversația din interfață și auditul asociat scanărilor.

### `POST /api/eml/analyze` (C12, P3 – bonus)

Analiza locală a unui e-mail salvat (`.eml`) cu motorul B11 (`engine`, pachetul `ro.cyberquest.engine.eml`).
`multipart/form-data`, câmpul `file`, cu antetul `X-CyberQuest-Confirm: 1` (ca orice `POST`). Răspuns `200`.

**Rezultatul este un set de indicii, nu un verdict.** Nu există câmp „este phishing” și nici scor de risc.
Funcția nu atinge scanările, scorul rețelei, notificările sau CSV-urile.

```json
{
  "clues": [
    { "code": "ATTACHMENT_RISKY_TYPE", "strength": "high", "evidence": "factura.pdf.exe",
      "explanation_ro": "Atașamentul are un tip de fișier care poate rula cod …", "explanation_en": "The attachment …" },
    { "code": "LINK_DISPLAY_MISMATCH", "strength": "high",
      "evidence": "example-bank[.]test → login[.]example[.]invalid", "explanation_ro": "…", "explanation_en": "…" },
    { "code": "FROM_REPLYTO_MISMATCH", "strength": "medium",
      "evidence": "From: example-bank[.]test; Reply-To: example[.]invalid", "explanation_ro": "…", "explanation_en": "…" },
    { "code": "PRESSURE_LANGUAGE", "strength": "medium", "evidence": "contul tău va fi blocat",
      "explanation_ro": "…", "explanation_en": "…" },
    { "code": "SPF_FAIL", "strength": "medium", "evidence": "spf=fail", "explanation_ro": "…", "explanation_en": "…" },
    { "code": "LINK_NON_HTTPS", "strength": "low", "evidence": "hxxp://192[.]0[.]2[.]15",
      "explanation_ro": "…", "explanation_en": "…" }
  ],
  "headers": { "from": "s***@example-bank.test", "reply_to": "r***@example.invalid",
               "return_path": "b***@bulk.example.net", "subject": "Urgent: contul tău va fi blocat",
               "date": "Mon, 2 Nov 2026 10:00:00 +0000", "received_hops": 1 },
  "links": [ { "display_domain": "example-bank[.]test", "target_domain_defanged": "login[.]example[.]invalid", "mismatch": true },
             { "display_domain": null, "target_domain_defanged": "192[.]0[.]2[.]15", "mismatch": false } ],
  "attachments": [ { "filename_sanitized": "factura.pdf.exe", "declared_type": "application/octet-stream", "size": 17 } ],
  "authentication": { "spf": "fail", "dkim": "none", "dmarc": "fail" },
  "limitations": [
    { "ro": "Rezultatul este un set de indicii, nu un verdict: …", "en": "The result is a set of clues, not a verdict: …" },
    { "ro": "Antetele unui e-mail … pot fi falsificate …", "en": "E-mail headers … can be forged …" },
    { "ro": "Nu s-a deschis niciun link, … și nu s-a analizat conținutul atașamentelor.", "en": "No link was opened, …" },
    { "ro": "Lipsa unui indiciu nu înseamnă că mesajul este sigur.", "en": "The absence of a clue does not mean the message is safe." }
  ]
}
```

- `clues`: ordonate după `strength` (`high` → `medium` → `low`), apoi `code`, apoi `evidence`. Coduri:
  `FROM_REPLYTO_MISMATCH`, `FROM_RETURNPATH_MISMATCH`, `SPF_FAIL`, `DKIM_FAIL`, `DMARC_FAIL` (doar dacă antetul
  spune explicit `fail`), `LINK_DISPLAY_MISMATCH`, `LINK_IP_ADDRESS`, `LINK_SHORTENER`, `LINK_NON_HTTPS`,
  `PRESSURE_LANGUAGE` (evidența este expresia din lista fixă, nu textul mesajului), `ATTACHMENT_RISKY_TYPE`,
  `NO_AUTH_INFO` (informativ). Cel mult 10 indicii de același tip.
- `authentication.*`: `pass` | `fail` | `softfail` | `neutral` | `none` | `error` | `unknown` |
  `signed_unverified` (există `DKIM-Signature`, dar fără rezultat) | `not_available` (mesajul nu are informații).
  Sunt valorile scrise de serverele de e-mail în antete; aplicația nu verifică nimic (nu face DNS).
- `limitations`: mereu cele 4 de mai sus, plus, la nevoie: prea multe părți MIME (> 50), multipart imbricat
  pe mai mult de 5 niveluri, prea multe linkuri (> 100), prea multe antete într-o parte, text nedecodabil,
  semnătură DKIM neverificată.
- Fără corpul mesajului, fără URL-uri complete (doar domenii „defanged”, `[.]`; în `subject`, un URL devine
  `hxxps://domeniu[.]tld`), fără adrese complete (`a***@domeniu`). Linkurile nu se deschid. Atașamentele nu se
  decodează și nu se salvează: doar nume curățat, tip declarat și `size` (aproximativ, în octeți, calculat fără decodare).
- Tot textul (subiect, nume de fișier, evidențe) este **nesigur**: se afișează doar ca text.
- `display_domain` este `null` când textul linkului nu arată un domeniu („Click aici”) sau linkul vine din text simplu.
- Erori: `413 EML_TOO_LARGE` (> 1 MB), `422 EML_EMPTY`, `422 EML_INVALID`, `400 FILE_REQUIRED`.
- Audit: fiecare analiză reușită scrie un rând în `eml_audit_events` (pasul `EML_ANALYZED`, `ts`, detalii
  `{size_bytes, sha256, clues}`). E-mailul și adresele nu se salvează. `DELETE /api/history` golește și această tabelă.

## Pornire

```bash
./mvnw -q test                                   # toate testele
./mvnw -q -DskipTests install                    # construiește app/target/cyberquest.jar
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar
# cu Vite pe 5173:
java -Dfile.encoding=UTF-8 -jar app/target/cyberquest.jar --spring.profiles.active=dev   # + date demo
```

Verificare offline a guardrail-ului (verificarea live nr. 4):

```bash
java -cp engine/target/classes com.cyberquest.engine.CyberQuestCli guard-check 8.8.8.8 --subnet 192.168.1.0/24 --ssid RSH-devspark --confirm
java -cp engine/target/classes com.cyberquest.engine.CyberQuestCli guard-check 10.0.0.0/24 --subnet 192.168.1.0/24 --ssid RSH-devspark --confirm
# --team <nume> schimbă echipa (implicit devspark: hotspot-ul acceptat este RSH-devspark)
# Coduri de ieșire: 0 = permis, 2 = refuzat, 1 = utilizare greșită. Pe Windows: java "-Dfile.encoding=UTF-8" ...
```
