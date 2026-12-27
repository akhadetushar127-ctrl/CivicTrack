
package com.civictrack.controller;
import com.civictrack.dto.IssueStatusRequestDTO;
import com.civictrack.dto.IssueRequestDTO;
import com.civictrack.dto.IssueResponseDTO;
import com.civictrack.service.IssueService;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/issues")
public class IssueController {

    private final IssueService issueService;

    public IssueController(IssueService issueService) {
        this.issueService = issueService;
    }

    // Create issue
    @PostMapping
    public ResponseEntity<IssueResponseDTO> createIssue(
            @Valid @RequestBody IssueRequestDTO request) {

        IssueResponseDTO response = issueService.createIssue(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Get all issues
    @GetMapping
    public ResponseEntity<List<IssueResponseDTO>> getAllIssues() {

        return ResponseEntity.ok(issueService.getAllIssues());
    }

    // Get issue by ID
    @GetMapping("/{id}")
    public ResponseEntity<IssueResponseDTO> getIssueById(
            @PathVariable Long id) {

        return ResponseEntity.ok(issueService.getIssueById(id));
    }

    // Update issue
    @PutMapping("/{id}")
    public ResponseEntity<IssueResponseDTO> updateIssue(
            @PathVariable Long id,
            @Valid @RequestBody IssueRequestDTO request) {

        return ResponseEntity.ok(issueService.updateIssue(id, request));
    }

    // Delete issue
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteIssue(@PathVariable Long id) {

        issueService.deleteIssue(id);

        return ResponseEntity.noContent().build();
    }
	
    // Admin: Update issue status
    @PatchMapping("/{id}/status")
    public ResponseEntity<IssueResponseDTO> updateIssueStatus(
            @PathVariable Long id,
            @Valid @RequestBody IssueStatusRequestDTO request) {

        return ResponseEntity.ok(
                issueService.updateIssueStatus(id, request.getStatus())
        );
    }

}

