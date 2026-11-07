package com.cyberquest.engine;

/**
 * An analysis finding supplied by a future analyzer. This record defines no
 * detection rules, severity vocabulary, or relationship between severity and
 * points. Unknown or inapplicable reference fields may be {@code null}.
 *
 * @param code finding identifier agreed by the team
 * @param port associated port number, or null for a device-level finding
 * @param protocol associated transport protocol, if applicable
 * @param severity severity label supplied by the analyzer
 * @param points points supplied by the analyzer; no scoring formula is applied
 * @param evidenceId identifier linking the finding to supporting evidence
 * @param evidence supporting evidence text
 */
public record Finding(
        String code,
        Integer port,
        String protocol,
        String severity,
        int points,
        String evidenceId,
        String evidence) {
}
