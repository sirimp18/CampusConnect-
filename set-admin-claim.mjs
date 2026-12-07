/**
 * Trusted one-time admin bootstrap for Firebase mode.
 * Run from a secure machine, never from the browser:
 *   FIREBASE_SERVICE_ACCOUNT_JSON='{"..."}' node scripts/set-admin-claim.mjs admin@example.com
 */
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const email = process.argv[2];
const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
if (!email || !raw) {
  console.error("Usage: FIREBASE_SERVICE_ACCOUNT_JSON='<json>' node scripts/set-admin-claim.mjs <email>");
  process.exit(1);
}
const serviceAccount = JSON.parse(raw);
if (!getApps().length) initializeApp({ credential: cert(serviceAccount), projectId: serviceAccount.project_id });
const user = await getAuth().getUserByEmail(email);
await getAuth().setCustomUserClaims(user.uid, { ...user.customClaims, admin: true, role: "admin" });
console.log(`Admin custom claim issued for ${email}. Ask the user to sign in again to refresh their token.`);
