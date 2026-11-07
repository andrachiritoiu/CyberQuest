package com.cyberquest.engine.mission;

import com.cyberquest.engine.Finding;
import java.util.List;

/**
 * Proposed mission payload, separate from existing scan contracts. Contains an
 * actual input finding and public lesson content, never a template or answer key.
 * XP is configured educational metadata, not a security score or an awarded total.
 */
public record Mission(String id, String scanId, String file, String deviceIp, Finding finding,
                      String templateVersion, String room, String difficulty, int xp,
                      String language, Lesson lesson) {
    /** Stable option IDs are shared across reviewed translations. */
    public record Option(String id, String text) { }

    /** Public lesson content only; no correct-option or feedback fields. */
    public record Lesson(String title, String explanation, List<String> steps,
                         String question, List<Option> options) {
        public Lesson {
            steps = List.copyOf(steps);
            options = List.copyOf(options);
        }
    }
}
