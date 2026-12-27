
package com.civictrack.dto;

public class IssueResponseDTO {

    private Long id;
    private String title;
    private String description;
    private String category;
    private String location;
    private String status;
    private Long reportedByUserId;
    private String reportedByName;
    private String reportedByEmail;

    public IssueResponseDTO() {
    }

    public IssueResponseDTO(
            Long id,
            String title,
            String description,
            String category,
            String location,
            String status,
            Long reportedByUserId,
            String reportedByName,
            String reportedByEmail) {

        this.id = id;
        this.title = title;
        this.description = description;
        this.category = category;
        this.location = location;
        this.status = status;
        this.reportedByUserId = reportedByUserId;
        this.reportedByName = reportedByName;
        this.reportedByEmail = reportedByEmail;
    }

    public Long getId() {
        return id;
    }

    public String getTitle() {
        return title;
    }

    public String getDescription() {
        return description;
    }

    public String getCategory() {
        return category;
    }

    public String getLocation() {
        return location;
    }

    public String getStatus() {
        return status;
    }

    public Long getReportedByUserId() {
        return reportedByUserId;
    }

    public String getReportedByName() {
        return reportedByName;
    }

    public String getReportedByEmail() {
        return reportedByEmail;
    }
}


