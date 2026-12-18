
package com.deployguard.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.deployguard.deployment.EngineerFeedback;

public interface EngineerFeedbackRepository
        extends JpaRepository<EngineerFeedback, Long> {

    // Exact-match feedback for the current deployment.
    List<EngineerFeedback>
    findTop20ByApplicationNameIgnoreCaseAndEnvironmentIgnoreCaseAndClassificationIgnoreCaseOrderByCreatedAtDesc(
            String applicationName,
            String environment,
            String classification
    );

    // Historical feedback for the same application.
    // Other environments and classifications must be labeled
    // separately and must not be treated as current evidence.
    List<EngineerFeedback>
    findTop50ByApplicationNameIgnoreCaseOrderByCreatedAtDesc(
            String applicationName
    );
}
