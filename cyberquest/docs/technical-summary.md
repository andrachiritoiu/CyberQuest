# Technical summary

## LLM use

- **Where:** only the optional assistant on the Agent page (FR-12, `POST /api/assistant/ask`), through the
  Claude Messages API (model `claude-opus-5-5`, configurable). The API key comes only from the
  `ANTHROPIC_API_KEY` environment variable.
- **What it cannot do:** findings, severities, network scores and `findings.csv` / `scores.csv` are produced by
  CyberQuest's deterministic rules without any LLM, identically on every run. The LLM only reads them.
- **Grounding and privacy:** the LLM receives the minimum scan evidence (no MAC addresses; hostnames, banners and
  titles as untrusted, sanitized data). Answers mentioning an IP, port or finding code outside the scan, a CVE or a
  phone number are rejected and replaced by built-in text.
- **Fallback:** without a key, offline, on errors or timeouts, the assistant answers from built-in RO/EN text; the
  UI shows whether an answer came from AI or from the built-in rules.
- **Storage:** chat messages stay in browser memory and clear when the selected scan changes or history is
  deleted. The existing audit repository records only scan ID, answer source and duration, never the question,
  response text, API key or scan contents.
