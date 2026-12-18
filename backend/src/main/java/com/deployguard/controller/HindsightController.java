package com.deployguard.controller;

import java.util.Map;
import java.util.Set;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.deployguard.deployment.EngineerFeedback;
import com.deployguard.repository.EngineerFeedbackRepository;
import com.deployguard.service.HindsightService;

@RestController
@RequestMapping("/api/hindsight")
public class HindsightController {

    private static final Set<String> ENVIRONMENTS =
            Set.of("DEVELOPMENT", "STAGING", "PRODUCTION");

    private static final Set<String> CLASSIFICATIONS =
            Set.of("DEMO", "TEST", "LIVE");

    private static final Set<String> OUTCOMES =
            Set.of("SUCCESS", "FAILED");

    private final HindsightService hindsightService;
    private final EngineerFeedbackRepository feedbackRepository;

    public HindsightController(
            HindsightService hindsightService,
            EngineerFeedbackRepository feedbackRepository) {

        this.hindsightService = hindsightService;
        this.feedbackRepository = feedbackRepository;
    }

    @PostMapping("/retain")
    public Map<?, ?> retain(
            @RequestBody Map<String, String> request) {

        String content = required(request, "content");

        if (content.length() > 10000) {
            throw new IllegalArgumentException(
                    "Memory content is too long.");
        }

        return hindsightService.retainMemory(
                "LEGACY_UNTRUSTED_MEMORY\n" + content
        );
    }

    @PostMapping("/recall")
    public Map<?, ?> recall(
            @RequestBody Map<String, String> request) {

        String query = required(request, "query");

        if (query.length() > 1000) {
            throw new IllegalArgumentException(
                    "Recall query is too long.");
        }

        return hindsightService.recallMemory(query);
    }

    @PostMapping("/reflect")
    public Map<?, ?> reflect(
            @RequestBody Map<String, String> request) {

        String query = required(request, "query");

        if (query.length() > 1000) {
            throw new IllegalArgumentException("Reflection query is too long.");
        }

        return hindsightService.reflectMemory(query);
    }

    @PostMapping("/feedback")
    public Map<String, Object> saveFeedback(
            @RequestBody Map<String, String> request) {

        String application = required(request, "application");
        String environment = required(request, "environment")
                .toUpperCase();
        String classification = required(request, "classification")
                .toUpperCase();
        String outcome = required(request, "outcome")
                .toUpperCase();
        String recommendation = required(request, "recommendation");

        if (!ENVIRONMENTS.contains(environment)) {
            throw new IllegalArgumentException(
                    "Invalid deployment environment.");
        }

        if (!CLASSIFICATIONS.contains(classification)) {
            throw new IllegalArgumentException(
                    "Classification must be DEMO, TEST or LIVE.");
        }

        if (!OUTCOMES.contains(outcome)) {
            throw new IllegalArgumentException(
                    "Outcome must be SUCCESS or FAILED.");
        }

        if (application.length() > 150
                || recommendation.length() > 12000) {
            throw new IllegalArgumentException(
                    "Feedback exceeds the allowed length.");
        }

        EngineerFeedback feedback = new EngineerFeedback();

        feedback.setApplicationName(application);
        feedback.setEnvironment(environment);
        feedback.setClassification(classification);
        feedback.setOutcome(outcome);
        feedback.setRecommendation(recommendation);
        feedback.setPreviousConfiguration(
                optional(request.get("previousConfiguration"), 2000));
        feedback.setUpdatedConfiguration(
                optional(request.get("updatedConfiguration"), 2000));
        feedback.setDetails(
                optional(request.get("details"), 3000));

        // PostgreSQL is the primary structured record.
        EngineerFeedback saved = feedbackRepository.save(feedback);

        // Hindsight is a secondary memory system.
        String memory = """
                DEPLOYGUARD STRUCTURED FEEDBACK

                Feedback ID: %s
                Source: ENGINEER_SUBMITTED
                Authentication: NOT INDEPENDENTLY VERIFIED

                Application: %s
                Environment: %s
                Classification: %s
                Submitted Outcome: %s

                Recommendation:
                %s

                Previous Configuration:
                %s

                Updated Configuration:
                %s

                Additional Details:
                %s

                TRUST RULE:
                This is engineer-submitted feedback.
                It is not independently authenticated.
                DEMO and TEST records must never guide LIVE decisions.
                SUCCESS and FAILED describe the submitted outcome.
                """.formatted(
                saved.getFeedbackId(),
                saved.getApplicationName(),
                saved.getEnvironment(),
                saved.getClassification(),
                saved.getOutcome(),
                saved.getRecommendation(),
                saved.getPreviousConfiguration(),
                saved.getUpdatedConfiguration(),
                saved.getDetails()
        );

        boolean hindsightSynced = false;

        try {
            hindsightService.retainMemory(memory);
            hindsightSynced = true;
        } catch (Exception exception) {
            // The PostgreSQL record is still saved.
            System.err.println(
                    "Feedback saved, but Hindsight synchronization failed."
            );
        }

        return Map.of(
                "feedbackId", saved.getFeedbackId(),
                "databaseSaved", true,
                "hindsightSynced", hindsightSynced,
                "message", hindsightSynced
                        ? "Feedback saved to PostgreSQL and Hindsight."
                        : "Feedback saved to PostgreSQL. Hindsight sync failed."
        );
    }

    private String required(
            Map<String, String> request,
            String field) {

        String value = request.get(field);

        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(
                    field + " is required.");
        }

        return value.trim();
    }

    private String optional(String value, int maxLength) {

        if (value == null || value.isBlank()) {
            return "UNKNOWN";
        }

        String clean = value.trim();

        if (clean.length() > maxLength) {
            throw new IllegalArgumentException(
                    "Optional feedback field is too long.");
        }

        return clean;
    }
}