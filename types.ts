export type Role = "student" | "company" | "admin";
export type BackendMode = "demo" | "firebase";
export type ApprovalStatus = "pending" | "approved" | "rejected";
export type ApplicationStatus = "submitted" | "under_review" | "shortlisted" | "accepted" | "rejected";

export type Entity = {
  id: string;
  createdAt?: string;
  [key: string]: any;
};

export interface User extends Entity {
  uid: string;
  name: string;
  email: string;
  role: Role;
  passwordHash?: string;
  college?: string;
  degree?: string;
  department?: string;
  year?: string;
  skills?: string[];
  website?: string;
  industry?: string;
  description?: string;
  profileImage?: string;
  resumeURL?: string;
  resumeName?: string;
  reminderDays?: number;
  reminderEnabled?: boolean;
  status?: "active" | "suspended";
  demo?: boolean;
}

export interface Company extends Entity {
  companyId: string;
  ownerUid: string;
  companyName: string;
  email: string;
  website?: string;
  industry?: string;
  description?: string;
  logoURL?: string;
  verificationStatus: "pending" | "verified" | "rejected";
  demo?: boolean;
}

export interface Internship extends Entity {
  internshipId: string;
  companyId: string;
  title: string;
  description: string;
  responsibilities: string[];
  category: string;
  skills: string[];
  eligibility: string;
  degree?: string;
  year?: string;
  location: string;
  workMode: "Remote" | "Hybrid" | "On-site";
  stipend: number;
  duration: string;
  deadline: string;
  openings: number;
  approvalStatus: ApprovalStatus;
  verificationStatus: "pending" | "verified";
  reviewNote?: string;
  demo?: boolean;
}

export interface Application extends Entity {
  applicationId: string;
  studentId: string;
  internshipId: string;
  companyId: string;
  resumeURL?: string;
  resumeName?: string;
  coverLetter: string;
  fullName: string;
  email: string;
  status: ApplicationStatus;
  appliedAt: string;
  updatedAt: string;
  demo?: boolean;
}

export interface SavedItem extends Entity {
  savedItemId: string;
  studentId: string;
  internshipId: string;
  savedAt: string;
}

export interface Report extends Entity {
  reportId: string;
  studentId: string;
  internshipId: string;
  reason: string;
  description: string;
  status: "open" | "investigating" | "resolved";
  resolutionNote?: string;
  createdAt: string;
}

export interface Conversation extends Entity {
  conversationId: string;
  participants: string[];
  studentId: string;
  companyId: string;
  applicationId?: string;
  subject: string;
  updatedAt: string;
  unreadFor?: string[];
}

export interface Message extends Entity {
  conversationId: string;
  participants: string[];
  senderId: string;
  senderName: string;
  message: string;
  timestamp: string;
  readStatus: boolean;
}

export interface Notification extends Entity {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: "deadline" | "application" | "system" | "message" | "report";
  read: boolean;
  dismissed?: boolean;
  createdAt: string;
}

export type CollectionName =
  | "users"
  | "companies"
  | "internships"
  | "applications"
  | "saved"
  | "reports"
  | "conversations"
  | "messages"
  | "notifications"
  | "uploads"
  | "resetTokens"
  | "contacts"
  | "meta";

export interface AppState {
  mode: BackendMode;
  firebaseAuthEnabled: boolean;
  user: User | null;
  users: User[];
  companies: Company[];
  internships: Internship[];
  applications: Application[];
  saved: SavedItem[];
  reports: Report[];
  conversations: Conversation[];
  messages: Message[];
  notifications: Notification[];
}
