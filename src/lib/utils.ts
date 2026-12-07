import type { Internship, User } from "./types";

export const CATEGORIES = [
  "Web Development", "Artificial Intelligence", "Machine Learning", "Data Science",
  "Cybersecurity", "Cloud Computing", "UI/UX Design", "Software Engineering",
];

export const SKILLS = [
  "React", "Next.js", "TypeScript", "JavaScript", "Python", "SQL", "Node.js",
  "TensorFlow", "PyTorch", "Power BI", "Figma", "AWS", "Docker", "Kubernetes",
  "Java", "Git", "Cybersecurity", "REST APIs", "MongoDB", "UI Design",
];

export const REPORT_REASONS = [
  "Misleading information", "Suspicious company", "Expired listing",
  "Inappropriate content", "Other",
];

export const formatDate = (value?: string | Date) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

export const formatDateTime = (value?: string) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
};

export const daysUntil = (deadline: string) => {
  const now = new Date();
  const end = new Date(deadline);
  return Math.ceil((end.setHours(23, 59, 59, 999) - now.getTime()) / 86_400_000);
};

export const isExpired = (deadline: string) => daysUntil(deadline) < 0;

export const stipendLabel = (value: number) =>
  value > 0 ? `₹${value.toLocaleString("en-IN")}/mo` : "Unpaid";

export const statusLabel = (status: string) =>
  status.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());

/** Transparent rule-based matching: overlapping skills + academic alignment + soon deadline. */
export function matchScore(internship: Internship, student?: User | null): number {
  if (!student) return 0;
  const skills = (student.skills ?? []).map((s) => s.toLowerCase().trim());
  const required = internship.skills.map((s) => s.toLowerCase().trim());
  const overlap = required.filter((s) => skills.some((k) => k.includes(s) || s.includes(k))).length;
  let score = overlap * 12;
  if (student.department && internship.category.toLowerCase().includes(student.department.toLowerCase().slice(0, 5))) score += 8;
  if (student.degree && internship.degree && student.degree.toLowerCase().includes(internship.degree.toLowerCase().slice(0, 4))) score += 6;
  const days = daysUntil(internship.deadline);
  if (days >= 0 && days <= 14) score += 5;
  if (internship.verificationStatus === "verified") score += 3;
  return score;
}

export function profileCompletion(user?: User | null): number {
  if (!user) return 0;
  if (user.role === "company") {
    const fields = [user.name, user.email, user.website, user.industry, user.description];
    return Math.round((fields.filter(Boolean).length / fields.length) * 100);
  }
  const fields = [user.name, user.email, user.college, user.degree, user.department, user.year, (user.skills ?? []).length > 0, user.resumeName];
  return Math.round((fields.filter(Boolean).length / fields.length) * 100);
}

export const titleCase = (value: string) => value.replace(/\b\w/g, (c) => c.toUpperCase());

export const parseSkills = (value: string) =>
  value.split(",").map((s) => s.trim()).filter(Boolean);
