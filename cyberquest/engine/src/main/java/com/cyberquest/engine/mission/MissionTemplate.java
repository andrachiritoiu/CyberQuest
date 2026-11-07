package com.cyberquest.engine.mission;

import java.util.Map;

/**
 * Immutable, versioned server-side content supplied by Person E. Never serialize
 * this type to clients: translations contain answer keys and reviewed feedback.
 * approved is the caller's review assertion, not proof of provenance; the backend
 * must load content from a trusted reviewed source. No production templates exist.
 */
public record MissionTemplate(String findingCode, String version, String difficulty,
                              int xp, boolean approved, Map<String, Translation> translations) {
    public MissionTemplate {
        translations = Map.copyOf(translations);
    }

    public record Translation(Mission.Lesson lesson, String correctOptionId,
                              String correctFeedback, String incorrectFeedback) { }
}
