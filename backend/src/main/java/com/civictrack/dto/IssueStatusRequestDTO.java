
package com.civictrack.dto;

import com.civictrack.enums.IssueStatus;
import jakarta.validation.constraints.NotNull;

public class IssueStatusRequestDTO {

    @NotNull(message = "Status is required")
    private IssueStatus status;

    public IssueStatus getStatus() {
        return status;
    }

    public void setStatus(IssueStatus status) {
        this.status = status;
    }
}

