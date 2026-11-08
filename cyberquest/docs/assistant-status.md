# Starea implementării FR-12

Implementarea de bază exista deja în lucru: endpointul `/api/assistant/ask`, providerul Anthropic,
fallback-ul, componenta Agent și traducerile. Continuarea a corectat verificarea dovezilor,
confidențialitatea, răspunsurile fallback și izolarea conversației pe scanare.

## Rezultatul continuării

- Răspunsurile AI cu porturi, IP-uri sau coduri de finding care nu apar în dovezi sunt respinse,
  inclusiv liste de porturi și adrese IPv6. Un cod aflat numai în întrebare nu autorizează răspunsul AI.
- Erorile providerului, timeout-ul, cheia lipsă sau dezactivarea AI duc la fallback. Cheia nu este
  inclusă în excepții; un răspuns care o reproduce este respins. Reprezentările de diagnostic ale
  cererii și răspunsului omit întrebarea și dovezile, inclusiv în logurile Spring DEBUG.
- MAC-urile din câmpuri de text și întrebare sunt eliminate înaintea trimiterii. Datele nesigure
  rămân delimitate, curățate și limitate. Contextul incomplet este marcat explicit.
- Comparația folosește o scanare anterioară din aceeași rețea, cu un IP comun. Findings-urile
  dispozitivelor dispărute rămân neverificate, nu sunt declarate rezolvate.
- Primul pas urmează dispozitivul prioritar calculat de motor. Întrebările IP+port se limitează la
  dispozitivul cerut, iar constatările informative nu sunt transformate în verdicte de nesiguranță.
- Auditul existent păstrează numai ID-ul scanării, sursa și durata. Ștergerea istoricului elimină auditul.
- Chat-ul se golește la schimbarea scanării și ștergerea istoricului. Cererile active sunt anulate,
  iar răspunsurile întârziate sunt ignorate. Mesajele rămân numai în memorie și se afișează ca text.

## Verificări

| Suită | Total JUnit/Vitest | Trecute | Omise | Eșecuri/erori |
| --- | ---: | ---: | ---: | ---: |
| engine | 142 | 141 | 1 | 0 |
| app | 341 | 341 | 0 | 0 |
| agent | 23 | 23 | 0 | 0 |
| frontend | 156 | 156 | 0 | 0 |

Cele 90 de teste pentru asistent din `app` sunt incluse în cele 341: Anthropic 9, API 5,
service 22, context 4, fallback 33, grounding 17. Frontend-ul include 11 teste AssistantChat.
Build-ul TypeScript/Vite a trecut. Resursele frontend generate au fost actualizate pentru JAR.

Pachetul executabil final este `app/target/cyberquest.jar`; copia alternativă este
`app/target/cyberquest-assistant.jar`. Manifestul executabil, clasele asistentului și promptul
au fost verificate, iar toate resursele frontend din JAR corespund build-ului Vite prin SHA256.
Redenumirea JAR-ului existent a fost refuzată în pasul standard de repackage. Împachetarea a fost
finalizată offline cu un POM temporar și classifier separat, apoi executabilul a fost copiat peste
artefactul generat. Nu au fost modificate POM-urile sursă, permisiunile sau procesele existente.

Comanda Java a folosit numai cache-ul Maven existent, fără descărcări sau instalări:

```powershell
.\mvnw.cmd -o '-Dmaven.repo.local=C:\Users\Bianca\.m2\repository' `
  '-Dcyberquest.pairing.key-file=C:\Users\Bianca\SmartHack\smarthack-devspark\cyberquest\app\target\assistant-tests\pairing.key' package
```

Fișierul temporar de pairing a fost necesar deoarece fișierul local existent nu este accesibil
procesului de test. Datele locale existente nu au fost modificate.

Pe Node 26, testele frontend au folosit temporar `NODE_OPTIONS=--no-experimental-webstorage`,
ca jsdom să furnizeze propriul `localStorage`. Configurația proiectului nu a fost schimbată.

Limitări verificate:

- Un test engine este omis deoarece lipsesc fixture-urile oficiale V1–V7.
- Două teste Playwright nu au putut porni browserul Edge configurat; nu a fost instalat un browser.
- Apelul Anthropic cu o cheie reală nu a fost executat. Testele folosesc provideri falși și HTTP local.
- Gitleaks 8.30.1, cu rezultate redactate: 4 alerte existente în HEAD, aceleași 4 în sursele curente,
  0 alerte noi. Fișierele existente semnalate: `agent/src/test/java/ro/cyberquest/agent/AgentTest.java`
  (două alerte), `frontend/src/contexts/MissionProgressContext.tsx` și
  `frontend/src/lib/phishingAwareness/storage.ts`.

## Fișiere modificate în această continuare

Toate căile sunt relative la `cyberquest/`. Lista include și acest raport:

```text
README.md
docs/api.md
docs/technical-summary.md
docs/assistant-status.md
app/src/main/java/ro/cyberquest/app/assistant/AnthropicProvider.java
app/src/main/java/ro/cyberquest/app/assistant/AssistantProvider.java
app/src/main/java/ro/cyberquest/app/assistant/AssistantRequest.java
app/src/main/java/ro/cyberquest/app/assistant/AssistantResponse.java
app/src/main/java/ro/cyberquest/app/assistant/AssistantService.java
app/src/main/java/ro/cyberquest/app/assistant/EvidenceContext.java
app/src/main/java/ro/cyberquest/app/assistant/FallbackProvider.java
app/src/main/java/ro/cyberquest/app/assistant/GroundingCheck.java
app/src/main/resources/assistant/system-prompt.txt
app/src/test/java/ro/cyberquest/app/assistant/AnthropicProviderTest.java
app/src/test/java/ro/cyberquest/app/assistant/AssistantApiTest.java
app/src/test/java/ro/cyberquest/app/assistant/AssistantServiceTest.java
app/src/test/java/ro/cyberquest/app/assistant/EvidenceContextTest.java
app/src/test/java/ro/cyberquest/app/assistant/FallbackProviderTest.java
app/src/test/java/ro/cyberquest/app/assistant/GroundingCheckTest.java
frontend/src/components/assistant/AssistantChat.tsx
frontend/src/components/assistant/AssistantChat.test.tsx
frontend/src/services/assistantService.ts
frontend/src/services/scanService.ts
```

Fișierele deja prezente pentru controller, configurare, integrarea paginii și traduceri au fost păstrate.
Au fost regenerate numai artefacte ignorate de Git: build-uri, rapoarte de test și resurse statice.
Nu s-au făcut commit, push, add sau rebase; nu s-a instalat nimic și nu s-a executat nicio scanare de rețea.
Findings-urile, severitățile, scorurile, CSV-urile și ScopeGuard nu au fost modificate.

## Cheia API

Cheia va fi setată de utilizator numai în terminalul din care pornește backend-ul.
Instrucțiunile cu prompt ascuns și pornirea fără AI sunt în [README](../README.md#ai-assistant-fr-12).
Fără cheie, fallback-ul funcționează offline.

Forma cererii Anthropic a fost verificată în documentația oficială:
[Messages API](https://platform.claude.com/docs/en/api/messages/create) și
[server-side fallback](https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback).
