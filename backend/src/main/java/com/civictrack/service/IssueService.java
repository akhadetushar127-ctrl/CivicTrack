
package com.civictrack.service;

import com.civictrack.dto.IssueRequestDTO;
import com.civictrack.dto.IssueResponseDTO;
import com.civictrack.entity.Issue;
import com.civictrack.entity.User;
import com.civictrack.exception.IssueNotFoundException;
import com.civictrack.repository.IssueRepository;
import com.civictrack.repository.UserRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class IssueService {

    private final IssueRepository issueRepository;
    private final UserRepository userRepository;

    public IssueService(IssueRepository issueRepository,
                        UserRepository userRepository) {
        this.issueRepository = issueRepository;
        this.userRepository = userRepository;
    }

    private Authentication getAuthentication() {
        return SecurityContextHolder.getContext().getAuthentication();
    }

    private boolean isAdmin() {
        return getAuthentication().getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN"));
    }

    private User getLoggedInUser() {
        String email = getAuthentication().getName();
        return userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() ->
                        new IllegalArgumentException("User not found"));
    }

    private IssueResponseDTO convertToDTO(Issue issue) {
        User user = issue.getReportedBy();

        return new IssueResponseDTO(
                issue.getId(),
                issue.getTitle(),
                issue.getDescription(),
                issue.getCategory().name(),
                issue.getLocation(),
                issue.getStatus().name(),
                user != null ? user.getId() : null,
                user != null ? user.getName() : null,
                user != null ? user.getEmail() : null
        );
    }

    private void checkIssueAccess(Issue issue) {
        if (isAdmin()) {
            return;
        }

        User loggedInUser = getLoggedInUser();

        if (issue.getReportedBy() == null ||
                !issue.getReportedBy().getId().equals(loggedInUser.getId())) {
            throw new AccessDeniedException(
                    "You can only access your own issues");
        }
    }

    // Create issue - default status remains REPORTED
    public IssueResponseDTO createIssue(IssueRequestDTO request) {
        Issue issue = new Issue();

        issue.setTitle(request.getTitle());
        issue.setDescription(request.getDescription());
        issue.setCategory(request.getCategory());
        issue.setLocation(request.getLocation());
        issue.setReportedBy(getLoggedInUser());

        return convertToDTO(issueRepository.save(issue));
    }

    // Get all issues
    public List<IssueResponseDTO> getAllIssues() {
        List<Issue> issues;

        if (isAdmin()) {
            issues = issueRepository.findAll();
        } else {
            String email = getAuthentication().getName();
            issues = issueRepository.findAllByReportedBy_EmailIgnoreCase(email);
        }

        return issues.stream()
                .map(this::convertToDTO)
                .toList();
    }

    // Get issue by ID
    public IssueResponseDTO getIssueById(Long id) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new IssueNotFoundException(
                        "Issue with ID " + id + " not found"));

        checkIssueAccess(issue);
        return convertToDTO(issue);
    }

    // Update issue details - status cannot be changed here
    public IssueResponseDTO updateIssue(Long id, IssueRequestDTO request) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new IssueNotFoundException(
                        "Issue with ID " + id + " not found"));

        checkIssueAccess(issue);

        issue.setTitle(request.getTitle());
        issue.setDescription(request.getDescription());
        issue.setCategory(request.getCategory());
        issue.setLocation(request.getLocation());

        return convertToDTO(issueRepository.save(issue));
    }

    // Delete issue
    public void deleteIssue(Long id) {
        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new IssueNotFoundException(
                        "Issue with ID " + id + " not found"));

        checkIssueAccess(issue);
        issueRepository.delete(issue);
    }

    // Admin only - update issue status
    public IssueResponseDTO updateIssueStatus(
            Long id,
            com.civictrack.enums.IssueStatus status) {

        if (!isAdmin()) {
            throw new AccessDeniedException(
                    "Only admin can update issue status");
        }

        Issue issue = issueRepository.findById(id)
                .orElseThrow(() -> new IssueNotFoundException(
                        "Issue with ID " + id + " not found"));

        issue.setStatus(status);

        return convertToDTO(issueRepository.save(issue));
    }
}


