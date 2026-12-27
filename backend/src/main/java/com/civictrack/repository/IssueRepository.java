
package com.civictrack.repository;

import com.civictrack.entity.Issue;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface IssueRepository extends JpaRepository<Issue, Long> {

    List<Issue> findAllByReportedBy_EmailIgnoreCase(String email);
}

