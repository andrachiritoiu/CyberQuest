package com.cyberquest.engine.mission;

import com.cyberquest.engine.analysis.OfficialDetectionRules;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/** Validates reviewed content. Exactly one explicitly selected version per code. */
public final class MissionCatalog {
    private final Map<String, MissionTemplate> templates;

    public MissionCatalog(List<MissionTemplate> templates) {
        Map<String, MissionTemplate> selected = new HashMap<>();
        for (MissionTemplate template : List.copyOf(templates)) {
            validate(template);
            if (selected.putIfAbsent(template.findingCode(), template) != null) {
                throw new IllegalArgumentException("Select exactly one template version per finding code.");
            }
        }
        this.templates = Map.copyOf(selected);
    }

    public Optional<MissionTemplate> find(String findingCode) {
        return findingCode == null ? Optional.empty() : Optional.ofNullable(templates.get(findingCode));
    }

    private static void validate(MissionTemplate template) {
        if (!template.approved()) {
            throw new IllegalArgumentException("Unapproved educational template.");
        }
        text(template.findingCode());
        OfficialDetectionRules.valueOf(template.findingCode());
        text(template.version());
        text(template.difficulty());
        if (template.xp() < 0 || template.translations().isEmpty()) {
            throw new IllegalArgumentException("Nonnegative configured XP and reviewed content are required.");
        }
        Set<String> sharedIds = null;
        String sharedAnswer = null;
        for (var entry : template.translations().entrySet().stream().sorted(Map.Entry.comparingByKey()).toList()) {
            if (!Set.of("ro", "en").contains(entry.getKey())) {
                throw new IllegalArgumentException("Supported content languages are ro and en.");
            }
            var translation = entry.getValue();
            var lesson = translation.lesson();
            if (lesson == null || lesson.steps().isEmpty() || lesson.steps().size() > 5 || lesson.options().size() != 3) {
                throw new IllegalArgumentException("A lesson needs 1–5 steps and exactly three options.");
            }
            text(lesson.title());
            text(lesson.explanation());
            text(lesson.question());
            lesson.steps().forEach(MissionCatalog::text);
            Set<String> ids = new HashSet<>();
            for (var option : lesson.options()) {
                text(option.id());
                text(option.text());
                if (!ids.add(option.id())) {
                    throw new IllegalArgumentException("Quiz option IDs must be unique.");
                }
            }
            text(translation.correctOptionId());
            text(translation.correctFeedback());
            text(translation.incorrectFeedback());
            if (!ids.contains(translation.correctOptionId())) {
                throw new IllegalArgumentException("Correct option must reference an existing option ID.");
            }
            if (sharedIds != null && (!sharedIds.equals(ids) || !sharedAnswer.equals(translation.correctOptionId()))) {
                throw new IllegalArgumentException("Translations must share option IDs and the correct answer ID.");
            }
            sharedIds = ids;
            sharedAnswer = translation.correctOptionId();
        }
    }

    static void text(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Required reviewed text or identity is missing.");
        }
    }
}
