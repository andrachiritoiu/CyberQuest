# Family quiz content

Run from the repository root, using Python 3 (standard library only):

```powershell
python cyberquest/scripts/validate_missions.py --self-test
```

The validator resolves file paths relative to itself, so it also works from other
working directories. Optional --missions and --rules paths support local checks.
It fails on invalid JSON, duplicate keys, missing/extra engine codes, incomplete
translations, invalid options/answer keys, missing feedback, inconsistent XP,
or changed field shapes. It also checks repeated questions/options and that the
correct answer is not always the longest. The self-test mutates valid content in
memory to check rejection behavior; it does not edit repository files.
Editorial review is still required for technical accuracy and language quality.

## Preserved content contract

The root is keyed by detection code. Each entry has mode, priority, xp, ro and en.
Each language has title, question, options (three id/text objects), correct_answer
(one option ID), and feedback (a string). The six requested priority missions are
high priority; the others remain normal. All missions retain 20 XP.
Titles, answer IDs and correct-answer IDs are preserved.

Feedback is deliberately outcome-neutral. Show the same reviewed explanation
after either a correct or incorrect choice; the UI/evaluator can separately
indicate whether the selected answer was right. This avoids praising a wrong
choice and preserves the existing string field rather than replacing it with
an object. Incorrect choices are addressed in the explanation and the learner
gets a practical next step.

## Integration handoff for C/D

The repository has engine MissionTemplate, MissionCatalog, MissionEngine and
MissionEvaluator classes, but no production missions.json loader, mission API,
or React source/consumer was found during this review.

A backend adapter must construct trusted MissionTemplate objects:
- JSON key -> findingCode; xp -> xp.
- ro/en title, question and options -> each Mission.Lesson.
- Explanation and 1-5 steps -> content/explanations.json for the same code/language.
- correct_answer -> correctOptionId.
- feedback -> both correctFeedback and incorrectFeedback.
- Supply an explicitly selected content version, difficulty and approval state;
  these are not currently part of the JSON schema and must not be guessed from
  priority or scan severity.

Keep answer keys and reviewed feedback server-side until evaluation. Send the
public Mission lesson payload to the client, and accept a selected option ID
for a trusted server-resolved mission. The existing engine evaluator reports
learning completion; it does not award XP or mark a finding fixed. C/D must
implement progress storage and prevention of repeated XP awards separately.
