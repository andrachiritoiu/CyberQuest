package com.cyberquest.engine.mission;

import java.util.Objects;

/** Stateless server-side answer evaluation. Never resolves findings or awards XP. */
public final class MissionEvaluator {
    public record Evaluation(boolean learningCompleted, String feedback) { }
    private final MissionCatalog catalog;

    public MissionEvaluator(MissionCatalog catalog) {
        this.catalog = Objects.requireNonNull(catalog);
    }

    /** Backend must resolve the trusted mission by ID, never accept a client-built mission. */
    public Evaluation evaluate(Mission mission, String selectedOptionId) {
        var template = catalog.find(mission.finding().code())
                .orElseThrow(() -> new IllegalArgumentException("Mission template is unavailable."));
        if (!template.version().equals(mission.templateVersion())) {
            throw new IllegalArgumentException("Mission template version is no longer selected.");
        }
        var translation = template.translations().get(mission.language());
        if (translation == null) {
            throw new IllegalArgumentException("Reviewed translation is unavailable.");
        }
        boolean knownOption = translation.lesson().options().stream()
                .anyMatch(option -> option.id().equals(selectedOptionId));
        if (!knownOption) {
            throw new IllegalArgumentException("Unknown quiz option ID.");
        }
        boolean correct = translation.correctOptionId().equals(selectedOptionId);
        return new Evaluation(correct, correct ? translation.correctFeedback() : translation.incorrectFeedback());
    }
}
