import "server-only";
import { backendMode, clearCollection, getRecord, listRecords, putRecord } from "./store";
import { hashPassword } from "./security";
import type { CollectionName, Entity, Internship, User } from "./types";

const now = () => new Date().toISOString();
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString();
const past = (offset: number) => new Date(Date.now() - offset * 86_400_000).toISOString();

const adminEmail = process.env.DEMO_ADMIN_EMAIL ?? "admin@campusconnect.demo";
const adminPassword = process.env.DEMO_ADMIN_PASSWORD ?? "Admin@12345";

export const DEMO_ACCOUNTS = [
  { role: "student" as const, label: "Student demo", email: "aarav@campusconnect.demo", password: "Student@123" },
  { role: "company" as const, label: "Company demo", email: "talent@innovatech.demo", password: "Company@123" },
  { role: "admin" as const, label: "Admin demo", email: adminEmail, password: adminPassword },
];

/** A shared production demo must explicitly provide its own admin password. */
const allowDemoAdmin = process.env.NODE_ENV !== "production" || Boolean(process.env.DEMO_ADMIN_PASSWORD);

const studentUid = "user_demo_student";
const companyUid = "user_demo_company";
const adminUid = "user_demo_admin";
const extraStudent1 = "user_demo_student2";
const extraStudent2 = "user_demo_student3";
const company2Uid = "user_demo_company2";

type InternshipInput = Partial<Internship> & { id: string };

async function seedAll() {
  const users: User[] = [
    {
      id: studentUid, uid: studentUid, name: "Aarav Sharma", email: "aarav@campusconnect.demo", role: "student",
      passwordHash: hashPassword("Student@123"), college: "RNS Institute of Technology", degree: "B.E. Computer Science",
      department: "Computer Science and Engineering", year: "3rd Year", skills: ["React", "TypeScript", "Python", "SQL", "Figma"],
      resumeName: "Aarav_Sharma_Resume.pdf", reminderDays: 7, reminderEnabled: true, status: "active", demo: true, createdAt: past(45),
    },
    {
      id: companyUid, uid: companyUid, name: "Innovatech Labs", email: "talent@innovatech.demo", role: "company",
      passwordHash: hashPassword("Company@123"), website: "https://innovatech.example", industry: "Product Engineering",
      description: "A Bangalore-based product studio building developer tools and applied AI products.", reminderEnabled: false, status: "active", demo: true, createdAt: past(60),
    },
    ...(allowDemoAdmin ? [{
      id: adminUid, uid: adminUid, name: "CampusConnect Admin", email: adminEmail, role: "admin" as const,
      passwordHash: hashPassword(adminPassword), status: "active" as const, reminderEnabled: false, demo: true, createdAt: past(90),
    }] : []),
    {
      id: extraStudent1, uid: extraStudent1, name: "Meera Iyer", email: "meera@campusconnect.demo", role: "student",
      passwordHash: hashPassword("Student@123"), college: "RNS Institute of Technology", degree: "B.E. Computer Science",
      department: "CSE", year: "4th Year", skills: ["Python", "TensorFlow", "SQL"], resumeName: "Meera_Resume.pdf", reminderDays: 5, reminderEnabled: true, status: "active", demo: true, createdAt: past(28),
    },
    {
      id: extraStudent2, uid: extraStudent2, name: "Rohan Rao", email: "rohan@campusconnect.demo", role: "student",
      passwordHash: hashPassword("Student@123"), college: "RNS Institute of Technology", degree: "B.E. Information Science",
      department: "ISE", year: "2nd Year", skills: ["Figma", "React", "JavaScript"], resumeName: "Rohan_Resume.pdf", reminderDays: 3, reminderEnabled: true, status: "active", demo: true, createdAt: past(17),
    },
    {
      id: company2Uid, uid: company2Uid, name: "Nimbus Systems", email: "hr@nimbus.example", role: "company",
      passwordHash: hashPassword("Company@123"), website: "https://nimbus.example", industry: "Cloud Infrastructure",
      description: "Cloud-native infrastructure consultancy working with early-stage teams.", status: "active", demo: true, createdAt: past(30),
    },
  ];

  const companies = [
    { id: "company_innovatech", companyId: "company_innovatech", ownerUid: companyUid, companyName: "Innovatech Labs", email: "talent@innovatech.demo", website: "https://innovatech.example", industry: "Product Engineering", description: "Developer tools and applied AI product studio.", verificationStatus: "verified", demo: true, createdAt: past(60) },
    { id: "company_nimbus", companyId: "company_nimbus", ownerUid: company2Uid, companyName: "Nimbus Systems", email: "hr@nimbus.example", website: "https://nimbus.example", industry: "Cloud Infrastructure", description: "Cloud-native infrastructure consultancy.", verificationStatus: "pending", demo: true, createdAt: past(30) },
    { id: "company_quantum", companyId: "company_quantum", ownerUid: "unassigned", companyName: "Quantum Analytics", email: "careers@quantum.example", website: "https://quantum.example", industry: "Data & Analytics", description: "Analytics partner for mobility and fintech companies.", verificationStatus: "verified", demo: true, createdAt: past(75) },
  ];

  const internshipInputs: InternshipInput[] = [
    { id: "int_frontend", companyId: "company_innovatech", title: "Frontend Engineering Intern", category: "Web Development", description: "Build polished, accessible interfaces for a developer analytics platform using React and Next.js. Work closely with product designers and senior engineers in weekly sprints.", responsibilities: ["Build reusable UI components", "Improve accessibility and performance", "Write tests and participate in code reviews"], skills: ["React", "Next.js", "TypeScript", "Git"], eligibility: "B.E./B.Tech students with a strong web fundamentals portfolio", degree: "B.E. / B.Tech", year: "2nd–4th Year", location: "Bangalore, Karnataka", workMode: "Hybrid", stipend: 25000, duration: "3 months", deadline: day(6), openings: 4, approvalStatus: "approved", verificationStatus: "verified", demo: true },
    { id: "int_ai", companyId: "company_innovatech", title: "Applied AI Research Intern", category: "Artificial Intelligence", description: "Prototype retrieval-augmented generation workflows and evaluate LLM output quality for real product use cases.", responsibilities: ["Create evaluation datasets", "Prototype RAG pipelines", "Document experiment findings"], skills: ["Python", "PyTorch", "REST APIs", "SQL"], eligibility: "Students familiar with machine learning fundamentals and Python", degree: "B.E. / B.Tech / M.Tech", year: "3rd–4th Year", location: "Bangalore, Karnataka", workMode: "On-site", stipend: 32000, duration: "6 months", deadline: day(13), openings: 2, approvalStatus: "approved", verificationStatus: "verified", demo: true },
    { id: "int_data", companyId: "company_quantum", title: "Data Science Intern", category: "Data Science", description: "Analyse mobility datasets, build dashboards and communicate actionable insights to product teams.", responsibilities: ["Clean and model datasets", "Build Power BI dashboards", "Present weekly findings"], skills: ["Python", "SQL", "Power BI"], eligibility: "Statistics or programming coursework required", degree: "Any engineering degree", year: "2nd–4th Year", location: "Remote, India", workMode: "Remote", stipend: 18000, duration: "3 months", deadline: day(21), openings: 3, approvalStatus: "approved", verificationStatus: "verified", demo: true },
    { id: "int_ux", companyId: "company_innovatech", title: "UI/UX Design Intern", category: "UI/UX Design", description: "Research student workflows and translate insights into clean, accessible product experiences.", responsibilities: ["Conduct user interviews", "Create wireframes and prototypes", "Maintain the design system"], skills: ["Figma", "UI Design", "React"], eligibility: "Portfolio or design samples required", degree: "Any discipline", year: "Any year", location: "Bangalore, Karnataka", workMode: "Hybrid", stipend: 15000, duration: "2 months", deadline: day(3), openings: 2, approvalStatus: "approved", verificationStatus: "verified", demo: true },
    { id: "int_cloud", companyId: "company_nimbus", title: "Cloud Platform Intern", category: "Cloud Computing", description: "Help automate deployment workflows and observe containerised services on AWS.", responsibilities: ["Write Dockerfiles", "Automate CI/CD steps", "Document cloud architecture"], skills: ["AWS", "Docker", "Kubernetes", "Git"], eligibility: "Basic Linux and networking knowledge", degree: "B.E. / B.Tech", year: "3rd–4th Year", location: "Bangalore, Karnataka", workMode: "Hybrid", stipend: 22000, duration: "4 months", deadline: day(32), openings: 3, approvalStatus: "approved", verificationStatus: "verified", demo: true },
    { id: "int_security", companyId: "company_quantum", title: "Cybersecurity Analyst Intern", category: "Cybersecurity", description: "Support vulnerability triage, security awareness material and internal control documentation.", responsibilities: ["Review vulnerability reports", "Maintain risk registers", "Assist with awareness workshops"], skills: ["Cybersecurity", "Python", "SQL"], eligibility: "Interest in security and responsible disclosure practices", degree: "CSE / ISE / ECE", year: "3rd–4th Year", location: "Remote, India", workMode: "Remote", stipend: 12000, duration: "3 months", deadline: day(10), openings: 2, approvalStatus: "approved", verificationStatus: "verified", demo: true },
    { id: "int_backend", companyId: "company_innovatech", title: "Backend Engineering Intern", category: "Software Engineering", description: "Design reliable REST APIs and improve service observability for a growing SaaS product.", responsibilities: ["Implement REST endpoints", "Add integration tests", "Improve query performance"], skills: ["Node.js", "TypeScript", "SQL", "REST APIs"], eligibility: "Coursework in data structures and databases", degree: "B.E. / B.Tech", year: "2nd–4th Year", location: "Bangalore, Karnataka", workMode: "On-site", stipend: 28000, duration: "6 months", deadline: day(45), openings: 4, approvalStatus: "approved", verificationStatus: "verified", demo: true },
    { id: "int_ml", companyId: "company_quantum", title: "Machine Learning Intern", category: "Machine Learning", description: "Train and evaluate forecasting models on anonymised time-series datasets.", responsibilities: ["Feature engineering", "Model evaluation", "Experiment reporting"], skills: ["Python", "TensorFlow", "SQL"], eligibility: "Machine learning coursework or project experience", degree: "B.E. / B.Tech / M.Tech", year: "3rd–4th Year", location: "Hyderabad, Telangana", workMode: "Hybrid", stipend: 30000, duration: "6 months", deadline: past(4), openings: 2, approvalStatus: "approved", verificationStatus: "verified", demo: true },
    { id: "int_mobile", companyId: "company_nimbus", title: "Mobile App Intern", category: "Web Development", description: "A pending community-submitted listing awaiting administrative verification.", responsibilities: ["Prototype mobile-first experiences"], skills: ["React", "JavaScript"], eligibility: "Open to all students", degree: "Any degree", year: "Any year", location: "Remote, India", workMode: "Remote", stipend: 0, duration: "2 months", deadline: day(50), openings: 2, approvalStatus: "pending", verificationStatus: "pending", demo: true },
    { id: "int_blockchain", companyId: "company_nimbus", title: "Unverified Crypto Intern", category: "Software Engineering", description: "A sample rejected listing used to demonstrate the admin verification workflow.", responsibilities: ["Not published"], skills: ["Java"], eligibility: "Not published", degree: "Any degree", year: "Any year", location: "Unknown", workMode: "Remote", stipend: 0, duration: "1 month", deadline: day(50), openings: 1, approvalStatus: "rejected", verificationStatus: "pending", reviewNote: "Insufficient company and compensation details.", demo: true },
  ];

  const internships = internshipInputs.map((item, index) => ({
    ...item, internshipId: item.id, createdAt: past(index + 1),
  })) as Internship[];

  const applications = [
    { id: "app_1", applicationId: "app_1", studentId: studentUid, internshipId: "int_frontend", companyId: "company_innovatech", fullName: "Aarav Sharma", email: "aarav@campusconnect.demo", coverLetter: "I enjoy building accessible React interfaces and would love to contribute to your product team.", resumeName: "Aarav_Sharma_Resume.pdf", status: "shortlisted", appliedAt: past(9), updatedAt: past(2), demo: true, createdAt: past(9) },
    { id: "app_2", applicationId: "app_2", studentId: studentUid, internshipId: "int_ai", companyId: "company_innovatech", fullName: "Aarav Sharma", email: "aarav@campusconnect.demo", coverLetter: "My coursework and Python projects align well with the evaluation work described.", resumeName: "Aarav_Sharma_Resume.pdf", status: "under_review", appliedAt: past(6), updatedAt: past(4), demo: true, createdAt: past(6) },
    { id: "app_3", applicationId: "app_3", studentId: studentUid, internshipId: "int_data", companyId: "company_quantum", fullName: "Aarav Sharma", email: "aarav@campusconnect.demo", coverLetter: "I have built SQL analyses and dashboards for academic projects.", resumeName: "Aarav_Sharma_Resume.pdf", status: "submitted", appliedAt: past(2), updatedAt: past(2), demo: true, createdAt: past(2) },
    { id: "app_4", applicationId: "app_4", studentId: extraStudent1, internshipId: "int_frontend", companyId: "company_innovatech", fullName: "Meera Iyer", email: "meera@campusconnect.demo", coverLetter: "Frontend engineering and ML coursework.", resumeName: "Meera_Resume.pdf", status: "submitted", appliedAt: past(3), updatedAt: past(3), demo: true, createdAt: past(3) },
    { id: "app_5", applicationId: "app_5", studentId: extraStudent2, internshipId: "int_ux", companyId: "company_innovatech", fullName: "Rohan Rao", email: "rohan@campusconnect.demo", coverLetter: "I have a Figma product design portfolio.", resumeName: "Rohan_Resume.pdf", status: "accepted", appliedAt: past(14), updatedAt: past(1), demo: true, createdAt: past(14) },
  ];

  const saved = [
    { id: "saved_1", savedItemId: "saved_1", studentId: studentUid, internshipId: "int_ux", savedAt: past(5), createdAt: past(5) },
    { id: "saved_2", savedItemId: "saved_2", studentId: studentUid, internshipId: "int_security", savedAt: past(1), createdAt: past(1) },
  ];

  const reports = [
    { id: "report_1", reportId: "report_1", studentId: extraStudent1, internshipId: "int_cloud", reason: "Expired listing", description: "Please check whether the deadline and opening count are still current.", status: "open", createdAt: past(3) },
  ];

  const conversations = [
    { id: "conv_1", conversationId: "conv_1", participants: [studentUid, companyUid], studentId: studentUid, companyId: "company_innovatech", applicationId: "app_1", subject: "Frontend Engineering Intern", updatedAt: past(1), unreadFor: [studentUid], createdAt: past(4) },
  ];

  const messages = [
    { id: "msg_1", conversationId: "conv_1", participants: [studentUid, companyUid], senderId: companyUid, senderName: "Innovatech Labs", message: "Hi Aarav, thanks for applying! We enjoyed reviewing your portfolio.", timestamp: past(1), readStatus: false, createdAt: past(1) },
    { id: "msg_2", conversationId: "conv_1", participants: [studentUid, companyUid], senderId: studentUid, senderName: "Aarav Sharma", message: "Thank you! I would be glad to share more details about my projects.", timestamp: day(0), readStatus: true, createdAt: day(0) },
  ];

  const notifications = [
    { id: "notif_1", notificationId: "notif_1", userId: studentUid, title: "Deadline approaching", message: "UI/UX Design Intern closes in 3 days. Consider applying soon.", type: "deadline", read: false, createdAt: day(0) },
    { id: "notif_2", notificationId: "notif_2", userId: studentUid, title: "Application shortlisted", message: "Innovatech Labs shortlisted your Frontend Engineering Intern application.", type: "application", read: false, createdAt: past(2) },
    { id: "notif_3", notificationId: "notif_3", userId: companyUid, title: "New application received", message: "Meera Iyer applied for Frontend Engineering Intern.", type: "application", read: false, createdAt: past(3) },
  ];

  const batches: [CollectionName, Entity[]][] = [
    ["users", users], ["companies", companies], ["internships", internships],
    ["applications", applications], ["saved", saved], ["reports", reports],
    ["conversations", conversations], ["messages", messages], ["notifications", notifications],
  ];

  for (const [collection, items] of batches) {
    for (const item of items) await putRecord(collection, item);
  }
  await putRecord("meta", { id: "seed", seededAt: now(), demo: true, createdAt: now() });
}

let seeding: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (backendMode === "firebase") return;
  if (process.env.SEED_DEMO_DATA === "false") return;
  if (!seeding) {
    seeding = (async () => {
      const marker = await getRecord("meta", "seed");
      if (marker) return;
      const existing = await listRecords("users");
      if (existing.length > 0) {
        await putRecord("meta", { id: "seed", seededAt: now(), demo: true, createdAt: now() });
        return;
      }
      await seedAll();
    })().catch((error) => { seeding = null; throw error; });
  }
  await seeding;
}

export async function resetDemoData(): Promise<void> {
  if (backendMode !== "demo") throw new Error("Demo reset is only available in local demo mode.");
  const collections: CollectionName[] = ["users", "companies", "internships", "applications", "saved", "reports", "conversations", "messages", "notifications", "uploads", "resetTokens", "contacts", "meta"];
  for (const collection of collections) await clearCollection(collection);
  seeding = null;
  await ensureSeeded();
}
