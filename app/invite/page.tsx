import InviteApp from "@/components/InviteApp";
import { pageMeta } from "@/lib/site";

export const metadata = { ...pageMeta({ title: "Invite a friend", description: "Share Level6 with a friend and you both get more free tries.", path: "/invite" }), robots: { index: false } };

export default function InvitePage() {
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="space-y-2">
        <h1 className="page-title">Invite a friend</h1>
        <p className="lead">Know someone else applying for degree apprenticeships? When they join with your link and use it, you both get more free tries.</p>
      </div>
      <InviteApp />
    </div>
  );
}
