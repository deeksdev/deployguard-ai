package com.deployguard.service;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import com.deployguard.config.GroqConfig;
import com.deployguard.deployment.EngineerFeedback;
import com.deployguard.repository.EngineerFeedbackRepository;

@Service
public class GroqService {

    private static final Set<String> ENVIRONMENTS =
            Set.of("DEVELOPMENT", "STAGING", "PRODUCTION");

    private static final Set<String> CLASSIFICATIONS =
            Set.of("DEMO", "TEST", "LIVE");

    private final RestClient restClient;
    private final HindsightService hindsightService;
    private final EngineerFeedbackRepository feedbackRepository;
    private final boolean groqApiKeyConfigured;

    public GroqService(
            GroqConfig groqConfig,
            HindsightService hindsightService,
            EngineerFeedbackRepository feedbackRepository) {

        this.hindsightService = hindsightService;
        this.feedbackRepository = feedbackRepository;

        String apiKey = groqConfig.getApiKey();
        this.groqApiKeyConfigured = apiKey != null && !apiKey.isBlank();
        this.restClient = RestClient.builder()
                .baseUrl("https://api.groq.com/openai/v1")
                .defaultHeaders(headers -> {
                    if (groqApiKeyConfigured) {
                        headers.setBearerAuth(apiKey.trim());
                    }
                    headers.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
                })
                .build();
    }

    public String analyzeDeployment(
            String deploymentName,
            String environment,
            String classification) {

        if (!groqApiKeyConfigured) {
            throw new IllegalStateException(
                    "Groq API key is not configured. Run setup-secrets.ps1 and restart the backend.");
        }

        if (deploymentName == null
                || deploymentName.isBlank()
                || deploymentName.length() > 150) {
            throw new IllegalArgumentException(
                    "Enter a valid application name.");
        }

        String cleanEnvironment = environment == null
                ? ""
                : environment.trim().toUpperCase();

        String cleanClassification = classification == null
                ? ""
                : classification.trim().toUpperCase();

        if (!ENVIRONMENTS.contains(cleanEnvironment)) {
            throw new IllegalArgumentException(
                    "Invalid deployment environment.");
        }

        if (!CLASSIFICATIONS.contains(cleanClassification)) {
            throw new IllegalArgumentException(
                    "Classification must be DEMO, TEST or LIVE.");
        }

        // Exact structured filtering.
        List<EngineerFeedback> feedbackRecords =
                feedbackRepository
                        .findTop20ByApplicationNameIgnoreCaseAndEnvironmentIgnoreCaseAndClassificationIgnoreCaseOrderByCreatedAtDesc(
                                deploymentName.trim(),
                                cleanEnvironment,
                                cleanClassification
                        );

        String structuredFeedback = feedbackRecords.isEmpty()
                ? "No matching structured feedback records."
                : feedbackRecords.stream()
                        .map(this::formatFeedback)
                        .collect(Collectors.joining("\n\n"));
List<EngineerFeedback> historicalFeedbackRecords =
        feedbackRepository
                .findTop50ByApplicationNameIgnoreCaseOrderByCreatedAtDesc(
                        deploymentName.trim()
                );

String historicalFeedback = historicalFeedbackRecords.isEmpty()
        ? "No historical engineer feedback found."
        : historicalFeedbackRecords.stream()
                .map(this::formatFeedback)
                .collect(Collectors.joining("\n\n"));


        // One semantic recall call for historical context.
        String hindsightContext;

        try {
            Map<?, ?> memoryResponse =
                    hindsightService.recallMemory(
                            deploymentName.trim()
                                    + " " + cleanEnvironment
                                    + " deployment incidents and lessons"
                    );

            hindsightContext = extractMemoryText(memoryResponse);

        } catch (Exception exception) {
            hindsightContext =
                    "Hindsight retrieval was unavailable for this analysis.";
        }

        String prompt = """
                You are DeployGuard AI, a cautious DevOps deployment
                risk-analysis assistant.

                CURRENT REQUEST
                Application: %s
                Environment: %s
                Classification: %s
STRUCTURED ENGINEER-SUBMITTED FEEDBACK
The records below match the current application,
environment and classification exactly.
They are the primary feedback evidence for this deployment.

%s

HISTORICAL ENGINEER FEEDBACK
The following records belong to the same application,
but may come from different environments or classifications.

They are historical learning context only.

You MUST:
- Display each record's original environment and classification.
- Distinguish SUCCESS from FAILED.
- Never treat DEMO or TEST feedback as LIVE evidence.
- Never treat Development feedback as Production verification.
- Never assume historical configuration is current.
- Use historical records to explain lessons, not to authorize changes.

%s

                HINDSIGHT SEMANTIC CONTEXT
                The following records were retrieved through semantic
                memory search. They may contain old, duplicate,
                incomplete, contradictory or unverified information.

                %s

                STRICT SAFETY RULES

                1. Never mix Development, Staging and Production records.
                2. Never mix DEMO, TEST and LIVE classifications.
                3. Only matching PostgreSQL feedback is structured
                   evidence for this request.
                4. Hindsight semantic context is supplementary.
                   It must not independently justify a configuration change.
                5. Engineer-submitted feedback is not independently
                   authenticated.
                6. SUCCESS means the submitted feedback reports success.
                7. FAILED means the submitted feedback reports failure.
                8. Never recommend repeating a failed recommendation
                   without new evidence.
                9. Never invent configuration values, SQL, tables,
                   monitoring metrics, deployment results or root causes.
                10. Never assume historical configuration is current.
                11. Never assume a previous configuration is a safe rollback.
                12. Do not recommend numeric configuration changes unless
                    current configuration, workload metrics and resource
                    limits support the change.
                13. If information is missing, write "Verification required".
                14. If no independently validated rollback is known,
                    say "No verified rollback configuration is known".
                15. Do not describe DEMO or TEST data as a real production
                    incident.
                16. If evidence conflicts, explain the conflict.
                17. Do not claim that a recommendation caused a failure
                    unless the submitted feedback explicitly says so.
                18. Do not claim the deployment is safe merely because
                    historical feedback contains a SUCCESS outcome.

                RETURN THIS REPORT

                1. Risk Level: LOW, MEDIUM or HIGH.
                2. Previous Incident Summary.
                3. Root Cause.
                4. Successful Recommendations.
                5. Failed Recommendations.
                6. Engineer Feedback.
                7. Lessons Learned.
                8. Current Deployment Checks.
                9. Recommended Actions.
                10. Deployment Recommendation.

                Be concise, practical and honest.
                Return clean Markdown.
                """.formatted(
                deploymentName.trim(),
                cleanEnvironment,
                cleanClassification,
                structuredFeedback,
                historicalFeedback,
                hindsightContext
        );

        Map<String, Object> message = Map.of(
                "role", "user",
                "content", prompt
        );

        Map<String, Object> requestBody = Map.of(
                "model", "openai/gpt-oss-20b",
                "messages", List.of(message),
                "temperature", 0.2,
                "max_tokens", 1400
        );

        Map<?, ?> response = restClient.post()
                .uri("/chat/completions")
                .body(requestBody)
                .retrieve()
                .body(Map.class);

        if (response == null
                || !(response.get("choices") instanceof List<?> choices)
                || choices.isEmpty()) {
            throw new IllegalStateException(
                    "Groq returned no analysis.");
        }

        Object first = choices.get(0);

        if (!(first instanceof Map<?, ?> choice)
                || !(choice.get("message") instanceof Map<?, ?> messageData)
                || messageData.get("content") == null) {
            throw new IllegalStateException(
                    "Groq returned an invalid response.");
        }

        return messageData.get("content").toString();
    }

    private String formatFeedback(EngineerFeedback feedback) {

        return """
                Feedback ID: %s
                Submitted Outcome: %s
                Application: %s
                Environment: %s
                Classification: %s
                Recommendation: %s
                Previous Configuration: %s
                Updated Configuration: %s
                Details: %s
                """.formatted(
                feedback.getFeedbackId(),
                feedback.getOutcome(),
                feedback.getApplicationName(),
                feedback.getEnvironment(),
                feedback.getClassification(),
                feedback.getRecommendation(),
                feedback.getPreviousConfiguration(),
                feedback.getUpdatedConfiguration(),
                feedback.getDetails()
        );
    }

    private String extractMemoryText(Map<?, ?> response) {

        if (response == null) {
            return "No semantic memories returned.";
        }

        StringBuilder result = new StringBuilder();

        Object chunksObject = response.get("chunks");

        if (chunksObject instanceof Map<?, ?> chunks) {
            for (Object value : chunks.values()) {
                if (value instanceof Map<?, ?> chunk) {
                    appendMemory(result, chunk.get("text"));
                }
            }
        } else if (chunksObject instanceof List<?> chunks) {
            for (Object value : chunks) {
                if (value instanceof Map<?, ?> chunk) {
                    appendMemory(result, chunk.get("text"));
                }
            }
        }

        Object resultsObject = response.get("results");

        if (resultsObject instanceof List<?> results) {
            for (Object value : results) {
                if (value instanceof Map<?, ?> memory) {
                    appendMemory(result, memory.get("text"));
                }
            }
        }

        if (result.isEmpty()) {
            return "No semantic memories returned.";
        }

        return result.substring(0, Math.min(result.length(), 3000));
    }

    private void appendMemory(
            StringBuilder result,
            Object memoryText) {

        if (memoryText == null || memoryText.toString().isBlank()) {
            return;
        }

        String text = memoryText.toString().trim();

        if (result.indexOf(text) >= 0) {
            return;
        }

        if (result.length() + text.length() > 3000) {
            return;
        }

        result.append(text).append("\n\n");
    }
}