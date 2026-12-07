import "server-only";
import {
  backendMode, deleteRecord, getRecord, listRecords, patchRecord, putRecord,
} from "./store";
import { resetDemoData } from "./seed";
import { randomId } from "./security";
import { REPORT_REASONS, daysUntil, isExpired, parseSkills } from "./utils";
import type {
  Application, ApplicationStatus, ApprovalStatus, Company, Conversation,
  Internship, Message, Notification, Report, SavedItem, User,
} from "./types";

type Payload = Record<string, any>;
const now = () => new Date().toISOString();
const text = (value: unknown) => String(value ?? "").trim();
const array = (value: unknown): string[] =>
  Array.isArray(value) ? value.map((v) => String(v).trim()).filter(Boolean) : parseSkills(text(value));

function required(payload: Payload, fields: string[]) {
  for (const field of fields) if (!text(payload[field])) throw new Error(`${field.replaceAll("_", " ")} is required.`);
}

async function notify(userId: string, title: string, message: string, type: Notification["type"], dedupeKey?: string) {
  const id = randomId("notif");
  await putRecord<Notification>("notifications", {
    id, notificationId: id, userId, title, message, type, read: false,
    createdAt: now(), dedupeKey,
  } as Notification);
}

async function companyForUser(user: User): Promise<Company | null> {
  const companies = await listRecords<Company>("companies");
  return companies.find((company) => company.ownerUid === user.uid) ?? null;
}

async function internshipAllowed(user: User, internship: Internship): Promise<boolean> {
  if (user.role === "admin") return true;
  if (user.role !== "company") return false;
  const company = await companyForUser(user);
  return Boolean(company && company.id === internship.companyId);
}

const applicationStatuses: ApplicationStatus[] = ["submitted", "under_review", "shortlisted", "accepted", "rejected"];

/** Date-aware, in-app deadline reminders. No email is claimed or sent here. */
export async function runDeadlineReminders(): Promise<number> {
  const [users, internships, saved, applications, notifications] = await Promise.all([
    listRecords<User>("users"), listRecords<Internship>("internships"),
    listRecords<SavedItem>("saved"), listRecords<Application>("applications"),
    listRecords<Notification>("notifications"),
  ]);
  let created = 0;
  for (const user of users.filter((u) => u.role === "student" && u.reminderEnabled !== false && u.status !== "suspended")) {
    const ids = new Set([
      ...saved.filter((s) => s.studentId === user.uid).map((s) => s.internshipId),
      ...applications.filter((a) => a.studentId === user.uid).map((a) => a.internshipId),
    ]);
    const windowDays = Math.max(1, Number(user.reminderDays ?? 7));
    for (const id of ids) {
      const internship = internships.find((i) => i.id === id && i.approvalStatus === "approved");
      if (!internship || isExpired(internship.deadline)) continue;
      const days = daysUntil(internship.deadline);
      if (days > windowDays) continue;
      const dedupeKey = `deadline:${user.uid}:${internship.id}:${days}:${now().slice(0, 10)}`;
      if (notifications.some((n) => n.dedupeKey === dedupeKey)) continue;
      await notify(user.uid, "Deadline reminder", `${internship.title} closes in ${days} day${days === 1 ? "" : "s"}. Review your application before the deadline.`, "deadline", dedupeKey);
      created += 1;
    }
  }
  return created;
}

export async function performAction(type: string, payload: Payload, user: User | null): Promise<{ message: string }> {
  // Public contact form is the only unauthenticated action.
  if (type === "contact.create") {
    required(payload, ["name", "email", "message"]);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(payload.email))) throw new Error("Enter a valid email address.");
    const id = randomId("contact");
    await putRecord("contacts", { id, ...payload, createdAt: now() });
    return { message: "Thanks for reaching out. Your message has been saved." };
  }

  if (!user) throw new Error("Please sign in to continue.");
  const id = text(payload.id);

  if (type === "profile.update") {
    const allowed = ["name", "college", "degree", "department", "year", "skills", "website", "industry", "description", "reminderDays", "reminderEnabled", "profileImage", "resumeName", "resumeURL", "logoURL"];
    const patch: Payload = {};
    for (const key of allowed) if (key in payload) patch[key] = payload[key];
    if (patch.name && text(patch.name).length < 2) throw new Error("Please enter a valid name.");
    if (patch.reminderDays) patch.reminderDays = Math.max(1, Math.min(60, Number(patch.reminderDays)));
    await patchRecord<User>("users", user.id, patch as Partial<User>);
    if (user.role === "company") {
      const company = await companyForUser(user);
      if (company) {
        await patchRecord<Company>("companies", company.id, {
          companyName: text(patch.name ?? user.name), website: text(patch.website ?? company.website),
          industry: text(patch.industry ?? company.industry), description: text(patch.description ?? company.description),
          logoURL: text(patch.logoURL ?? company.logoURL),
        });
      }
    }
    return { message: "Profile updated successfully." };
  }

  if (type === "internship.create" || type === "internship.update") {
    if (user.role !== "company" && user.role !== "admin") throw new Error("Only companies and administrators can manage internships.");
    const company = await companyForUser(user);
    if (user.role === "company" && !company) throw new Error("Complete your company profile before posting an internship.");
    required(payload, ["title", "category", "description", "location", "deadline", "workMode", "duration"]);
    const deadlineInput = text(payload.deadline);
    if (Number.isNaN(Date.parse(deadlineInput))) throw new Error("Enter a valid application deadline.");
    const fields = {
      title: text(payload.title), category: text(payload.category), description: text(payload.description),
      responsibilities: array(payload.responsibilities), skills: array(payload.skills),
      eligibility: text(payload.eligibility), degree: text(payload.degree), year: text(payload.year),
      location: text(payload.location), workMode: text(payload.workMode) as Internship["workMode"],
      stipend: Math.max(0, Number(payload.stipend) || 0), duration: text(payload.duration),
      deadline: new Date(deadlineInput).toISOString(), openings: Math.max(1, Number(payload.openings) || 1),
    };
    if (!["Remote", "Hybrid", "On-site"].includes(fields.workMode)) throw new Error("Select a valid work mode.");
    if (fields.skills.length === 0) throw new Error("Add at least one required skill.");
    if (type === "internship.create") {
      const targetCompanyId = user.role === "company" ? company!.id : text(payload.companyId);
      const targetCompany = await getRecord<Company>("companies", targetCompanyId);
      if (!targetCompany) throw new Error("Select a valid company for this listing.");
      const internshipId = randomId("int");
      await putRecord<Internship>("internships", {
        ...fields, id: internshipId, internshipId, companyId: targetCompanyId,
        approvalStatus: "pending", verificationStatus: "pending", demo: backendMode === "demo", createdAt: now(),
      });
      const admins = (await listRecords<User>("users")).filter((u) => u.role === "admin");
      for (const admin of admins) await notify(admin.uid, "New listing awaiting review", `${fields.title} was submitted by ${targetCompany.companyName}.`, "system");
      return { message: "Internship submitted for admin review. It will be public after approval." };
    }
    const internship = await getRecord<Internship>("internships", id);
    if (!internship || !(await internshipAllowed(user, internship))) throw new Error("You cannot edit this listing.");
    const patch: Partial<Internship> = { ...fields };
    // A company edit always returns the listing to Pending Review; approval status is never client-controlled.
    if (user.role === "company") { patch.approvalStatus = "pending"; patch.verificationStatus = "pending"; }
    if (user.role === "admin" && payload.approvalStatus) patch.approvalStatus = text(payload.approvalStatus) as ApprovalStatus;
    await patchRecord<Internship>("internships", id, patch);
    return { message: user.role === "company" ? "Listing updated and sent back for approval." : "Listing updated." };
  }

  if (["internship.approve", "internship.reject", "internship.delete"].includes(type)) {
    if (user.role !== "admin" && type !== "internship.delete") throw new Error("Administrator access required.");
    const internship = await getRecord<Internship>("internships", id);
    if (!internship || !(await internshipAllowed(user, internship))) throw new Error("Listing not found or access denied.");
    if (type === "internship.delete") {
      await deleteRecord("internships", id);
      return { message: "Internship listing removed." };
    }
    const approved = type === "internship.approve";
    await patchRecord<Internship>("internships", id, {
      approvalStatus: approved ? "approved" : "rejected",
      verificationStatus: approved ? "verified" : "pending",
      reviewNote: text(payload.reviewNote) || (approved ? "Reviewed and approved by administrator." : "Rejected by administrator."),
    });
    const company = await getRecord<Company>("companies", internship.companyId);
    if (company) await notify(company.ownerUid, approved ? "Listing approved" : "Listing needs changes", `${internship.title} is ${approved ? "now live and verified" : "rejected"}. ${approved ? "" : text(payload.reviewNote)}`, "system");
    return { message: approved ? "Listing approved and verified." : "Listing rejected with a review note." };
  }

  if (type === "company.verify") {
    if (user.role !== "admin") throw new Error("Administrator access required.");
    const status = text(payload.status);
    if (!["pending", "verified", "rejected"].includes(status)) throw new Error("Invalid verification status.");
    await patchRecord<Company>("companies", id, { verificationStatus: status as Company["verificationStatus"], reviewNote: text(payload.reviewNote) });
    const company = await getRecord<Company>("companies", id);
    if (company) await notify(company.ownerUid, "Organization verification updated", `Your organization is now ${status}.`, "system");
    return { message: "Company verification status updated." };
  }

  if (type === "saved.toggle") {
    if (user.role !== "student") throw new Error("Only students can save internships.");
    const internshipId = text(payload.internshipId);
    const internship = await getRecord<Internship>("internships", internshipId);
    if (!internship || internship.approvalStatus !== "approved") throw new Error("Internship not found.");
    const existing = (await listRecords<SavedItem>("saved")).find((s) => s.studentId === user.uid && s.internshipId === internshipId);
    if (existing) {
      await deleteRecord("saved", existing.id);
      return { message: "Removed from saved internships." };
    }
    // Deterministic document IDs enforce uniqueness at the database level in addition to server validation.
    const savedId = `saved_${user.uid}_${internshipId}`;
    await putRecord<SavedItem>("saved", { id: savedId, savedItemId: savedId, studentId: user.uid, internshipId, savedAt: now(), createdAt: now() });
    return { message: "Internship saved." };
  }

  if (type === "application.create") {
    if (user.role !== "student") throw new Error("Only students can apply for internships.");
    const internshipId = text(payload.internshipId);
    const internship = await getRecord<Internship>("internships", internshipId);
    if (!internship || internship.approvalStatus !== "approved") throw new Error("This internship is not available.");
    if (isExpired(internship.deadline)) throw new Error("The application deadline has passed.");
    const duplicate = (await listRecords<Application>("applications")).find((a) => a.studentId === user.uid && a.internshipId === internshipId);
    if (duplicate) throw new Error("You have already applied for this internship.");
    required(payload, ["fullName", "email", "coverLetter", "resumeName", "resumeURL"]);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text(payload.email))) throw new Error("Enter a valid email address.");
    if (text(payload.coverLetter).length < 20) throw new Error("Write a short application message of at least 20 characters.");
    const resumeURL = text(payload.resumeURL);
    if (resumeURL.startsWith("/api/resume/") && resumeURL !== "/api/resume/profile") {
      const uploadId = resumeURL.split("/").pop()!;
      const upload = await getRecord("uploads", uploadId);
      if (!upload || upload.ownerUid !== user.uid) throw new Error("Resume upload not found or access denied.");
    }
    const applicationId = `app_${user.uid}_${internshipId}`;
    await putRecord<Application>("applications", {
      id: applicationId, applicationId, studentId: user.uid, internshipId, companyId: internship.companyId,
      fullName: text(payload.fullName), email: text(payload.email), coverLetter: text(payload.coverLetter),
      resumeURL, resumeName: text(payload.resumeName), status: "submitted", appliedAt: now(), updatedAt: now(),
      demo: backendMode === "demo", createdAt: now(),
    });
    const company = await getRecord<Company>("companies", internship.companyId);
    if (company) {
      await notify(company.ownerUid, "New application received", `${user.name} applied for ${internship.title}.`, "application");
      const conversations = await listRecords<Conversation>("conversations");
      const exists = conversations.find((c) => c.applicationId === applicationId);
      if (!exists && company.ownerUid !== "unassigned") {
        const conversationId = randomId("conv");
        await putRecord<Conversation>("conversations", {
          id: conversationId, conversationId, participants: [user.uid, company.ownerUid],
          studentId: user.uid, companyId: internship.companyId, applicationId,
          subject: internship.title, updatedAt: now(), unreadFor: [], createdAt: now(),
        });
      }
    }
    await notify(user.uid, "Application submitted", `Your application for ${internship.title} was submitted.`, "application");
    return { message: "Application submitted successfully." };
  }

  if (type === "application.status" || type === "application.withdraw") {
    const application = await getRecord<Application>("applications", id);
    if (!application) throw new Error("Application not found.");
    if (type === "application.withdraw") {
      if (user.role !== "student" || application.studentId !== user.uid) throw new Error("You can only withdraw your own application.");
      if (!["submitted", "under_review"].includes(application.status)) throw new Error("This application can no longer be withdrawn.");
      await deleteRecord("applications", id);
      return { message: "Application withdrawn." };
    }
    if (user.role !== "admin") {
      if (user.role !== "company") throw new Error("Students cannot change application status.");
      const company = await companyForUser(user);
      if (!company || company.id !== application.companyId) throw new Error("You cannot manage another company's applications.");
    }
    const status = text(payload.status) as ApplicationStatus;
    if (!applicationStatuses.includes(status)) throw new Error("Invalid application status.");
    await patchRecord<Application>("applications", id, { status, updatedAt: now() });
    await notify(application.studentId, "Application status updated", `Your application is now ${status.replaceAll("_", " ")}.`, "application");
    return { message: `Application marked ${status.replaceAll("_", " ")}.` };
  }

  if (type === "report.create") {
    if (user.role !== "student") throw new Error("Only students can report listings.");
    const reason = text(payload.reason);
    if (!REPORT_REASONS.includes(reason)) throw new Error("Choose a valid report reason.");
    if (text(payload.description).length < 10) throw new Error("Please add at least 10 characters of context.");
    const internship = await getRecord<Internship>("internships", text(payload.internshipId));
    if (!internship) throw new Error("Listing not found.");
    const existing = (await listRecords<Report>("reports")).find((r) => r.studentId === user.uid && r.internshipId === internship.id && r.status !== "resolved");
    if (existing) throw new Error("You already have an open report for this listing.");
    const reportId = randomId("report");
    await putRecord<Report>("reports", {
      id: reportId, reportId, studentId: user.uid, internshipId: internship.id, reason,
      description: text(payload.description), status: "open", createdAt: now(),
    });
    for (const admin of (await listRecords<User>("users")).filter((u) => u.role === "admin")) {
      await notify(admin.uid, "New listing report", `${reason}: ${internship.title}`, "report");
    }
    return { message: "Report submitted to the administrator." };
  }

  if (type === "report.status") {
    if (user.role !== "admin") throw new Error("Administrator access required.");
    const status = text(payload.status);
    if (!["open", "investigating", "resolved"].includes(status)) throw new Error("Invalid report status.");
    await patchRecord<Report>("reports", id, { status: status as Report["status"], resolutionNote: text(payload.resolutionNote) });
    return { message: "Report investigation updated." };
  }

  if (type === "user.status" || type === "user.role" || type === "user.delete") {
    if (user.role !== "admin") throw new Error("Administrator access required.");
    const target = await getRecord<User>("users", id);
    if (!target) throw new Error("User not found.");
    if (target.uid === user.uid && (type === "user.delete" || type === "user.status")) throw new Error("You cannot modify your own admin account here.");
    if (type === "user.status") {
      await patchRecord<User>("users", id, { status: text(payload.status) === "suspended" ? "suspended" : "active" });
      return { message: "User status updated." };
    }
    if (type === "user.role") {
      if (!["student", "company", "admin"].includes(text(payload.role))) throw new Error("Invalid role.");
      await patchRecord<User>("users", id, { role: text(payload.role) as User["role"] });
      return { message: "User role updated by administrator." };
    }
    await deleteRecord("users", id);
    return { message: "User removed." };
  }

  if (type === "notification.read" || type === "notification.dismiss") {
    const notification = await getRecord<Notification>("notifications", id);
    if (!notification || notification.userId !== user.uid) throw new Error("Notification not found.");
    await patchRecord<Notification>("notifications", id, type === "notification.read" ? { read: true } : { dismissed: true, read: true });
    return { message: type === "notification.read" ? "Marked as read." : "Notification dismissed." };
  }

  if (type === "conversation.create") {
    if (!["student", "company"].includes(user.role)) throw new Error("Messaging is available to students and companies.");
    const application = await getRecord<Application>("applications", text(payload.applicationId));
    if (!application) throw new Error("A related application is required to start a conversation.");
    const company = await getRecord<Company>("companies", application.companyId);
    if (!company) throw new Error("Company not found.");
    const isStudent = user.role === "student" && application.studentId === user.uid;
    const isCompany = user.role === "company" && company.ownerUid === user.uid;
    if (!isStudent && !isCompany) throw new Error("You are not authorized to message this application's participants.");
    const conversations = await listRecords<Conversation>("conversations");
    const existing = conversations.find((c) => c.applicationId === application.id);
    if (existing) return { message: "Conversation already exists." };
    const conversationId = randomId("conv");
    const participants = [application.studentId, company.ownerUid].filter((v, i, a) => v && a.indexOf(v) === i);
    await putRecord<Conversation>("conversations", {
      id: conversationId, conversationId, participants, studentId: application.studentId,
      companyId: company.id, applicationId: application.id, subject: text(payload.subject) || "Application conversation",
      updatedAt: now(), unreadFor: [], createdAt: now(),
    });
    return { message: "Conversation created." };
  }

  if (type === "message.send") {
    const conversation = await getRecord<Conversation>("conversations", text(payload.conversationId));
    if (!conversation || !conversation.participants.includes(user.uid)) throw new Error("Conversation access denied.");
    const message = text(payload.message);
    if (!message) throw new Error("Type a message before sending.");
    if (message.length > 2000) throw new Error("Messages must be under 2000 characters.");
    const messageId = randomId("msg");
    const recipients = conversation.participants.filter((uid) => uid !== user.uid);
    await putRecord<Message>("messages", {
      id: messageId, conversationId: conversation.id, participants: conversation.participants,
      senderId: user.uid, senderName: user.name, message, timestamp: now(), readStatus: false, createdAt: now(),
    });
    await patchRecord<Conversation>("conversations", conversation.id, { updatedAt: now(), unreadFor: recipients });
    for (const recipient of recipients) await notify(recipient, "New message", `${user.name}: ${message.slice(0, 80)}`, "message");
    return { message: "Message sent." };
  }

  if (type === "conversation.read") {
    const conversation = await getRecord<Conversation>("conversations", id);
    if (!conversation || !conversation.participants.includes(user.uid)) throw new Error("Conversation access denied.");
    const messages = (await listRecords<Message>("messages")).filter((m) => m.conversationId === id && m.senderId !== user.uid && !m.readStatus);
    for (const message of messages) await patchRecord<Message>("messages", message.id, { readStatus: true });
    await patchRecord<Conversation>("conversations", id, { unreadFor: (conversation.unreadFor ?? []).filter((uid) => uid !== user.uid) });
    return { message: "Conversation marked as read." };
  }

  if (type === "reminders.run") {
    if (user.role !== "admin") throw new Error("Administrator access required.");
    const count = await runDeadlineReminders();
    return { message: `${count} in-app reminder${count === 1 ? "" : "s"} generated. No email is sent unless an email provider is configured.` };
  }

  if (type === "demo.reset") {
    if (user.role !== "admin" || backendMode !== "demo") throw new Error("Demo reset requires demo mode and administrator access.");
    await resetDemoData();
    return { message: "Demo data restored to its original state." };
  }

  throw new Error("Unknown action.");
}
