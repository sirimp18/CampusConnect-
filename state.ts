import "server-only";
import { listRecords } from "./store";
import { backendMode, firebaseConfigured } from "./store";
import { ensureSeeded } from "./seed";
import { publicUser } from "./auth";
import type {
  AppState, Application, Company, Conversation, Internship, Message,
  Notification, Report, SavedItem, User,
} from "./types";

export async function buildState(user: User | null): Promise<AppState> {
  await ensureSeeded();
  const [users, companies, internships, applications, saved, reports, conversations, messages, notifications] =
    await Promise.all([
      listRecords<User>("users"), listRecords<Company>("companies"),
      listRecords<Internship>("internships"), listRecords<Application>("applications"),
      listRecords<SavedItem>("saved"), listRecords<Report>("reports"),
      listRecords<Conversation>("conversations"), listRecords<Message>("messages"),
      listRecords<Notification>("notifications"),
    ]);

  const safeUsers = users.map(publicUser);
  const base: AppState = {
    mode: backendMode,
    firebaseAuthEnabled: firebaseConfigured,
    user: user ? publicUser(user) : null,
    users: [], companies: [], internships: internships.filter((i) => i.approvalStatus === "approved"),
    applications: [], saved: [], reports: [], conversations: [], messages: [], notifications: [],
  };

  // Public visitors only see approved listings and company display metadata.
  if (!user) return { ...base, companies };

  if (user.role === "admin") {
    return {
      ...base,
      users: safeUsers,
      companies,
      internships,
      applications,
      reports,
      notifications: notifications.filter((n) => n.userId === user.uid),
      // Private conversations remain inaccessible even to administrators.
    };
  }

  if (user.role === "student") {
    const ownApplications = applications.filter((a) => a.studentId === user.uid);
    const ownSaved = saved.filter((s) => s.studentId === user.uid);
    const ownConversations = conversations.filter((c) => c.participants.includes(user.uid));
    const conversationIds = new Set(ownConversations.map((c) => c.id));
    const relevantUserIds = new Set(ownConversations.flatMap((c) => c.participants));
    return {
      ...base,
      users: safeUsers.filter((u) => relevantUserIds.has(u.uid)),
      companies,
      applications: ownApplications,
      saved: ownSaved,
      reports: reports.filter((r) => r.studentId === user.uid),
      conversations: ownConversations,
      messages: messages.filter((m) => conversationIds.has(m.conversationId)),
      notifications: notifications.filter((n) => n.userId === user.uid),
    };
  }

  const company = companies.find((c) => c.ownerUid === user.uid);
  const companyIds = companies.filter((c) => c.ownerUid === user.uid).map((c) => c.id);
  const ownInternships = internships.filter((i) => companyIds.includes(i.companyId));
  const ownApplications = applications.filter((a) => companyIds.includes(a.companyId));
  const candidateIds = new Set(ownApplications.map((a) => a.studentId));
  const ownConversations = conversations.filter((c) => c.participants.includes(user.uid));
  const conversationIds = new Set(ownConversations.map((c) => c.id));
  return {
    ...base,
    companies: company ? [company] : [],
    internships: ownInternships,
    applications: ownApplications,
    users: safeUsers.filter((u) => candidateIds.has(u.uid) || u.uid === user.uid),
    conversations: ownConversations,
    messages: messages.filter((m) => conversationIds.has(m.conversationId)),
    notifications: notifications.filter((n) => n.userId === user.uid),
  };
}
