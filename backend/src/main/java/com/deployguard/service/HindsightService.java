
package com.deployguard.service;

import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class HindsightService {

    private final RestClient restClient;
    private final String bankId;
    private final boolean apiKeyConfigured;

    public HindsightService(
            @Value("${hindsight.api.key:}") String apiKey,
            @Value("${hindsight.bank.id}") String bankId,
            @Value("${hindsight.base.url}") String baseUrl) {

        this.bankId = bankId;
        this.apiKeyConfigured = apiKey != null && !apiKey.isBlank();

        this.restClient = RestClient.builder()
                .baseUrl(baseUrl.trim())
                .defaultHeaders(headers -> {
                    if (apiKeyConfigured) headers.setBearerAuth(apiKey.trim());
                    headers.setContentType(MediaType.APPLICATION_JSON);
                    headers.setAccept(List.of(MediaType.APPLICATION_JSON));
                })
                .build();
    }

    private void requireApiKey() {
        if (!apiKeyConfigured) {
            throw new IllegalStateException(
                    "Hindsight API key is not configured. Run setup-secrets.ps1 and restart the backend.");
        }
    }

    // Save an incident into Hindsight.
    public Map<?, ?> retainMemory(String content) {
        requireApiKey();
        Map<String, Object> item = Map.of("content", content);
        Map<String, Object> request = Map.of("items", List.of(item));

        return restClient.post()
                .uri("/v1/default/banks/{bankId}/memories", bankId)
                .body(request)
                .retrieve()
                .body(Map.class);
    }

    // Retrieve similar past incidents
    public Map<?, ?> recallMemory(String query) {
        requireApiKey();

        Map<String, Object> include = Map.of(
                "chunks", Map.of(
                        "max_tokens", 8192
                )
        );

        Map<String, Object> request = Map.of(
                "query", query,
                "include", include
        );

        return restClient.post()
                .uri("/v1/default/banks/{bankId}/memories/recall", bankId)
                .body(request)
                .retrieve()
                .body(Map.class);
    }

    // Reflect on stored memories and generate insights
    public Map<?, ?> reflectMemory(String query) {
        requireApiKey();

        Map<String, Object> request = Map.of(
                "query", query,
                "budget", "mid",
                "max_tokens", 1200
        );

        return restClient.post()
                .uri("/v1/default/banks/{bankId}/reflect", bankId)
                .body(request)
                .retrieve()
                .body(Map.class);
    }
}
