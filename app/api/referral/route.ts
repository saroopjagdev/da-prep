import { admin, userFromRequest } from "@/lib/server/auth";
import { referralSummary } from "@/lib/server/referrals";

/** The signed-in person's invite code and how their invites are going. Makes the code the first time. */
export async function GET(req: Request) {
  const a = admin();
  const user = await userFromRequest(req);
  if (!a || !user) return Response.json({ error: "Sign in to invite a friend." }, { status: 401 });
  const summary = await referralSummary(a, user.id);
  if (!summary) return Response.json({ error: "Could not make your invite link. Try again in a moment." }, { status: 500 });
  return Response.json(summary);
}
