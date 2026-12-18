package com.deployguard.controller;

import org.springframework.web.bind.annotation.*;

import com.deployguard.service.GroqService;

@RestController
@RequestMapping("/api/groq")
public class GroqController {

    private final GroqService groqService;

    public GroqController(GroqService groqService) {
        this.groqService = groqService;
    }

    @GetMapping("/analyze")
    public String analyzeDeployment(
            @RequestParam String name,
            @RequestParam String environment,
            @RequestParam(defaultValue = "DEMO") String classification) {

        return groqService.analyzeDeployment(
                name,
                environment,
                classification
        );
    }
}