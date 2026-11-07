# E7: optional Phishing Trap content

This is a standalone educational mini-game. There is no Phishing Trap component,
backend loader, or API contract in the repository at implementation time.
Only content and validation are supplied; P0/P1 code paths remain unchanged.

## Scenarios and schema

content/phishing.json is an object keyed by four stable scenario IDs.
The object key IS the scenario ID; do not generate IDs from translated text.

| ID | category | is_phishing | correct_answer | Teaching focus |
| --- | --- | --- | --- | --- |
| BANK_PHISHING | bank_security | true | suspicious | Time pressure, password/code requests, mismatched displayed/destination links |
| PARCEL_PHISHING | parcel_payment | true | suspicious | Unexpected small fee, missing order details, deadline and card request |
| PASSWORD_PHISHING | account_verification | true | suspicious | Loss-of-projects threat, secret requests, avoiding the known app |
| LEGITIMATE_EMAIL | routine_notification | false | safe | Routine reminder with no secrets, payment, attachments or link; independent checking |

Shared metadata: category, is_phishing, correct_answer.
Translations: ro and en, each containing:
- sender_name and sender_email: fictional sender display name and address.
- subject and body: plain-text email; body uses newline characters.
- link_text and link_url: displayed text and fictional destination. Both are null
  on the legitimate reminder. The bank scenario intentionally displays a different
  reserved domain from the actual destination.
- question: localized safe-or-suspicious question.
- options: two id/text objects, with stable IDs safe and suspicious in both languages.
- explanation: why the message is suspicious or lacks evidence of malicious intent.
- clues: concrete observations to reveal after classification.
- feedback: an object with separate correct and incorrect strings.

The legitimate classification is exercise ground truth for a fictional routine
message. It is not a guarantee that a real-world message is safe. Familiar sender
names/addresses and the absence of a link are not authentication evidence.

No network scan ID, detection code, score, attachment, form or executable is
present. All fictional sender domains and link destinations end in .invalid.
These are scenario props, not official contact details or installation links.
Names are invented for this exercise and are not intended to represent real
banks, couriers, authentication services or libraries.

## Suggested React interaction (no UI implemented)

1. Open Phishing Trap independently of scanning; no scan must be selected.
2. Choose a scenario ID and the user's ro/en language.
3. Display a clear localized banner:
   RO: "Exercițiu: mesaj fictiv. Linkurile nu se deschid."
   EN: "Practice: fictional message. Links do not open."
4. Display sender, address, subject, and body as escaped plain text. Use
   white-space: pre-wrap for newlines, never dangerouslySetInnerHTML.
5. Display link_text as an inert training prop, not an anchor. Offer an
   "inspect destination" control that reveals link_url as plain text, so keyboard,
   touch and mouse users can compare addresses without navigating.
6. Display question and the two options. Compare the selected option ID with
   correct_answer, then show the appropriate feedback.correct/feedback.incorrect.
7. Reveal explanation and clues, with retry/next controls. Display a learning
   result, never a claim that the user's device or account is compromised.

Do not create clickable links, load destinations, submit credentials, send mail,
or add attachments. The phishing email text simulates harmful instructions only;
the game never performs them. In a backend-served quiz, keep classification keys
and after-answer material server-side until evaluation. A static local quiz may
contain inspectable answers and must not be treated as trusted achievement proof.

## Score and educational XP separation

The feature does not change official network scoring, scan results or findings.
It never calls Nmap, the detection engine, POST /api/ask or a scan-mutation API.

Existing missions use 20 educational XP each. A future optional integration may
award 20 learning XP for the first successful completion of a scenario, using a
separate educational progress store. That is a suggested integration, not an
implemented reward in this file. Keep award receipts keyed by learner, stable
scenario ID and an explicitly chosen content release; prevent repeat rewards.
Do not convert XP or classification results into network-score points or findings.
No scan remediation is established by completing a phishing exercise.

## Validation

From the repository root:

```powershell
python cyberquest/scripts/validate_phishing.py --self-test
```

Requires Python 3 and only its standard library. Paths resolve relative to the
script; --content can select another candidate file. No network access occurs.

The script checks strict UTF-8 JSON and duplicate keys, exactly four stable IDs,
three phishing and one legitimate scenario, both translations, unique option IDs,
classification consistency, both feedback outcomes and multiple clues.
It validates reserved-domain email addresses and URLs throughout every text field,
rejects active domains/IP URLs/unsupported URL schemes, HTML, forms, unreviewed
sender identities and a list of common accidental real-brand substitutions.
It also rejects scan/scoring fields through the fixed schema.

The identity allowlist and common-brand check supplement editorial review.
No finite automatic check can prove that every possible phrase is unrelated to
every real organization; the actual scenario names and text were also reviewed.
Domain checks do not perform DNS lookups.

Executed result: all content checks passed, and all 21 rejection self-tests passed.
The self-tests include missing scenarios/languages/feedback, wrong classifications,
active emails/URLs (including embedded text), IP URLs, executable URL schemes,
real-brand substitutions, HTML forms, invalid options, score-field additions,
malformed/duplicate-key JSON and invalid UTF-8. Self-tests mutate copies in memory
and do not change the content files.
