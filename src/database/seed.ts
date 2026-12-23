import { addDays, format, subDays } from 'date-fns';
import { db } from './db';
import { formatRefNumber, generateId } from '@/utils/id';
import type {
  Asset,
  AssetAssignment,
  AttendanceRecord,
  Branch,
  Bug,
  Candidate,
  ChangeRequest,
  Client,
  ClientApproval,
  ClientContact,
  Contract,
  CustomerPayment,
  Department,
  DocumentRecord,
  Employee,
  EmployeeSkill,
  Epic,
  Holiday,
  Invoice,
  JobOpening,
  Lead,
  LeaveRequest,
  LeaveType,
  MaintenanceContract,
  NotificationItem,
  OffboardingRecord,
  OnboardingRecord,
  PayrollRecord,
  PerformanceReview,
  Project,
  ProjectMilestone,
  ProjectRequirement,
  ProjectRisk,
  Proposal,
  RecurringService,
  Reimbursement,
  Release,
  ResourceAllocation,
  SLAPlan,
  SoftwareSubscription,
  Sprint,
  SupportTicket,
  SupportWorkOrder,
  Task,
  Team,
  TechnicalDocument,
  TestCase,
  TestRun,
  TimesheetEntry,
  Vendor,
  VendorExpense,
  VendorPayment,
} from '@/types/entities';
import { BRAND } from '@/config/brand';

const fmt = (d: Date) => format(d, 'yyyy-MM-dd');
const nowISO = () => new Date().toISOString();

// Deterministic pseudo-random helper so seed data is rich and reproducible
let seedState = 42026;
function rand(): number {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296;
  return seedState / 4294967296;
}
function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}
function randInt(min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min;
}

let activeSeedPromise: Promise<void> | null = null;

export async function ensureSeeded(force = false): Promise<void> {
  if (activeSeedPromise) {
    return activeSeedPromise;
  }
  activeSeedPromise = runSeed(force).finally(() => {
    activeSeedPromise = null;
  });
  return activeSeedPromise;
}

async function runSeed(force = false): Promise<void> {
  const existingBranches = await db.branches.count();
  if (existingBranches > 0 && !force) return;

  seedState = 42026;
  const today = new Date();
  const ts = nowISO();

  // 1. Settings
  await db.settings.put({
    id: 'default',
    companyName: 'Legendary One (Demo Workspace)',
    companyEmail: 'hello.demo@legendaryone.in',
    companyPhone: '+91 98XXX XXXXX',
    companyAddress: 'Coimbatore, Tamil Nadu, India (Fictional Demo Address)',
    website: BRAND.websiteUrl,
    sampleTaxRef: 'DEMO-GSTIN-33XXXXX0000X1Z5',
    defaultCurrency: 'INR',
    defaultTaxRatePercent: 18,
    defaultPaymentTermsDays: 15,
    defaultSprintWeeks: 2,
    defaultWipLimit: 6,
    sharedOverheadPercent: 12,
    dateFormat: 'dd MMM yyyy',
    tableDensity: 'comfortable',
    updatedAt: ts,
  });

  // 2. Branches (3)
  const branches: Branch[] = [
    { id: generateId(), code: 'CBE-HQ', name: 'Coimbatore HQ', city: 'Coimbatore', state: 'Tamil Nadu', managerName: 'Arjun Kumar', workingDays: [1, 2, 3, 4, 5], dailyMinutes: 480, status: 'Active', createdAt: ts, updatedAt: ts },
    { id: generateId(), code: 'CHN-DC', name: 'Chennai Delivery Centre', city: 'Chennai', state: 'Tamil Nadu', managerName: 'Karthik Raj', workingDays: [1, 2, 3, 4, 5], dailyMinutes: 480, status: 'Active', createdAt: ts, updatedAt: ts },
    { id: generateId(), code: 'BLR-HUB', name: 'Bengaluru Consulting Hub', city: 'Bengaluru', state: 'Karnataka', managerName: 'Harini Raj', workingDays: [1, 2, 3, 4, 5], dailyMinutes: 480, status: 'Active', createdAt: ts, updatedAt: ts },
  ];

  // 3. Departments (12)
  const deptDefs = [
    ['ENG', 'Engineering', 'Core software architecture and full-stack product delivery'],
    ['FE', 'Frontend Development', 'React, TypeScript, and modern web application interfaces'],
    ['BE', 'Backend Development', 'Services documentation, data modelling, and platform logic'],
    ['MOB', 'Mobile Development', 'Cross-platform mobile application delivery'],
    ['AI', 'AI & Automation', 'Workflow automation and intelligent analytics solutions'],
    ['UX', 'UI/UX Design', 'User research, wireframing, and design systems'],
    ['QA', 'Quality Assurance', 'Test planning, execution, and defect tracking'],
    ['PMO', 'Project Management', 'Agile delivery, portfolio governance, and client approvals'],
    ['BD', 'Business Development', 'Lead generation, proposals, and client partnerships'],
    ['HR', 'Human Resources', 'Talent acquisition, onboarding, and people operations'],
    ['SUP', 'Customer Support', 'SLA tracking, maintenance contracts, and client assistance'],
    ['FIN', 'Finance & Admin', 'Billing, collections, expenses, and project profitability'],
  ] as const;

  const departments: Department[] = deptDefs.map(([code, name, description]) => ({
    id: generateId(),
    code,
    name,
    description,
    status: 'Active',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 4. Employees (48 rich fictional records including all named staff)
  const namedEmployees: [string, string, string, number, number, number][] = [
    ['Arjun Kumar', 'Project Manager', 'PMO', 8, 95000, 2200],
    ['Priya Raman', 'Senior Frontend Developer', 'FE', 6, 82000, 1800],
    ['Karthik Raj', 'Full Stack Developer', 'ENG', 7, 88000, 2000],
    ['Divya Suresh', 'UI/UX Designer', 'UX', 5, 68000, 1500],
    ['Naveen Kumar', 'Mobile Developer', 'MOB', 5, 75000, 1650],
    ['Meera Lakshmi', 'QA Engineer', 'QA', 4, 58000, 1200],
    ['Sanjay Prakash', 'DevOps Coordinator', 'BE', 6, 80000, 1850],
    ['Harini Raj', 'Business Development Executive', 'BD', 5, 62000, 1400],
    ['Vishal Anand', 'Support Engineer', 'SUP', 3, 45000, 950],
    ['Keerthana Ravi', 'HR Executive', 'HR', 4, 52000, 1100],
    ['Praveen Kumar', 'AI & Automation Developer', 'AI', 5, 90000, 2200],
    ['Anitha Murugan', 'Finance Executive', 'FIN', 6, 65000, 1450],
  ];

  const firstNames = ['Rohan', 'Sneha', 'Vikram', 'Aishwarya', 'Dinesh', 'Kavya', 'Surya', 'Nithya', 'Gautham', 'Swathi', 'Manoj', 'Deepa', 'Rahul', 'Pavithra', 'Ashwin', 'Revathi', 'Suresh', 'Bhavani', 'Kiran', 'Shruti', 'Balaji', 'Janani', 'Ajith', 'Preethi'];
  const lastNames = ['Subramanian', 'Krishnan', 'Venkatesh', 'Sundaram', 'Narayanan', 'Iyer', 'Pillai', 'Rajan', 'Selvam', 'Balan', 'Nair', 'Menon', 'Rao', 'Kulkarni', 'Sharma', 'Patel'];
  const skillPool = ['React', 'TypeScript', 'Tailwind CSS', 'Node.js', 'SQL', 'PostgreSQL', 'Flutter', 'React Native', 'Figma', 'UI Systems', 'Playwright', 'Manual QA', 'Agile Scrum', 'Project Planning', 'Python', 'Automation', 'Cloud Ops', 'Client Support', 'Financial Analysis', 'HR Operations'];

  const deptByCode = (code: string) => departments.find((d) => d.code === code) ?? departments[0];

  const employees: Employee[] = namedEmployees.map(([fullName, designation, deptCode, exp, salary, billRate], i) => {
    const dept = deptByCode(deptCode);
    const branch = branches[i % branches.length];
    return {
      id: generateId(),
      ref: formatRefNumber('LEO-EMP', i + 1),
      fullName,
      workEmail: `${fullName.toLowerCase().replace(/\s+/g, '.')}.demo@example.com`,
      phonePlaceholder: `+91 98${randInt(10, 99)}X XX${randInt(100, 999)}`,
      departmentId: dept.id,
      designation,
      branchId: branch.id,
      teamIds: [],
      joiningDate: fmt(subDays(today, randInt(180, 1200))),
      employmentType: 'Full-Time',
      experienceYears: exp,
      skills: [pick(skillPool), pick(skillPool), pick(skillPool)].filter((v, idx, a) => a.indexOf(v) === idx),
      standardDailyMinutes: 480,
      standardWeeklyMinutes: 2400,
      internalCostRatePaisePerHour: Math.round((salary / 160) * 100),
      billingRatePaisePerHour: billRate * 100,
      demoMonthlySalaryPaise: salary * 100,
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  for (let i = namedEmployees.length; i < 42; i++) {
    const fullName = `${pick(firstNames)} ${pick(lastNames)}`;
    const dept = departments[i % departments.length];
    const branch = branches[i % branches.length];
    const exp = randInt(1, 9);
    const salary = randInt(32, 95) * 1000;
    const empTypes: Employee['employmentType'][] = ['Full-Time', 'Full-Time', 'Full-Time', 'Contract', 'Intern', 'Consultant'];
    employees.push({
      id: generateId(),
      ref: formatRefNumber('LEO-EMP', i + 1),
      fullName,
      workEmail: `${fullName.toLowerCase().replace(/\s+/g, '.')}.${i}@example.com`,
      phonePlaceholder: `+91 97${randInt(10, 99)}X XX${randInt(100, 999)}`,
      departmentId: dept.id,
      designation: `${dept.name.split(' ')[0]} ${exp > 5 ? 'Senior Specialist' : exp > 2 ? 'Engineer' : 'Associate'}`,
      managerId: employees[i % 4].id,
      branchId: branch.id,
      teamIds: [],
      joiningDate: fmt(subDays(today, randInt(45, 950))),
      employmentType: pick(empTypes),
      experienceYears: exp,
      skills: [pick(skillPool), pick(skillPool), pick(skillPool)].filter((v, idx, a) => a.indexOf(v) === idx),
      standardDailyMinutes: 480,
      standardWeeklyMinutes: 2400,
      internalCostRatePaisePerHour: Math.round((salary / 160) * 100),
      billingRatePaisePerHour: randInt(900, 2400) * 100,
      demoMonthlySalaryPaise: salary * 100,
      status: i === 40 ? 'On Leave' : i === 41 ? 'Notice Period' : 'Active',
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // Assign dept heads
  departments.forEach((d, idx) => {
    d.headEmployeeId = employees[idx % 12].id;
  });

  // 5. Teams (10)
  const teamNames = [
    'Web Platforms Alpha', 'Enterprise ERP Core', 'Mobile Apps Squad', 'AI & Workflow Lab',
    'UI/UX Design Studio', 'QA Automation Guild', 'Cloud & Release Ops', 'Client Support Desk',
    'Growth & Presales', 'Finance & People Ops',
  ];
  const teams: Team[] = teamNames.map((name, i) => {
    const members = employees.filter((_, idx) => idx % 10 === i).map((e) => e.id);
    return {
      id: generateId(),
      ref: formatRefNumber('LEO-TMG', i + 1),
      name,
      departmentId: departments[i % departments.length].id,
      branchId: branches[i % branches.length].id,
      leadEmployeeId: employees[i % 12].id,
      memberIds: members,
      weeklyMinutes: members.length * 2400,
      supportedCategories: ['Custom Software Development', 'Web Application', 'ERP Development'],
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    };
  });
  employees.forEach((e, idx) => {
    e.teamIds = [teams[idx % teams.length].id];
  });

  // 6. Employee Skills
  const employeeSkills: EmployeeSkill[] = [];
  employees.slice(0, 30).forEach((emp) => {
    emp.skills.forEach((skillName) => {
      employeeSkills.push({
        id: generateId(),
        employeeId: emp.id,
        skillName,
        category: pick(['Frontend Development', 'Backend Development', 'Mobile Development', 'UI/UX Design', 'Quality Assurance', 'Artificial Intelligence', 'Project Management', 'Customer Support']),
        level: pick(['Beginner', 'Intermediate', 'Advanced', 'Specialist']),
        yearsExperience: Math.max(1, Math.min(emp.experienceYears, randInt(1, 6))),
        reviewStatus: pick(['Self-Reported', 'Manager Reviewed']),
        createdAt: ts,
        updatedAt: ts,
      });
    });
  });

  // 7. Clients (24 including all 12 sample clients)
  const clientNames = [
    ['Greenfield Healthcare Systems', 'Healthcare Business', 'Healthcare', 'Coimbatore'],
    ['Kongu Retail Network', 'SME', 'Retail & Commerce', 'Erode'],
    ['Horizon Logistics Solutions', 'Enterprise', 'Logistics & Supply Chain', 'Chennai'],
    ['Apex Educational Services', 'Educational Institution', 'Education', 'Bengaluru'],
    ['Emerald Property Group', 'SME', 'Real Estate', 'Coimbatore'],
    ['Royal Hospitality Systems', 'SME', 'Hospitality', 'Madurai'],
    ['Bluecrest Manufacturing', 'Enterprise', 'Manufacturing', 'Tiruppur'],
    ['Silverline Travel Services', 'Small Business', 'Travel & Tourism', 'Kochi'],
    ['Sunrise E-Commerce Solutions', 'Startup', 'E-Commerce', 'Hyderabad'],
    ['Metroline Financial Services', 'Enterprise', 'Financial Services', 'Pune'],
    ['Oakwood Professional Services', 'Professional Services Firm', 'Consulting', 'Chennai'],
    ['Western Valley Technologies', 'International Client', 'Technology', 'Bengaluru'],
    ['Cauvery Textiles Group', 'Enterprise', 'Textiles', 'Tiruppur'],
    ['Nilgiri Agro Foods', 'SME', 'Agriculture & Food', 'Gobichettipalayam'],
    ['Palar Diagnostics', 'Healthcare Business', 'Healthcare', 'Chennai'],
    ['Deccan Smart Infra', 'Enterprise', 'Infrastructure', 'Hyderabad'],
    ['Kovai Precision Tools', 'SME', 'Manufacturing', 'Coimbatore'],
    ['Vellore Tech Academy', 'Educational Institution', 'Education', 'Chennai'],
    ['Malabar Wellness Resorts', 'SME', 'Hospitality', 'Kochi'],
    ['PrimeCare Clinics', 'Healthcare Business', 'Healthcare', 'Bengaluru'],
    ['SwiftPack Couriers', 'SME', 'Logistics', 'Erode'],
    ['Veridian Energy Systems', 'Enterprise', 'Clean Energy', 'Pune'],
    ['Starlight Media Hub', 'Startup', 'Media & Digital', 'Chennai'],
    ['Pinnacle Advisory LLP', 'Professional Services Firm', 'Advisory', 'Coimbatore'],
  ] as const;

  const contactFirst = ['Ramesh', 'Lakshmi', 'Anand', 'Meenakshi', 'Sundar', 'Geetha', 'Prakash', 'Saranya', 'Vijay', 'Anitha', 'Kumar', 'Shanthi'];
  const clients: Client[] = clientNames.map(([companyName, category, industry, city], i) => {
    const cName = `${pick(contactFirst)} ${pick(lastNames)}`;
    return {
      id: generateId(),
      ref: formatRefNumber('LEO-CLI', i + 1),
      companyName,
      displayName: companyName,
      category,
      industry,
      website: `https://demo-${companyName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.example.com`,
      primaryContactName: cName,
      phonePlaceholder: `+91 94${randInt(10, 99)}X XX${randInt(100, 999)}`,
      email: `contact.${i + 1}@example.com`,
      billingAddress: `${randInt(12, 240)} Business Park Road, ${city} (Fictional Address)`,
      city,
      country: 'India',
      paymentTermsDays: pick([15, 30, 45]),
      accountManagerId: employees[7].id, // Harini Raj
      sampleTaxRef: `DEMO-33AA${String(i + 10).padStart(2, '0')}A0000A1Z${i % 9}`,
      preferredComm: pick(['Email', 'Phone', 'Portal']),
      status: i < 20 ? 'Active' : i < 22 ? 'Prospect' : 'Inactive',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 8. Client Contacts (48)
  const contactRoles: ClientContact['role'][] = ['Business Owner', 'Project Sponsor', 'Project Coordinator', 'Technical Contact', 'Finance Contact', 'Authorized Reviewer', 'Support Contact'];
  const clientContacts: ClientContact[] = [];
  clients.forEach((client, i) => {
    clientContacts.push({
      id: generateId(),
      clientId: client.id,
      name: client.primaryContactName,
      designation: 'Managing Director / Sponsor',
      department: 'Executive',
      phonePlaceholder: client.phonePlaceholder,
      email: client.email,
      role: 'Project Sponsor',
      isPrimary: true,
      canApprove: true,
      createdAt: ts,
      updatedAt: ts,
    });
    clientContacts.push({
      id: generateId(),
      clientId: client.id,
      name: `${pick(contactFirst)} ${pick(lastNames)}`,
      designation: pick(['IT Manager', 'Finance Controller', 'Operations Head']),
      department: pick(['IT', 'Finance', 'Operations']),
      phonePlaceholder: `+91 96${randInt(10, 99)}X XX${randInt(100, 999)}`,
      email: `coord.${i + 1}@example.com`,
      role: pick(contactRoles),
      isPrimary: false,
      canApprove: i % 2 === 0,
      createdAt: ts,
      updatedAt: ts,
    });
  });

  // 9. Leads (36)
  const leadStatuses: Lead['status'][] = ['New', 'Contacted', 'Qualified', 'Requirements Recorded', 'Proposal Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold'];
  const stageMap: Record<Lead['status'], Lead['pipelineStage']> = {
    New: 'New Opportunity',
    Contacted: 'Discovery',
    Qualified: 'Discovery',
    'Requirements Recorded': 'Requirements Recorded',
    'Proposal Prepared': 'Proposal Issued',
    Negotiation: 'Negotiation',
    Won: 'Won',
    Lost: 'Lost',
    'On Hold': 'Discovery',
  };
  const services = [
    'Website Development', 'Mobile Application Development', 'Custom Software Development',
    'ERP Development', 'CRM Development', 'E-Commerce Development', 'AI and Automation',
    'UI/UX Design', 'IT Consulting', 'Software Maintenance',
  ];
  const sources = ['Website Enquiry', 'Direct Enquiry', 'Client Referral', 'Business Networking', 'Social Media', 'Existing Client'];
  const leads: Lead[] = Array.from({ length: 36 }).map((_, i) => {
    const status = leadStatuses[i % leadStatuses.length];
    const company = i < 12 ? `${clients[i].companyName} — Phase 2` : `Nova${i + 1} Solutions Pvt Ltd`;
    return {
      id: generateId(),
      ref: formatRefNumber('LEO-LD', i + 1),
      companyName: company,
      contactPerson: `${pick(contactFirst)} ${pick(lastNames)}`,
      phonePlaceholder: `+91 95${randInt(10, 99)}X XX${randInt(100, 999)}`,
      email: `lead.${i + 1}@example.com`,
      industry: pick(['Healthcare', 'Retail', 'Logistics', 'Education', 'Manufacturing', 'E-Commerce', 'Finance']),
      city: pick(['Coimbatore', 'Erode', 'Chennai', 'Bengaluru', 'Hyderabad', 'Madurai', 'Kochi', 'Pune']),
      serviceCategory: pick(services),
      description: 'Fictional business enquiry for end-to-end software solution planning and implementation.',
      estimatedBudgetPaise: randInt(80, 650) * 1000 * 100,
      expectedTimeline: pick(['6 weeks', '8 weeks', '12 weeks', '16 weeks', '6 months']),
      source: pick(sources),
      assignedExecutiveId: employees[7].id,
      followUpDate: fmt(addDays(today, randInt(-5, 20))),
      probabilityPercent: status === 'Won' ? 100 : status === 'Lost' ? 0 : pick([20, 35, 50, 65, 80]),
      status,
      pipelineStage: stageMap[status],
      convertedClientId: status === 'Won' && i < clients.length ? clients[i].id : undefined,
      createdAt: fmt(subDays(today, randInt(2, 90))),
      updatedAt: ts,
    };
  });

  // 10. Projects (18 including all 12 sample projects with exact illustrative values)
  const sampleProjects: [string, number, string, Project['status'], Project['methodology']][] = [
    ['Hospital Operations Management System', 480000, 'ERP Development', 'In Progress', 'Scrum'],
    ['E-Commerce Web Application', 275000, 'E-Commerce Development', 'In Progress', 'Agile'],
    ['Real Estate Lead Management CRM', 185000, 'CRM Development', 'In Progress', 'Kanban'],
    ['Logistics Fleet Management Platform', 550000, 'Custom Software Development', 'In Progress', 'Scrum'],
    ['School Administration ERP', 360000, 'ERP Development', 'Client Review', 'Hybrid'],
    ['Business Automation Workspace', 240000, 'AI and Automation', 'In Progress', 'Agile'],
    ['Mobile Customer Service Application', 420000, 'Mobile Application Development', 'Blocked', 'Scrum'],
    ['Manufacturing Inventory Dashboard', 325000, 'Custom Software Development', 'In Progress', 'Agile'],
    ['Custom Appointment Management System', 95000, 'Website Development', 'Completed', 'Waterfall'],
    ['Corporate Website Redesign', 65000, 'UI/UX Design', 'Completed', 'Kanban'],
    ['AI Workflow Demonstration Platform', 390000, 'AI and Automation', 'Planning', 'Scrum'],
    ['Client Support and Ticketing Portal', 145000, 'Software Maintenance', 'Completed', 'Agile'],
    ['Retail POS & Stock Sync Portal', 295000, 'E-Commerce Development', 'In Progress', 'Scrum'],
    ['Hospitality Booking Engine', 210000, 'Website Development', 'In Progress', 'Agile'],
    ['Travel Itinerary Mobile App', 310000, 'Mobile Application Development', 'Planning', 'Agile'],
    ['Financial Compliance Document Hub', 440000, 'Custom Software Development', 'On Hold', 'Waterfall'],
    ['Diagnostics Lab Reporting System', 265000, 'Healthcare ERP', 'Completed', 'Scrum'],
    ['Vendor Onboarding Portal', 160000, 'Custom Software Development', 'In Progress', 'Kanban'],
  ];

  const commercialModels = ['Fixed Price', 'Milestone Billing', 'Time and Material', 'Monthly Retainer', 'Dedicated Resource'];

  const proposals: Proposal[] = [];
  const contracts: Contract[] = [];
  const projects: Project[] = [];

  sampleProjects.forEach(([name, valueRupees, category, status, methodology], i) => {
    const client = clients[i % clients.length];
    const valuePaise = valueRupees * 100;
    const taxPaise = Math.round(valuePaise * 0.18);
    const propId = generateId();
    const ctrId = generateId();
    const prjId = generateId();
    const startDate = fmt(subDays(today, status === 'Completed' ? 160 : status === 'Planning' ? -5 : randInt(25, 110)));
    const targetEndDate = fmt(addDays(today, status === 'Completed' ? -15 : i === 6 ? -4 : randInt(15, 95)));
    const commercialModel = commercialModels[i % commercialModels.length];

    proposals.push({
      id: propId,
      ref: formatRefNumber('LEO-PRP', i + 1),
      title: `${name} — Proposal`,
      clientId: client.id,
      leadId: leads[i]?.id,
      serviceCategory: category,
      objectives: `Deliver a scalable ${name.toLowerCase()} tailored to ${client.companyName}'s operational workflows.`,
      scopeSummary: 'Discovery, UI/UX design, frontend implementation, QA verification, and handover documentation.',
      deliverables: ['Requirement Specification', 'Interactive UI Prototypes', 'Working Application Demo', 'QA Test Summary', 'Handover Guide'],
      assumptions: 'Client will provide timely review feedback within 3 business days.',
      exclusions: 'Third-party hosting fees, external API subscriptions, and legacy data migration outside agreed scope.',
      estimatedTimeline: '10–14 Weeks',
      commercialModel,
      items: [
        { id: generateId(), description: 'Discovery & UI/UX Architecture', quantity: 1, unitRatePaise: Math.round(valuePaise * 0.2) },
        { id: generateId(), description: 'Core Application Development', quantity: 1, unitRatePaise: Math.round(valuePaise * 0.6) },
        { id: generateId(), description: 'QA Verification & Handover', quantity: 1, unitRatePaise: Math.round(valuePaise * 0.2) },
      ],
      discountPaise: 0,
      taxRatePercent: 18,
      subtotalPaise: valuePaise,
      taxPaise,
      totalPaise: valuePaise + taxPaise,
      paymentTerms: '20% Confirmation, 20% Design, 30% Development, 20% QA, 10% Handover',
      validUntil: fmt(addDays(today, 30)),
      revision: 1,
      status: status === 'Planning' ? 'Approved' : 'Converted',
      createdAt: startDate,
      updatedAt: ts,
    });

    contracts.push({
      id: ctrId,
      ref: formatRefNumber('LEO-CTR', i + 1),
      title: `${name} Agreement`,
      clientId: client.id,
      proposalId: propId,
      agreementType: category.includes('Maintenance') ? 'Maintenance Agreement' : 'Software Development Agreement',
      commercialModel,
      startDate,
      endDate: targetEndDate,
      valuePaise,
      scopeReference: formatRefNumber('LEO-PRP', i + 1),
      paymentSchedule: 'Milestone-based fictional demonstration schedule',
      accountManagerId: employees[7].id,
      renewalReminderDays: 30,
      acceptanceDate: startDate,
      status: status === 'Completed' ? 'Completed' : 'Active',
      createdAt: startDate,
      updatedAt: ts,
    });

    projects.push({
      id: prjId,
      ref: formatRefNumber('LEO-PRJ', i + 1),
      name,
      clientId: client.id,
      proposalId: propId,
      contractId: ctrId,
      branchId: branches[i % branches.length].id,
      departmentId: departments[i % 8].id,
      category,
      description: `Enterprise demonstration delivery project for ${client.companyName}.`,
      approvedScope: `Full module delivery for ${name}, including UI design, core workflows, QA records, and handover docs.`,
      managerId: employees[0].id, // Arjun Kumar
      teamLeadId: employees[2].id, // Karthik Raj
      teamIds: [teams[i % teams.length].id],
      startDate,
      targetEndDate,
      actualEndDate: status === 'Completed' ? targetEndDate : undefined,
      originalBudgetPaise: valuePaise,
      approvedChangeBudgetPaise: 0,
      estimatedMinutes: Math.round((valueRupees / 1500) * 60),
      commercialModel,
      methodology,
      priority: i === 0 || i === 3 || i === 6 ? 'Critical' : i % 3 === 0 ? 'High' : 'Medium',
      status,
      createdAt: startDate,
      updatedAt: ts,
    });
  });

  // Extra draft proposals for pipeline realism
  for (let i = 18; i < 24; i++) {
    const val = randInt(120, 480) * 1000 * 100;
    const tax = Math.round(val * 0.18);
    proposals.push({
      id: generateId(),
      ref: formatRefNumber('LEO-PRP', i + 1),
      title: `${pick(services)} — Draft Quotation`,
      clientId: clients[i % clients.length].id,
      leadId: leads[i]?.id,
      serviceCategory: pick(services),
      objectives: 'Proposed digital transformation scope.',
      scopeSummary: 'Phase 1 planning and prototype delivery.',
      deliverables: ['Scope Document', 'Prototype', 'Rollout Plan'],
      assumptions: 'Subject to final client confirmation.',
      exclusions: 'External cloud hosting and third-party licences.',
      estimatedTimeline: '8 Weeks',
      commercialModel: pick(commercialModels),
      items: [{ id: generateId(), description: 'Phase 1 Delivery', quantity: 1, unitRatePaise: val }],
      discountPaise: 0,
      taxRatePercent: 18,
      subtotalPaise: val,
      taxPaise: tax,
      totalPaise: val + tax,
      paymentTerms: '50% Advance, 50% Delivery',
      validUntil: fmt(addDays(today, randInt(-3, 21))),
      revision: 1,
      status: pick(['Draft', 'Internal Review', 'Issued', 'Negotiation']),
      createdAt: fmt(subDays(today, randInt(1, 20))),
      updatedAt: ts,
    });
  }

  // 11. Milestones (5 per project = 90)
  const milestoneTemplates: [string, string, number][] = [
    ['Project Confirmation & Discovery', 'Discovery', 20],
    ['UI/UX Design Approval', 'UI/UX Design', 20],
    ['Core Development Milestone', 'Frontend Development', 30],
    ['QA & Client Review', 'Quality Assurance', 20],
    ['Final Handover', 'Handover', 10],
  ];
  const milestones: ProjectMilestone[] = [];
  projects.forEach((p) => {
    milestoneTemplates.forEach(([mName, phase, weight], idx) => {
      const done = p.status === 'Completed' || (p.status === 'In Progress' && idx < 2);
      const due = addDays(parseSafe(p.startDate), (idx + 1) * 20);
      milestones.push({
        id: generateId(),
        projectId: p.id,
        name: mName,
        phase,
        plannedStart: fmt(addDays(parseSafe(p.startDate), idx * 20)),
        dueDate: fmt(due),
        completedDate: done ? fmt(subDays(due, 2)) : undefined,
        ownerId: p.managerId,
        weightPercent: weight,
        clientApprovalRequired: idx === 1 || idx === 3 || idx === 4,
        isBillingMilestone: true,
        billingPercent: weight,
        billingAmountPaise: Math.round((p.originalBudgetPaise * weight) / 100),
        invoiced: done && idx < 2,
        status: done ? 'Completed' : p.status === 'Blocked' && idx === 2 ? 'Blocked' : idx === 2 && p.status === 'In Progress' ? 'In Progress' : 'Not Started',
        createdAt: ts,
        updatedAt: ts,
      });
    });
  });

  // 12. Requirements, Change Requests, Risks, Client Approvals
  const requirements: ProjectRequirement[] = [];
  const changeRequests: ChangeRequest[] = [];
  const risks: ProjectRisk[] = [];
  const clientApprovals: ClientApproval[] = [];
  let reqSeq = 1;
  let crSeq = 1;

  projects.forEach((p, idx) => {
    for (let r = 0; r < 3; r++) {
      requirements.push({
        id: generateId(),
        ref: formatRefNumber('LEO-REQ', reqSeq++),
        projectId: p.id,
        title: `${r === 0 ? 'Core Dashboard & KPIs' : r === 1 ? 'Role-based Access Workflow' : 'Export & Reporting Engine'}`,
        description: `Functional requirement record for ${p.name}.`,
        category: r === 0 ? 'Functional Requirement' : r === 1 ? 'Security Requirement' : 'Reporting Requirement',
        priority: r === 0 ? 'High' : 'Medium',
        acceptanceCriteria: 'Meets approved wireframe specifications and passes demo QA checklist.',
        ownerId: p.managerId,
        revision: 1,
        baselineLocked: p.status !== 'Planning',
        status: p.status === 'Completed' ? 'Accepted' : r === 0 ? 'Approved' : 'In Development',
        createdAt: ts,
        updatedAt: ts,
      });
    }

    if (idx < 10) {
      changeRequests.push({
        id: generateId(),
        ref: formatRefNumber('LEO-CR', crSeq++),
        projectId: p.id,
        clientId: p.clientId,
        requestedBy: 'Client Sponsor (Demo)',
        requestDate: fmt(subDays(today, randInt(3, 30))),
        title: idx % 2 === 0 ? 'Additional Excel Export Template' : 'Extended Notification Rules',
        description: 'Client requested enhancement beyond initial baseline scope.',
        reason: 'Operational reporting alignment.',
        estimatedAdditionalMinutes: randInt(12, 32) * 60,
        costImpactPaise: randInt(15, 45) * 1000 * 100,
        scheduleImpactDays: randInt(3, 10),
        reviewerId: employees[0].id,
        commercialApprovalRequired: true,
        appliedToBaseline: idx < 4,
        status: idx < 4 ? 'Approved' : idx < 7 ? 'Approval Pending' : 'Under Assessment',
        createdAt: ts,
        updatedAt: ts,
      });
      if (idx < 4) {
        p.approvedChangeBudgetPaise += changeRequests[changeRequests.length - 1].costImpactPaise;
      }
    }

    if (idx < 12) {
      risks.push({
        id: generateId(),
        projectId: p.id,
        type: idx % 3 === 0 ? 'Issue' : 'Risk',
        title: idx % 2 === 0 ? 'Delayed client feedback on UI screens' : 'Scope ambiguity in reporting module',
        description: 'Tracked project risk/issue requiring scheduled manager review.',
        category: idx % 2 === 0 ? 'Schedule' : 'Scope',
        probability: pick(['Low', 'Medium', 'High']),
        impact: idx === 6 ? 'Critical' : pick(['Medium', 'High']),
        ownerId: p.managerId,
        mitigationPlan: 'Schedule weekly walkthrough and confirm written sign-off dates.',
        reviewDate: fmt(addDays(today, 7)),
        status: p.status === 'Completed' ? 'Closed' : idx % 4 === 0 ? 'Open' : 'Action Planned',
        createdAt: ts,
        updatedAt: ts,
      });
    }

    clientApprovals.push({
      id: generateId(),
      projectId: p.id,
      clientId: p.clientId,
      approvalType: p.status === 'Completed' ? 'Final Handover' : 'UI/UX Design Approval',
      deliverableTitle: p.status === 'Completed' ? `${p.name} Final Sign-off` : `${p.name} Design Screens v1`,
      submittedDate: fmt(subDays(today, 10)),
      dueDate: fmt(addDays(today, p.status === 'Completed' ? -5 : 5)),
      approvedDate: p.status === 'Completed' ? fmt(subDays(today, 6)) : undefined,
      coordinatorId: p.managerId,
      status: p.status === 'Completed' ? 'Recorded Approved' : idx % 3 === 0 ? 'Awaiting Review' : 'Recorded Approved',
      createdAt: ts,
      updatedAt: ts,
    });
  });

  // 13. Epics, Sprints & Tasks
  const epics: Epic[] = [];
  const sprints: Sprint[] = [];
  const tasks: Task[] = [];
  let epSeq = 1;
  let sprSeq = 1;
  let tskSeq = 1;

  const taskTitles = [
    'Design responsive navigation layout', 'Build data table filters and pagination',
    'Implement form validation schema', 'Create detail workspace tabs',
    'Configure printable A4 layout', 'Add Excel and CSV export helper',
    'Review accessibility contrast states', 'Verify mobile drawer navigation',
    'Prepare QA regression checklist', 'Document module architecture summary',
    'Optimize indexed query performance', 'Set up empty and error state views',
  ];

  projects.slice(0, 12).forEach((p, idx) => {
    const ep1: Epic = { id: generateId(), ref: formatRefNumber('LEO-EP', epSeq++), projectId: p.id, title: 'Core Workspace & UX', description: 'Primary user interface and workflows', priority: 'High', status: p.status === 'Completed' ? 'Completed' : 'In Progress', createdAt: ts, updatedAt: ts };
    const ep2: Epic = { id: generateId(), ref: formatRefNumber('LEO-EP', epSeq++), projectId: p.id, title: 'Reporting & QA Hardening', description: 'Exports, reports, and testing', priority: 'Medium', status: p.status === 'Completed' ? 'Completed' : 'Backlog', createdAt: ts, updatedAt: ts };
    epics.push(ep1, ep2);

    const activeSprint: Sprint = {
      id: generateId(),
      ref: formatRefNumber('LEO-SPR', sprSeq++),
      projectId: p.id,
      name: `Sprint ${idx + 1}.1 — Delivery`,
      goal: `Complete core milestone deliverables for ${p.name}`,
      teamId: p.teamIds[0],
      ownerId: p.teamLeadId,
      startDate: fmt(subDays(today, p.status === 'Completed' ? 30 : 6)),
      endDate: fmt(addDays(today, p.status === 'Completed' ? -16 : 8)),
      capacityMinutes: 4800,
      committedStoryPoints: 0,
      committedTaskIds: [],
      addedAfterStartTaskIds: [],
      removedAfterStartTaskIds: [],
      status: p.status === 'Completed' ? 'Completed' : idx < 6 ? 'Active' : 'Planned',
      createdAt: ts,
      updatedAt: ts,
    };

    const statuses: Task['status'][] = ['Backlog', 'To Do', 'In Progress', 'Code Review', 'Testing', 'Done'];
    let committedPts = 0;
    for (let t = 0; t < 10; t++) {
      const taskId = generateId();
      const status: Task['status'] =
        p.status === 'Completed'
          ? 'Done'
          : p.status === 'Blocked' && t === 2
          ? 'Blocked'
          : statuses[t % statuses.length];
      const sp = pick([2, 3, 5, 8]);
      committedPts += sp;
      const task: Task = {
        id: taskId,
        ref: formatRefNumber('LEO-TSK', tskSeq++),
        projectId: p.id,
        epicId: t < 6 ? ep1.id : ep2.id,
        sprintId: t < 8 ? activeSprint.id : undefined,
        title: `${taskTitles[t % taskTitles.length]} (${p.ref})`,
        description: `Scoped engineering task under ${p.name}.`,
        type: t === 0 ? 'Design Task' : t === 8 ? 'Testing Task' : t === 9 ? 'Documentation Task' : 'Feature',
        assigneeId: employees[(idx + t) % 12].id,
        reporterId: p.managerId,
        priority: t === 0 || t === 2 ? 'High' : t === 5 ? 'Critical' : 'Medium',
        estimatedMinutes: pick([240, 360, 480, 720, 960]),
        storyPoints: sp,
        plannedStart: activeSprint.startDate,
        dueDate: fmt(addDays(today, status === 'Done' ? -2 : randInt(-2, 14))),
        completedAt: status === 'Done' ? fmt(subDays(today, randInt(1, 5))) : undefined,
        labels: [pick(['frontend', 'ui-ux', 'qa', 'workflow', 'docs'])],
        dependencyIds: [],
        order: t,
        status,
        createdAt: ts,
        updatedAt: ts,
      };
      tasks.push(task);
      if (t < 8) activeSprint.committedTaskIds.push(taskId);
    }
    activeSprint.committedStoryPoints = committedPts;
    sprints.push(activeSprint);
  });

  // 14. Bugs (28), Test Cases (30), Test Runs (10), Releases (12), Technical Docs (12)
  const bugs: Bug[] = Array.from({ length: 28 }).map((_, i) => {
    const p = projects[i % 10];
    return {
      id: generateId(),
      ref: formatRefNumber('LEO-BUG', i + 1),
      projectId: p.id,
      title: pick([
        'Date filter resets on table pagination',
        'Total alignment overflows at 320px width',
        'Export filename missing project reference',
        'Modal focus trap skips cancel button',
        'Summary card shows stale value after edit',
        'Status badge contrast too soft in dark mode',
      ]),
      description: 'Fictional defect logged during demo QA walkthrough.',
      environmentLabel: pick(['Demo Staging', 'Local Preview', 'UAT Sandbox']),
      buildReference: `demo-v1.${randInt(0, 9)}.${randInt(1, 15)}`,
      reproductionSteps: '1. Open module view. 2. Apply filter. 3. Observe UI state.',
      expectedBehaviour: 'State updates cleanly and persists across navigation.',
      observedBehaviour: 'Minor discrepancy recorded for engineering review.',
      severity: pick(['Critical', 'High', 'Medium', 'Low']),
      priority: pick(['Critical', 'High', 'Medium', 'Low']),
      assigneeId: employees[(i % 6) + 1].id,
      reporterId: employees[5].id, // Meera Lakshmi
      status: pick(['Reported', 'Confirmed', 'Assigned', 'In Progress', 'Fix Recorded', 'Retest Pending', 'Verified', 'Closed']),
      createdAt: fmt(subDays(today, randInt(1, 30))),
      updatedAt: ts,
    };
  });

  const testCases: TestCase[] = Array.from({ length: 30 }).map((_, i) => {
    const p = projects[i % 10];
    return {
      id: generateId(),
      ref: formatRefNumber('LEO-TC', i + 1),
      projectId: p.id,
      module: pick(['Dashboard', 'Clients', 'Proposals', 'Tasks', 'Timesheets', 'Invoices']),
      title: `Verify ${pick(['create', 'update', 'filter', 'export', 'validation'])} flow`,
      category: pick(['Functional', 'UI', 'Integration', 'Regression', 'Accessibility']),
      preconditions: 'Demo workspace is seeded with sample records.',
      steps: 'Open view, submit sample inputs, verify confirmation and persisted record.',
      expectedResult: 'Record updates accurately with zero console errors.',
      priority: pick(['Low', 'Medium', 'High', 'Critical']),
      assigneeId: employees[5].id,
      revision: 1,
      status: 'Ready',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const testRuns: TestRun[] = projects.slice(0, 8).map((p, i) => ({
    id: generateId(),
    ref: formatRefNumber('LEO-TR', i + 1),
    projectId: p.id,
    name: `${p.ref} Demo Regression Run ${i + 1}`,
    startDate: fmt(subDays(today, randInt(2, 18))),
    environmentLabel: 'Local Demo Preview',
    assigneeIds: [employees[5].id],
    results: testCases.slice(i * 3, i * 3 + 3).map((tc, idx) => ({
      testCaseId: tc.id,
      outcome: idx === 2 && i % 3 === 0 ? 'Failed — Demo Record' : 'Passed — Demo Record',
      executedAt: fmt(subDays(today, 1)),
    })),
    status: i < 5 ? 'Completed' : 'In Progress',
    createdAt: ts,
    updatedAt: ts,
  }));

  const releases: Release[] = projects.slice(0, 12).map((p, i) => ({
    id: generateId(),
    ref: formatRefNumber('LEO-REL', i + 1),
    projectId: p.id,
    version: `v1.${i}.0-demo`,
    title: `${p.name} Milestone Release`,
    plannedDate: fmt(addDays(today, p.status === 'Completed' ? -15 : randInt(5, 45))),
    releasedDate: p.status === 'Completed' ? fmt(subDays(today, 15)) : undefined,
    environmentLabel: 'Demonstration Release Record',
    coordinatorId: employees[6].id,
    includedTaskIds: tasks.filter((t) => t.projectId === p.id).slice(0, 3).map((t) => t.id),
    includedBugIds: bugs.filter((b) => b.projectId === p.id).slice(0, 1).map((b) => b.id),
    releaseNotes: 'Demonstration release notes — no external deployment triggered.',
    readinessChecks: [
      { label: 'Core requirements reviewed', done: true },
      { label: 'Demo QA checklist completed', done: p.status === 'Completed' || i % 2 === 0 },
      { label: 'Client acceptance recorded', done: p.status === 'Completed' },
      { label: 'Handover documentation ready', done: p.status === 'Completed' },
    ],
    status: p.status === 'Completed' ? 'Released — Demo Record' : pick(['Planned', 'In Preparation', 'Testing', 'Approval Pending']),
    createdAt: ts,
    updatedAt: ts,
  }));

  const technicalDocuments: TechnicalDocument[] = projects.slice(0, 12).map((p, i) => ({
    id: generateId(),
    projectId: p.id,
    category: pick(['Project Requirement Document', 'Architecture Summary', 'Design Reference', 'Release Notes', 'User Guide']),
    title: `${p.name} — Technical Overview`,
    revision: 1,
    authorId: employees[2].id,
    reviewerId: employees[0].id,
    content: `# ${p.name}\n\nFictional technical documentation reference stored locally in IndexedDB.\n\n- Methodology: ${p.methodology}\n- Commercial Model: ${p.commercialModel}\n- No secrets or production credentials stored.`,
    status: p.status === 'Completed' ? 'Approved' : 'In Review',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 15. Resource Allocations (40)
  const resourceAllocations: ResourceAllocation[] = [];
  projects.slice(0, 14).forEach((p, i) => {
    for (let m = 0; m < 3; m++) {
      const emp = employees[(i * 2 + m) % 24];
      const pct = pick([25, 50, 75, 100]);
      resourceAllocations.push({
        id: generateId(),
        employeeId: emp.id,
        projectId: p.id,
        projectRole: emp.designation,
        startDate: p.startDate,
        endDate: p.targetEndDate,
        plannedMinutesPerWeek: Math.round((emp.standardWeeklyMinutes * pct) / 100),
        allocationPercent: pct,
        billable: emp.designation !== 'HR Executive',
        costRateSnapshotPaise: emp.internalCostRatePaisePerHour,
        managerId: p.managerId,
        status: p.status === 'Completed' ? 'Completed' : 'Active',
        createdAt: ts,
        updatedAt: ts,
      });
    }
  });

  // 16. Timesheets (180 entries)
  const timesheets: TimesheetEntry[] = [];
  let tmSeq = 1;
  for (let i = 0; i < 180; i++) {
    const emp = employees[i % 20];
    const p = projects[i % 14];
    const workDate = fmt(subDays(today, randInt(0, 45)));
    const status: TimesheetEntry['status'] = i < 110 ? 'Approved' : i < 140 ? 'Billed' : i < 165 ? 'Submitted' : 'Draft';
    timesheets.push({
      id: generateId(),
      ref: formatRefNumber('LEO-TM', tmSeq++),
      employeeId: emp.id,
      workDate,
      projectId: p.id,
      taskId: tasks.find((t) => t.projectId === p.id)?.id,
      durationMinutes: pick([120, 180, 240, 360, 480]),
      billable: i % 5 !== 0,
      description: pick(['Feature implementation', 'UI design & review', 'Bug investigation & QA', 'Client review meeting', 'Documentation update']),
      billingRateSnapshotPaise: emp.billingRatePaisePerHour,
      costRateSnapshotPaise: emp.internalCostRatePaisePerHour,
      billed: status === 'Billed',
      status,
      reviewerId: employees[0].id,
      createdAt: workDate,
      updatedAt: ts,
    });
  }

  // 17. Holidays, Leave Types, Leave Requests, Attendance, Performance, Payroll
  const year = today.getFullYear();
  const holidays: Holiday[] = [
    { id: generateId(), name: 'Republic Day', date: `${year}-01-26`, category: 'National', status: 'Active', createdAt: ts, updatedAt: ts },
    { id: generateId(), name: 'Tamil New Year', date: `${year}-04-14`, category: 'Regional', status: 'Active', createdAt: ts, updatedAt: ts },
    { id: generateId(), name: 'Labour Day', date: `${year}-05-01`, category: 'National', status: 'Active', createdAt: ts, updatedAt: ts },
    { id: generateId(), name: 'Independence Day', date: `${year}-08-15`, category: 'National', status: 'Active', createdAt: ts, updatedAt: ts },
    { id: generateId(), name: 'Gandhi Jayanti', date: `${year}-10-02`, category: 'National', status: 'Active', createdAt: ts, updatedAt: ts },
    { id: generateId(), name: 'Deepavali', date: `${year}-11-01`, category: 'National', status: 'Active', createdAt: ts, updatedAt: ts },
    { id: generateId(), name: 'Christmas Day', date: `${year}-12-25`, category: 'National', status: 'Active', createdAt: ts, updatedAt: ts },
  ];

  const leaveTypes: LeaveType[] = [
    { id: generateId(), name: 'Casual Leave', code: 'CL', annualAllowanceDays: 12, isPaid: true, carryForwardAllowed: false, status: 'Active', createdAt: ts, updatedAt: ts },
    { id: generateId(), name: 'Sick Leave', code: 'SL', annualAllowanceDays: 10, isPaid: true, carryForwardAllowed: false, status: 'Active', createdAt: ts, updatedAt: ts },
    { id: generateId(), name: 'Earned Leave', code: 'EL', annualAllowanceDays: 15, isPaid: true, carryForwardAllowed: true, status: 'Active', createdAt: ts, updatedAt: ts },
    { id: generateId(), name: 'Compensatory Leave', code: 'COMP', annualAllowanceDays: 6, isPaid: true, carryForwardAllowed: false, status: 'Active', createdAt: ts, updatedAt: ts },
    { id: generateId(), name: 'Unpaid Leave', code: 'LOP', annualAllowanceDays: 0, isPaid: false, carryForwardAllowed: false, status: 'Active', createdAt: ts, updatedAt: ts },
  ];

  const leaveRequests: LeaveRequest[] = Array.from({ length: 24 }).map((_, i) => {
    const sDate = addDays(today, randInt(-20, 20));
    const days = pick([1, 2, 3]);
    return {
      id: generateId(),
      ref: formatRefNumber('LEO-LV', i + 1),
      employeeId: employees[i % 24].id,
      leaveTypeId: leaveTypes[i % leaveTypes.length].id,
      startDate: fmt(sDate),
      endDate: fmt(addDays(sDate, days - 1)),
      durationType: 'Full Day',
      requestedDays: days,
      reason: 'Personal / family schedule (Fictional record)',
      approverId: employees[9].id,
      status: i < 12 ? 'Approved' : i < 19 ? 'Submitted' : i < 22 ? 'Rejected' : 'Draft',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const attendance: AttendanceRecord[] = [];
  for (let d = 0; d < 10; d++) {
    const dt = subDays(today, d);
    if (dt.getDay() === 0 || dt.getDay() === 6) continue;
    employees.slice(0, 18).forEach((emp, i) => {
      const status: AttendanceRecord['status'] = i % 9 === 0 ? 'Work From Home' : i % 14 === 0 ? 'Half Day' : 'Present';
      attendance.push({
        id: generateId(),
        employeeId: emp.id,
        date: fmt(dt),
        shiftName: 'General (09:30–18:30)',
        checkIn: '09:30',
        checkOut: status === 'Half Day' ? '13:30' : '18:30',
        breakMinutes: status === 'Half Day' ? 0 : 60,
        workingMinutes: status === 'Half Day' ? 240 : 480,
        status,
        approvalStatus: d > 1 ? 'Approved' : 'Pending',
        createdAt: ts,
        updatedAt: ts,
      });
    });
  }

  const performanceReviews: PerformanceReview[] = employees.slice(0, 12).map((emp, i) => ({
    id: generateId(),
    employeeId: emp.id,
    reviewPeriod: `H2 ${year}`,
    reviewerId: employees[0].id,
    objectives: 'Deliver assigned project modules with clean documentation and consistent collaboration.',
    achievements: 'Contributed to key client milestones and supported QA walkthroughs.',
    selfAssessment: 'Completed planned tasks and improved domain knowledge.',
    managerAssessment: 'Strong team contribution; continue mentoring junior colleagues.',
    developmentGoals: 'Deepen architecture reviews and automated testing coverage.',
    feedback: 'Human-reviewed demonstration performance record.',
    followUpDate: fmt(addDays(today, 90)),
    status: i < 5 ? 'Closed' : i < 9 ? 'Manager Review' : 'Self-Assessment Submitted',
    createdAt: ts,
    updatedAt: ts,
  }));

  const currentPeriod = format(today, 'yyyy-MM');
  const prevPeriod = format(subDays(today, 30), 'yyyy-MM');
  const payrollRecords: PayrollRecord[] = [];
  let payrSeq = 1;
  [prevPeriod, currentPeriod].forEach((period, pIdx) => {
    employees.slice(0, 20).forEach((emp) => {
      const allowances = Math.round(emp.demoMonthlySalaryPaise * 0.15);
      const deductions = Math.round(emp.demoMonthlySalaryPaise * 0.08);
      const gross = emp.demoMonthlySalaryPaise + allowances;
      payrollRecords.push({
        id: generateId(),
        ref: formatRefNumber('LEO-PAYR', payrSeq++),
        employeeId: emp.id,
        payPeriod: period,
        workingDays: 22,
        paidDays: 22,
        baseSalaryPaise: emp.demoMonthlySalaryPaise,
        allowancesPaise: allowances,
        bonusPaise: 0,
        deductionsPaise: deductions,
        grossPaise: gross,
        netPayablePaise: gross - deductions,
        status: pIdx === 0 ? 'Recorded Paid — Demo' : 'Approved',
        notes: 'Fictional demonstration payroll — no real disbursement.',
        createdAt: ts,
        updatedAt: ts,
      });
    });
  });

  // 18. Recruitment, Onboarding, Offboarding
  const jobOpenings: JobOpening[] = [
    { id: generateId(), ref: 'LEO-JOB-0001', departmentId: deptByCode('FE').id, designation: 'Senior React Developer', employmentType: 'Full-Time', openings: 2, requiredSkills: ['React', 'TypeScript', 'Tailwind CSS'], salaryRangeMinPaise: 7000000, salaryRangeMaxPaise: 11000000, hiringManagerId: employees[0].id, targetClosingDate: fmt(addDays(today, 25)), status: 'Open', createdAt: ts, updatedAt: ts },
    { id: generateId(), ref: 'LEO-JOB-0002', departmentId: deptByCode('QA').id, designation: 'QA Automation Engineer', employmentType: 'Full-Time', openings: 1, requiredSkills: ['Playwright', 'Testing', 'TypeScript'], salaryRangeMinPaise: 5000000, salaryRangeMaxPaise: 8000000, hiringManagerId: employees[5].id, targetClosingDate: fmt(addDays(today, 30)), status: 'Open', createdAt: ts, updatedAt: ts },
    { id: generateId(), ref: 'LEO-JOB-0003', departmentId: deptByCode('UX').id, designation: 'Product Designer', employmentType: 'Full-Time', openings: 1, requiredSkills: ['Figma', 'UI Systems'], salaryRangeMinPaise: 5500000, salaryRangeMaxPaise: 8500000, hiringManagerId: employees[3].id, targetClosingDate: fmt(addDays(today, 20)), status: 'Open', createdAt: ts, updatedAt: ts },
    { id: generateId(), ref: 'LEO-JOB-0004', departmentId: deptByCode('AI').id, designation: 'Automation Engineer', employmentType: 'Contract', openings: 2, requiredSkills: ['Python', 'Automation'], salaryRangeMinPaise: 6500000, salaryRangeMaxPaise: 10000000, hiringManagerId: employees[10].id, targetClosingDate: fmt(addDays(today, 40)), status: 'Open', createdAt: ts, updatedAt: ts },
  ];

  const candidates: Candidate[] = Array.from({ length: 14 }).map((_, i) => ({
    id: generateId(),
    ref: formatRefNumber('LEO-CND', i + 1),
    fullName: `${pick(firstNames)} ${pick(lastNames)}`,
    contactPlaceholder: `+91 93${randInt(10, 99)}X XX${randInt(100, 999)}`,
    email: `candidate.${i + 1}@example.com`,
    jobOpeningId: jobOpenings[i % jobOpenings.length].id,
    skills: [pick(skillPool), pick(skillPool)],
    experienceYears: randInt(2, 7),
    source: pick(['Referral', 'Career Portal', 'Networking']),
    interviewDate: fmt(addDays(today, randInt(-3, 10))),
    recruiterId: employees[9].id,
    status: pick(['Applied', 'Screening', 'Interview Scheduled', 'Interview Completed', 'Decision Pending', 'Recorded Offer']),
    createdAt: ts,
    updatedAt: ts,
  }));

  const onboardingRecords: OnboardingRecord[] = employees.slice(36, 40).map((emp) => ({
    id: generateId(),
    employeeId: emp.id,
    joiningDate: emp.joiningDate,
    coordinatorId: employees[9].id,
    items: [
      { id: generateId(), label: 'Employee record created', ownerRole: 'HR', completed: true, completedAt: emp.joiningDate },
      { id: generateId(), label: 'Department & manager assigned', ownerRole: 'HR', completed: true, completedAt: emp.joiningDate },
      { id: generateId(), label: 'Company policy acknowledgement recorded', ownerRole: 'HR', completed: true },
      { id: generateId(), label: 'IT asset allocation recorded', ownerRole: 'Admin', completed: false },
      { id: generateId(), label: 'Project orientation scheduled', ownerRole: 'PM', completed: false },
    ],
    status: 'In Progress',
    createdAt: ts,
    updatedAt: ts,
  }));

  const offboardingRecords: OffboardingRecord[] = [
    {
      id: generateId(),
      employeeId: employees[41].id,
      exitDate: fmt(addDays(today, 14)),
      coordinatorId: employees[9].id,
      handoverEmployeeId: employees[2].id,
      items: [
        { id: generateId(), label: 'Exit record prepared', ownerRole: 'HR', completed: true },
        { id: generateId(), label: 'Project handover documented', ownerRole: 'PM', completed: false },
        { id: generateId(), label: 'Assigned tasks reassigned', ownerRole: 'TL', completed: false },
        { id: generateId(), label: 'Company asset return verified', ownerRole: 'Admin', completed: false },
        { id: generateId(), label: 'Final settlement review recorded', ownerRole: 'Finance', completed: false },
      ],
      status: 'In Progress',
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  // 19. Support, SLA, Maintenance Contracts & Recurring Services
  const slaPlans: SLAPlan[] = [
    { id: generateId(), name: 'Enterprise Priority SLA', priority: 'Critical', responseTargetMinutes: 60, resolutionTargetMinutes: 240, businessHoursStart: '09:00', businessHoursEnd: '18:30', workingDays: [1, 2, 3, 4, 5], notes: 'Demo SLA plan for critical issues', createdAt: ts, updatedAt: ts },
    { id: generateId(), name: 'Standard Business SLA', priority: 'High', responseTargetMinutes: 240, resolutionTargetMinutes: 960, businessHoursStart: '09:00', businessHoursEnd: '18:30', workingDays: [1, 2, 3, 4, 5], notes: 'Demo SLA plan for high priority', createdAt: ts, updatedAt: ts },
    { id: generateId(), name: 'Routine Support SLA', priority: 'Medium', responseTargetMinutes: 480, resolutionTargetMinutes: 1920, businessHoursStart: '09:00', businessHoursEnd: '18:30', workingDays: [1, 2, 3, 4, 5], createdAt: ts, updatedAt: ts },
  ];

  const maintenanceContracts: MaintenanceContract[] = clients.slice(0, 10).map((client, i) => ({
    id: generateId(),
    ref: formatRefNumber('LEO-AMC', i + 1),
    clientId: client.id,
    projectIds: projects[i] ? [projects[i].id] : [],
    contractType: pick(['Website AMC', 'Software Maintenance', 'Application Maintenance', 'Managed IT Support']),
    startDate: fmt(subDays(today, 120)),
    expiryDate: fmt(addDays(today, i < 3 ? 18 : randInt(60, 240))),
    valuePaise: randInt(48, 180) * 1000 * 100,
    includedMinutes: 1200,
    consumedMinutes: randInt(240, 1080),
    coveredCategories: ['Software Issue', 'Website Issue', 'Maintenance Request', 'General Technical Support'],
    slaPlanId: slaPlans[i % slaPlans.length].id,
    billingFrequency: pick(['Monthly', 'Quarterly', 'Annually']),
    renewalReminderDays: 30,
    accountManagerId: employees[7].id,
    status: i < 3 ? 'Expiring Soon' : 'Active',
    createdAt: ts,
    updatedAt: ts,
  }));

  const supportTickets: SupportTicket[] = Array.from({ length: 30 }).map((_, i) => {
    const client = clients[i % clients.length];
    const submitted = subDays(today, randInt(0, 25));
    const priority = pick(['Critical', 'High', 'Medium', 'Low'] as const);
    return {
      id: generateId(),
      ref: formatRefNumber('LEO-SUP', i + 1),
      clientId: client.id,
      projectId: projects[i % projects.length].id,
      title: pick([
        'Dashboard export timing out on large date range',
        'Mobile menu spacing adjustment requested',
        'Clarification on invoice tax breakdown',
        'User role update request for new coordinator',
        'Report PDF header alignment review',
        'Scheduled maintenance checklist query',
      ]),
      description: 'Fictional client support request tracked in local browser storage.',
      category: pick(['Software Issue', 'Website Issue', 'Account Assistance', 'Maintenance Request', 'Feature Request']),
      priority,
      assigneeId: employees[8].id, // Vishal Anand
      slaPlanId: slaPlans[i % slaPlans.length].id,
      maintenanceContractId: maintenanceContracts[i % maintenanceContracts.length]?.id,
      submittedAt: submitted.toISOString(),
      firstResponseDueAt: addDays(submitted, 1).toISOString(),
      resolutionDueAt: addDays(submitted, 3).toISOString(),
      status: i < 12 ? 'Open' : i < 18 ? 'In Progress' : i < 22 ? 'Awaiting Client' : i < 28 ? 'Resolved' : 'Closed',
      createdAt: submitted.toISOString(),
      updatedAt: ts,
    };
  });

  const supportWorkOrders: SupportWorkOrder[] = supportTickets.slice(0, 10).map((t, i) => ({
    id: generateId(),
    ref: formatRefNumber('LEO-WO', i + 1),
    clientId: t.clientId,
    projectId: t.projectId,
    ticketId: t.id,
    engineerId: employees[8].id,
    scope: `Investigate and document resolution for ${t.ref}`,
    scheduledDate: fmt(addDays(today, randInt(-5, 7))),
    estimatedMinutes: pick([120, 180, 240]),
    recordedMinutes: pick([90, 120, 180]),
    contractCovered: i % 2 === 0,
    billable: i % 2 !== 0,
    status: i < 5 ? 'Completed' : 'In Progress',
    createdAt: ts,
    updatedAt: ts,
  }));

  const recurringServices: RecurringService[] = clients.slice(0, 12).map((client, i) => ({
    id: generateId(),
    ref: formatRefNumber('LEO-REC', i + 1),
    clientId: client.id,
    projectId: projects[i]?.id,
    serviceType: pick(['Website Maintenance', 'Application Maintenance', 'Technical Support', 'Consulting Retainer']),
    startDate: fmt(subDays(today, 90)),
    endDate: fmt(addDays(today, 270)),
    billingInterval: i % 3 === 0 ? 'Quarterly' : 'Monthly',
    amountPaise: randInt(15, 65) * 1000 * 100,
    nextBillingDate: fmt(addDays(today, randInt(-2, 20))),
    nextRenewalDate: fmt(addDays(today, randInt(15, 180))),
    coordinatorId: employees[8].id,
    status: 'Active',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 20. Vendors, Assets, Asset Assignments, Software Subscriptions
  const vendors: Vendor[] = [
    ['CloudSphere Hosting (Demo)', 'Cloud Services', 'Chennai'],
    ['ByteCore Hardware Supply', 'Hardware', 'Coimbatore'],
    ['DesignSuite Licensing', 'Software Subscriptions', 'Bengaluru'],
    ['Apex Freelance Guild', 'Freelance Development', 'Hyderabad'],
    ['Metro Workspace Leasing', 'Office Rent', 'Coimbatore'],
    ['NetLink Fibre Services', 'Utilities', 'Chennai'],
    ['PixelCraft Studio', 'Design Services', 'Bengaluru'],
    ['SecureTest QA Lab', 'Contract Resources', 'Pune'],
  ].map(([name, category, city], i) => ({
    id: generateId(),
    ref: formatRefNumber('LEO-VND', i + 1),
    name,
    category,
    contactPerson: `${pick(contactFirst)} ${pick(lastNames)}`,
    phonePlaceholder: `+91 91${randInt(10, 99)}X XX${randInt(100, 999)}`,
    email: `vendor.${i + 1}@example.com`,
    address: `${city}, India (Fictional Address)`,
    paymentTermsDays: 30,
    preferred: i < 4,
    createdAt: ts,
    updatedAt: ts,
  }));

  const assetCategories = ['Laptop', 'Monitor', 'Desktop Computer', 'Test Mobile Device', 'Headset', 'Keyboard', 'Tablet'];
  const assets: Asset[] = Array.from({ length: 32 }).map((_, i) => {
    const assignedEmp = i < 22 ? employees[i] : undefined;
    return {
      id: generateId(),
      ref: formatRefNumber('LEO-AST', i + 1),
      name: `${pick(['ProBook 14', 'UltraSharp 27"', 'ThinkStation S3', 'Demo Test Phone', 'Studio Headset', 'Mech Keyboard'])} #${i + 1}`,
      category: assetCategories[i % assetCategories.length],
      brand: pick(['Generic-A', 'Generic-B', 'DemoTech', 'WorkPro']),
      model: `Series-${randInt(200, 900)}`,
      serialNumber: `DEMO-SN-${String(i + 1001).padStart(5, '0')}`,
      purchaseDate: fmt(subDays(today, randInt(60, 700))),
      purchaseCostPaise: randInt(8, 95) * 1000 * 100,
      vendorId: vendors[1].id,
      branchId: branches[i % branches.length].id,
      condition: i === 29 ? 'Needs Repair' : 'Good',
      warrantyExpiry: fmt(addDays(today, randInt(30, 500))),
      assignedEmployeeId: assignedEmp?.id,
      status: i === 29 ? 'Under Repair' : assignedEmp ? 'Assigned' : 'Available',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const assetAssignments: AssetAssignment[] = assets
    .filter((a) => a.assignedEmployeeId)
    .map((a) => ({
      id: generateId(),
      assetId: a.id,
      employeeId: a.assignedEmployeeId!,
      branchId: a.branchId,
      assignedDate: fmt(subDays(today, randInt(30, 240))),
      conditionAtIssue: 'Good',
      createdAt: ts,
      updatedAt: ts,
    }));

  const softwareSubscriptions: SoftwareSubscription[] = [
    ['Design Prototyping Suite', 'Design Tools', 12, 18000],
    ['Collaborative Docs Platform', 'Collaboration Software', 45, 32000],
    ['Cloud Sandbox Environment', 'Cloud Services', 5, 45000],
    ['Project Planning Workspace', 'Project Management Tools', 35, 24000],
    ['Demo Domain & DNS Bundle', 'Domain Registration', 8, 9500],
    ['Analytics Reporting Suite', 'Other Business Software', 10, 15000],
    ['IDE Team Licence Pack', 'Development Tools', 25, 28000],
    ['Automated QA Runner Plan', 'Development Tools', 6, 19500],
  ].map(([name, category, seats, cost], i) => ({
    id: generateId(),
    ref: formatRefNumber('LEO-SUB', i + 1),
    name: String(name),
    vendorId: vendors[i % vendors.length].id,
    category: String(category),
    planLabel: 'Team Demo Plan',
    seats: Number(seats),
    assignedEmployeeIds: employees.slice(0, Math.min(8, Number(seats))).map((e) => e.id),
    startDate: fmt(subDays(today, 220)),
    renewalDate: fmt(addDays(today, i < 3 ? 16 : randInt(45, 200))),
    billingFrequency: i % 2 === 0 ? 'Annually' : 'Monthly',
    costPaise: Number(cost) * 100,
    isLicence: i >= 6,
    status: i < 3 ? 'Expiring Soon' : 'Active',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 21. Invoices (36), Payments (28), Vendor Expenses (24), Reimbursements (16), Vendor Payments (12)
  const invoices: Invoice[] = [];
  const customerPayments: CustomerPayment[] = [];
  let invSeq = 1;
  let paySeq = 1;

  projects.slice(0, 18).forEach((p, i) => {
    // Issue 2 invoices per project across realistic dates
    for (let k = 0; k < 2; k++) {
      const subtotal = Math.round(p.originalBudgetPaise * (k === 0 ? 0.25 : 0.3));
      const tax = Math.round(subtotal * 0.18);
      const total = subtotal + tax;
      const invDate = subDays(today, k === 0 ? 50 - (i % 15) : 18 - (i % 10));
      const dueDate = addDays(invDate, 15);
      const isPaid = k === 0 || p.status === 'Completed';
      const isPartial = !isPaid && i % 3 === 0;
      const paid = isPaid ? total : isPartial ? Math.round(total * 0.5) : 0;
      const invStatus: Invoice['status'] = isPaid
        ? 'Paid'
        : isPartial
        ? 'Partially Paid'
        : fmt(dueDate) < fmt(today)
        ? 'Overdue'
        : 'Unpaid';

      const invId = generateId();
      invoices.push({
        id: invId,
        ref: formatRefNumber('LEO-INV', invSeq++),
        clientId: p.clientId,
        projectId: p.id,
        contractId: p.contractId,
        category: k === 0 ? 'Project Milestone' : p.commercialModel === 'Time and Material' ? 'Time-and-Material Work' : 'Fixed-Price Project',
        invoiceDate: fmt(invDate),
        dueDate: fmt(dueDate),
        items: [
          {
            id: generateId(),
            description: `${p.name} — ${k === 0 ? 'Discovery & Design Milestone' : 'Development Milestone'}`,
            quantity: 1,
            unitRatePaise: subtotal,
            amountPaise: subtotal,
          },
        ],
        subtotalPaise: subtotal,
        discountPaise: 0,
        taxRatePercent: 18,
        taxPaise: tax,
        totalPaise: total,
        creditNotePaise: 0,
        paidPaise: paid,
        status: invStatus,
        notes: 'Fictional demonstration invoice — no real payment processed.',
        createdAt: fmt(invDate),
        updatedAt: ts,
      });

      if (paid > 0) {
        customerPayments.push({
          id: generateId(),
          ref: formatRefNumber('LEO-PAY', paySeq++),
          clientId: p.clientId,
          paymentDate: fmt(addDays(invDate, 7)),
          amountPaise: paid,
          method: pick(['Bank Transfer', 'UPI', 'Cheque']),
          referencePlaceholder: `DEMO-UTR-${randInt(100000, 999999)}`,
          allocations: [{ invoiceId: invId, amountPaise: paid }],
          createdAt: fmt(addDays(invDate, 7)),
          updatedAt: ts,
        });
      }
    }
  });

  const vendorExpenses: VendorExpense[] = Array.from({ length: 24 }).map((_, i) => {
    const amount = randInt(8, 55) * 1000 * 100;
    const paid = i < 16 ? amount : i < 20 ? Math.round(amount * 0.5) : 0;
    return {
      id: generateId(),
      ref: formatRefNumber('LEO-EXP', i + 1),
      vendorId: vendors[i % vendors.length].id,
      date: fmt(subDays(today, randInt(2, 60))),
      category: pick(['Cloud Services', 'Software Tools', 'Freelance Development', 'Design Services', 'Office Rent', 'Hardware', 'Utilities']),
      amountPaise: amount,
      paidPaise: paid,
      projectId: projects[i % projects.length].id,
      departmentId: departments[i % departments.length].id,
      branchId: branches[i % branches.length].id,
      description: 'Fictional operational/project vendor expense record.',
      approvalStatus: 'Approved',
      paymentStatus: paid >= amount ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Unpaid',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const reimbursements: Reimbursement[] = Array.from({ length: 14 }).map((_, i) => ({
    id: generateId(),
    ref: formatRefNumber('LEO-RMB', i + 1),
    employeeId: employees[i % 16].id,
    projectId: projects[i % 10].id,
    category: pick(['Travel', 'Client Meeting', 'Software Tool', 'Office Supplies']),
    expenseDate: fmt(subDays(today, randInt(2, 40))),
    amountPaise: randInt(12, 85) * 100 * 100,
    description: 'Fictional employee reimbursement claim.',
    approverId: employees[11].id,
    status: i < 6 ? 'Recorded Reimbursed' : i < 10 ? 'Approved' : 'Submitted',
    createdAt: ts,
    updatedAt: ts,
  }));

  const vendorPayments: VendorPayment[] = vendorExpenses
    .filter((e) => e.paidPaise > 0)
    .slice(0, 12)
    .map((e, i) => ({
      id: generateId(),
      ref: formatRefNumber('LEO-VPAY', i + 1),
      vendorId: e.vendorId!,
      paymentDate: e.date,
      amountPaise: e.paidPaise,
      method: 'Bank Transfer',
      allocations: [{ expenseId: e.id, amountPaise: e.paidPaise }],
      referencePlaceholder: `DEMO-VP-${randInt(10000, 99999)}`,
      createdAt: ts,
      updatedAt: ts,
    }));

  // 22. Documents & Notifications
  const documents: DocumentRecord[] = [
    ...proposals.slice(0, 5).map((p) => ({
      id: generateId(),
      title: `${p.ref} — ${p.title}`,
      category: 'Proposal',
      relatedType: 'proposal',
      relatedId: p.id,
      notes: 'Generated demonstration proposal record.',
      createdAt: ts,
      updatedAt: ts,
    })),
    ...invoices.slice(0, 6).map((inv) => ({
      id: generateId(),
      title: `${inv.ref} — Client Invoice`,
      category: 'Invoice',
      relatedType: 'invoice',
      relatedId: inv.id,
      notes: 'Generated demonstration invoice record.',
      createdAt: ts,
      updatedAt: ts,
    })),
  ];

  const notifications: NotificationItem[] = [
    { id: generateId(), dedupeKey: 'seed-blocked-prj', title: 'Project Blocked: Mobile Customer Service App', message: 'Core development milestone requires review.', category: 'Project', severity: 'critical', targetRoute: '/projects', read: false, createdAt: ts, updatedAt: ts },
    { id: generateId(), dedupeKey: 'seed-overdue-inv', title: 'Overdue Invoices Require Follow-up', message: 'Review outstanding receivables in Collections.', category: 'Finance', severity: 'warning', targetRoute: '/collections', read: false, createdAt: ts, updatedAt: ts },
    { id: generateId(), dedupeKey: 'seed-amc-renewal', title: '3 Maintenance Contracts Expiring Soon', message: 'Contracts approaching renewal within 30 days.', category: 'Support', severity: 'warning', targetRoute: '/renewals', read: false, createdAt: ts, updatedAt: ts },
    { id: generateId(), dedupeKey: 'seed-sub-renewal', title: '3 Software Subscriptions Due for Renewal', message: 'Check seat counts before renewal date.', category: 'Assets', severity: 'info', targetRoute: '/subscriptions', read: false, createdAt: ts, updatedAt: ts },
    { id: generateId(), dedupeKey: 'seed-approvals', title: 'Client Approvals Awaiting Review', message: 'Pending design and milestone sign-offs.', category: 'Project', severity: 'info', targetRoute: '/client-approvals', read: false, createdAt: ts, updatedAt: ts },
    { id: generateId(), dedupeKey: 'seed-timesheets', title: 'Submitted Timesheets Pending Approval', message: 'Review team hours for billing eligibility.', category: 'Workforce', severity: 'info', targetRoute: '/timesheets', read: false, createdAt: ts, updatedAt: ts },
  ];

  // Persist everything in bulk (guarded atomically inside the transaction)
  await db.transaction('rw', db.tables, async () => {
    if (!force && (await db.branches.count()) > 0) {
      return;
    }
    await db.branches.bulkPut(branches);
    await db.departments.bulkPut(departments);
    await db.teams.bulkPut(teams);
    await db.employees.bulkPut(employees);
    await db.employeeSkills.bulkPut(employeeSkills);
    await db.holidays.bulkPut(holidays);
    await db.leaveTypes.bulkPut(leaveTypes);
    await db.leaveRequests.bulkPut(leaveRequests);
    await db.attendance.bulkPut(attendance);
    await db.performanceReviews.bulkPut(performanceReviews);
    await db.payrollRecords.bulkPut(payrollRecords);
    await db.jobOpenings.bulkPut(jobOpenings);
    await db.candidates.bulkPut(candidates);
    await db.onboardingRecords.bulkPut(onboardingRecords);
    await db.offboardingRecords.bulkPut(offboardingRecords);

    await db.clients.bulkPut(clients);
    await db.clientContacts.bulkPut(clientContacts);
    await db.leads.bulkPut(leads);
    await db.proposals.bulkPut(proposals);
    await db.contracts.bulkPut(contracts);

    await db.projects.bulkPut(projects);
    await db.milestones.bulkPut(milestones);
    await db.requirements.bulkPut(requirements);
    await db.changeRequests.bulkPut(changeRequests);
    await db.risks.bulkPut(risks);
    await db.clientApprovals.bulkPut(clientApprovals);

    await db.epics.bulkPut(epics);
    await db.sprints.bulkPut(sprints);
    await db.tasks.bulkPut(tasks);
    await db.bugs.bulkPut(bugs);
    await db.testCases.bulkPut(testCases);
    await db.testRuns.bulkPut(testRuns);
    await db.releases.bulkPut(releases);
    await db.technicalDocuments.bulkPut(technicalDocuments);

    await db.resourceAllocations.bulkPut(resourceAllocations);
    await db.timesheets.bulkPut(timesheets);

    await db.slaPlans.bulkPut(slaPlans);
    await db.maintenanceContracts.bulkPut(maintenanceContracts);
    await db.supportTickets.bulkPut(supportTickets);
    await db.supportWorkOrders.bulkPut(supportWorkOrders);
    await db.recurringServices.bulkPut(recurringServices);

    await db.vendors.bulkPut(vendors);
    await db.assets.bulkPut(assets);
    await db.assetAssignments.bulkPut(assetAssignments);
    await db.softwareSubscriptions.bulkPut(softwareSubscriptions);

    await db.invoices.bulkPut(invoices);
    await db.customerPayments.bulkPut(customerPayments);
    await db.vendorExpenses.bulkPut(vendorExpenses);
    await db.reimbursements.bulkPut(reimbursements);
    await db.vendorPayments.bulkPut(vendorPayments);

    await db.documents.bulkPut(documents);
    await db.notifications.bulkPut(notifications);

    await db.activityLogs.bulkPut([
      { id: generateId(), timestamp: ts, userName: 'Vikram Natarajan', module: 'System', action: 'Seed', description: 'Initialized fictional demonstration workspace in IndexedDB.', createdAt: ts, updatedAt: ts },
      { id: generateId(), timestamp: subDays(today, 1).toISOString(), userName: 'Arjun Kumar', module: 'Projects', action: 'Milestone', recordRef: 'LEO-PRJ-0001', targetRoute: '/projects', description: 'Completed UI/UX Design Approval milestone for Hospital Operations Management System.', createdAt: ts, updatedAt: ts },
      { id: generateId(), timestamp: subDays(today, 2).toISOString(), userName: 'Anitha Murugan', module: 'Finance', action: 'Invoice', recordRef: 'LEO-INV-0001', targetRoute: '/invoices', description: 'Issued milestone demonstration invoice for Greenfield Healthcare Systems.', createdAt: ts, updatedAt: ts },
      { id: generateId(), timestamp: subDays(today, 3).toISOString(), userName: 'Harini Raj', module: 'Leads', action: 'Proposal', recordRef: 'LEO-PRP-0019', targetRoute: '/proposals', description: 'Prepared draft quotation for enterprise automation enquiry.', createdAt: ts, updatedAt: ts },
    ]);

    await db.sequences.bulkPut([
      { key: 'LEO-EMP', nextValue: employees.length + 1 },
      { key: 'LEO-CLI', nextValue: clients.length + 1 },
      { key: 'LEO-LD', nextValue: leads.length + 1 },
      { key: 'LEO-PRP', nextValue: proposals.length + 1 },
      { key: 'LEO-CTR', nextValue: contracts.length + 1 },
      { key: 'LEO-PRJ', nextValue: projects.length + 1 },
      { key: 'LEO-REQ', nextValue: reqSeq },
      { key: 'LEO-CR', nextValue: crSeq },
      { key: 'LEO-EP', nextValue: epSeq },
      { key: 'LEO-SPR', nextValue: sprSeq },
      { key: 'LEO-TSK', nextValue: tskSeq },
      { key: 'LEO-BUG', nextValue: bugs.length + 1 },
      { key: 'LEO-TC', nextValue: testCases.length + 1 },
      { key: 'LEO-TR', nextValue: testRuns.length + 1 },
      { key: 'LEO-REL', nextValue: releases.length + 1 },
      { key: 'LEO-TM', nextValue: tmSeq },
      { key: 'LEO-LV', nextValue: leaveRequests.length + 1 },
      { key: 'LEO-PAYR', nextValue: payrSeq },
      { key: 'LEO-SUP', nextValue: supportTickets.length + 1 },
      { key: 'LEO-AST', nextValue: assets.length + 1 },
      { key: 'LEO-INV', nextValue: invoices.length + 1 },
      { key: 'LEO-PAY', nextValue: customerPayments.length + 1 },
      { key: 'LEO-EXP', nextValue: vendorExpenses.length + 1 },
      { key: 'LEO-RMB', nextValue: reimbursements.length + 1 },
      { key: 'LEO-VND', nextValue: vendors.length + 1 },
      { key: 'LEO-REC', nextValue: recurringServices.length + 1 },
      { key: 'LEO-AMC', nextValue: maintenanceContracts.length + 1 },
      { key: 'LEO-SUB', nextValue: softwareSubscriptions.length + 1 },
      { key: 'LEO-WO', nextValue: supportWorkOrders.length + 1 },
      { key: 'LEO-CND', nextValue: candidates.length + 1 },
      { key: 'LEO-JOB', nextValue: jobOpenings.length + 1 },
    ]);
  });
}

function parseSafe(dateStr: string): Date {
  const d = new Date(dateStr);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}
