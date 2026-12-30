package com.inventory.inventoryservice.controller;

import com.inventory.inventoryservice.dto.DashboardSummaryDto;
import com.inventory.inventoryservice.dto.ReportDtos.ReportsOverviewDto;
import com.inventory.inventoryservice.service.DashboardReportService;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@Tag(name = "Dashboard & Reports", description = "Live KPIs, analytics, and inventory reports")
public class DashboardReportController {

    private final DashboardReportService service;

    public DashboardReportController(DashboardReportService service) {
        this.service = service;
    }

    @GetMapping("/dashboard/summary")
    public DashboardSummaryDto getDashboardSummary() {
        return service.getDashboardSummary();
    }

    @GetMapping("/reports/overview")
    public ReportsOverviewDto getReportsOverview() {
        return service.getReportsOverview();
    }
}
