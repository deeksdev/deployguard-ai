
package com.deployguard.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.NoSuchElementException;

import org.springframework.stereotype.Service;

import com.deployguard.deployment.Deployment;
import com.deployguard.repository.DeploymentRepository;

@Service
public class DeploymentService {

    private final DeploymentRepository deploymentRepository;

    public DeploymentService(DeploymentRepository deploymentRepository) {
        this.deploymentRepository = deploymentRepository;
    }

    // Create a new deployment
    public Deployment createDeployment(Deployment deployment) {

        deployment.setStatus("Pending");
        deployment.setCreatedAt(LocalDateTime.now());

        return deploymentRepository.save(deployment);
    }

    // Get all deployments
    public List<Deployment> getAllDeployments() {

        return deploymentRepository.findAll();
    }

    // Update deployment status
    public Deployment updateStatus(Long id, String status) {

        if (!List.of("Pending", "Running", "Success", "Failed")
                .contains(status)) {
            throw new IllegalArgumentException("Invalid deployment status");
        }

        Deployment deployment = deploymentRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Deployment not found"));

        deployment.setStatus(status);

        return deploymentRepository.save(deployment);
    }

    // Delete a deployment
    public void deleteDeployment(Long id) {

        Deployment deployment = deploymentRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Deployment not found"));

        deploymentRepository.delete(deployment);
    }
}
