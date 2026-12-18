
package com.deployguard.controller;

import java.util.List;

import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.deployguard.deployment.Deployment;
import com.deployguard.service.DeploymentService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/deployments")
@CrossOrigin(origins = "http://localhost:5173")
public class DeploymentController {

    private final DeploymentService deploymentService;

    public DeploymentController(DeploymentService deploymentService) {
        this.deploymentService = deploymentService;
    }

    // Create deployment
    @PostMapping
    public Deployment createDeployment(
            @Valid @RequestBody Deployment deployment) {

        return deploymentService.createDeployment(deployment);
    }

    // Get all deployments
    @GetMapping
    public List<Deployment> getDeployments() {

        return deploymentService.getAllDeployments();
    }

    // Update deployment status
    @PutMapping("/{id}/status")
    public Deployment updateStatus(
            @PathVariable Long id,
            @RequestParam String status) {

        return deploymentService.updateStatus(id, status);
    }

    // Delete deployment
    @DeleteMapping("/{id}")
    public String deleteDeployment(@PathVariable Long id) {

        deploymentService.deleteDeployment(id);

        return "Deployment deleted successfully";
    }
}
