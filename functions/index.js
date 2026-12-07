const { onSchedule } = require("firebase-functions/v2/scheduler");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();

/**
 * Optional Firebase-native scheduled reminder workflow.
 * The Next.js route /api/reminders/run provides the same in-app reminder
 * behavior on Vercel Cron. Neither workflow sends email without a configured
 * email provider; this function only writes notification documents.
 */
exports.deadlineReminders = onSchedule(
  { schedule: "every day 08:00", timeZone: "Asia/Kolkata", region: "asia-south1" },
  async () => {
    const db = getFirestore();
    const [usersSnap, internshipsSnap, savedSnap, applicationsSnap] = await Promise.all([
      db.collection("users").where("role", "==", "student").get(),
      db.collection("internships").where("approvalStatus", "==", "approved").get(),
      db.collection("saved").get(),
      db.collection("applications").get(),
    ]);
    const internships = new Map(internshipsSnap.docs.map((doc) => [doc.id, doc.data()]));
    const today = new Date().toISOString().slice(0, 10);
    let created = 0;
    for (const userDoc of usersSnap.docs) {
      const user = userDoc.data();
      if (user.reminderEnabled === false) continue;
      const windowDays = Math.max(1, Number(user.reminderDays || 7));
      const ids = new Set([
        ...savedSnap.docs.filter((d) => d.data().studentId === userDoc.id).map((d) => d.data().internshipId),
        ...applicationsSnap.docs.filter((d) => d.data().studentId === userDoc.id).map((d) => d.data().internshipId),
      ]);
      for (const internshipId of ids) {
        const internship = internships.get(internshipId);
        if (!internship) continue;
        const days = Math.ceil((new Date(internship.deadline).getTime() - Date.now()) / 86400000);
        if (days < 0 || days > windowDays) continue;
        const id = `deadline_${userDoc.id}_${internshipId}_${today}`;
        const ref = db.collection("notifications").doc(id);
        const existing = await ref.get();
        if (existing.exists) continue;
        await ref.set({
          id, notificationId: id, userId: userDoc.id,
          title: "Deadline reminder",
          message: `${internship.title} closes in ${days} day(s). Review your application before the deadline.`,
          type: "deadline", read: false,
          dedupeKey: `${id}`, createdAt: new Date().toISOString(),
          generatedBy: "firebase-scheduler", serverTimestamp: FieldValue.serverTimestamp(),
        });
        created += 1;
      }
    }
    console.log(`Generated ${created} in-app deadline reminders. No email was sent.`);
  },
);
