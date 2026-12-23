import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ApplicationShell } from '@/components/layout/ApplicationShell';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import {
  ClientContactsPage,
  ClientDetailPage,
  ClientsPage,
  ContractsPage,
  LeadsPage,
  ProposalsPage,
  SalesPipelinePage,
} from '@/features/business-dev/BusinessDevPages';
import {
  ChangeRequestsPage,
  ClientApprovalsPage,
  MilestonesPage,
  ProjectDetailPage,
  ProjectPortfolioPage,
  ProjectsPage,
  RequirementsPage,
  RisksPage,
  RoadmapPage,
} from '@/features/projects/ProjectPages';
import {
  BacklogPage,
  BugsPage,
  KanbanPage,
  ReleasesPage,
  SprintDashboardPage,
  SprintPlanningPage,
  TasksPage,
  TechnicalDocsPage,
  TestCasesPage,
  TestExecutionPage,
} from '@/features/dev/DevPages';
import {
  AttendancePage,
  DepartmentsPage,
  EmployeeDetailPage,
  EmployeesPage,
  HolidaysPage,
  LeavePage,
  OffboardingPage,
  OnboardingPage,
  PayrollPage,
  PerformancePage,
  RecruitmentPage,
  ResourceAllocationPage,
  SkillsPage,
  TimesheetsPage,
  WorkloadPlannerPage,
} from '@/features/workforce/WorkforcePages';
import {
  AssetAssignmentsPage,
  AssetsPage,
  MaintenanceContractsPage,
  RecurringServicesPage,
  RenewalsPage,
  SLAPage,
  SubscriptionsPage,
  SupportTicketsPage,
  SupportWorkOrdersPage,
  VendorsPage,
} from '@/features/support/SupportAndAssetsPages';
import {
  CollectionsPage,
  CostingProfitabilityPage,
  CustomerPaymentsPage,
  InvoicesPage,
  RecurringBillingPage,
  ReimbursementsPage,
  VendorExpensesPage,
  VendorPaymentsPage,
} from '@/features/finance/FinancePages';
import {
  AboutPage,
  ActivityPage,
  DocumentsPage,
  NotificationsPage,
  ReportsPage,
  SettingsPage,
} from '@/features/system/IntelligenceAndSettingsPages';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/primitives';

function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <div className="text-4xl font-heading font-bold text-primary">404</div>
      <h2 className="mt-2 text-lg font-heading font-semibold">Route Not Found</h2>
      <p className="mt-1 text-xs text-muted-foreground max-w-sm">
        The requested LEO TechFlow workspace route does not exist.
      </p>
      <Link to="/dashboard" className="mt-4">
        <Button>Return to Dashboard</Button>
      </Link>
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<ApplicationShell />}>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Business Development */}
          <Route path="/leads" element={<LeadsPage />} />
          <Route path="/clients" element={<ClientsPage />} />
          <Route path="/clients/:id" element={<ClientDetailPage />} />
          <Route path="/client-contacts" element={<ClientContactsPage />} />
          <Route path="/sales-pipeline" element={<SalesPipelinePage />} />
          <Route path="/proposals" element={<ProposalsPage />} />
          <Route path="/contracts" element={<ContractsPage />} />

          {/* Project Delivery */}
          <Route path="/project-portfolio" element={<ProjectPortfolioPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/projects/:id" element={<ProjectDetailPage />} />
          <Route path="/roadmap" element={<RoadmapPage />} />
          <Route path="/milestones" element={<MilestonesPage />} />
          <Route path="/requirements" element={<RequirementsPage />} />
          <Route path="/change-requests" element={<ChangeRequestsPage />} />
          <Route path="/risks" element={<RisksPage />} />
          <Route path="/client-approvals" element={<ClientApprovalsPage />} />

          {/* Software Development */}
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/kanban" element={<KanbanPage />} />
          <Route path="/backlog" element={<BacklogPage />} />
          <Route path="/sprints" element={<SprintPlanningPage />} />
          <Route path="/sprint-dashboard" element={<SprintDashboardPage />} />
          <Route path="/bugs" element={<BugsPage />} />
          <Route path="/test-cases" element={<TestCasesPage />} />
          <Route path="/test-execution" element={<TestExecutionPage />} />
          <Route path="/releases" element={<ReleasesPage />} />
          <Route path="/technical-documents" element={<TechnicalDocsPage />} />

          {/* Employee & Resource Management */}
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/employees/:id" element={<EmployeeDetailPage />} />
          <Route path="/departments" element={<DepartmentsPage />} />
          <Route path="/teams" element={<DepartmentsPage />} />
          <Route path="/resources" element={<ResourceAllocationPage />} />
          <Route path="/workload" element={<WorkloadPlannerPage />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/attendance" element={<AttendancePage />} />
          <Route path="/leave" element={<LeavePage />} />
          <Route path="/timesheets" element={<TimesheetsPage />} />
          <Route path="/holidays" element={<HolidaysPage />} />
          <Route path="/performance" element={<PerformancePage />} />
          <Route path="/payroll" element={<PayrollPage />} />
          <Route path="/recruitment" element={<RecruitmentPage />} />
          <Route path="/onboarding" element={<OnboardingPage />} />
          <Route path="/offboarding" element={<OffboardingPage />} />

          {/* Client Support */}
          <Route path="/support-tickets" element={<SupportTicketsPage />} />
          <Route path="/sla" element={<SLAPage />} />
          <Route path="/support-work-orders" element={<SupportWorkOrdersPage />} />
          <Route path="/maintenance-contracts" element={<MaintenanceContractsPage />} />
          <Route path="/recurring-services" element={<RecurringServicesPage />} />
          <Route path="/renewals" element={<RenewalsPage />} />

          {/* Assets, Licences & Vendors */}
          <Route path="/assets" element={<AssetsPage />} />
          <Route path="/asset-assignments" element={<AssetAssignmentsPage />} />
          <Route path="/software-licences" element={<SubscriptionsPage licencesOnly />} />
          <Route path="/subscriptions" element={<SubscriptionsPage />} />
          <Route path="/vendors" element={<VendorsPage />} />

          {/* Finance */}
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/payments" element={<CustomerPaymentsPage />} />
          <Route path="/collections" element={<CollectionsPage />} />
          <Route path="/reimbursements" element={<ReimbursementsPage />} />
          <Route path="/expenses" element={<VendorExpensesPage />} />
          <Route path="/vendor-payments" element={<VendorPaymentsPage />} />
          <Route path="/project-costing" element={<CostingProfitabilityPage mode="costing" />} />
          <Route path="/profitability" element={<CostingProfitabilityPage mode="profitability" />} />
          <Route path="/recurring-billing" element={<RecurringBillingPage />} />

          {/* BI & System */}
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/documents" element={<DocumentsPage />} />
          <Route path="/activity" element={<ActivityPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/about" element={<AboutPage />} />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
