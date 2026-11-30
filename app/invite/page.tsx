import InviteApp from "@/components/InviteApp";
import { pageMeta } from "@/lib/site";
import { paidOfferOn } from "@/lib/server/referral-rewards";

export const metadata = { ...pageMeta({ title: "Invite a friend", description: "Share Level6 with a friend: they get their first month of Pro half price and you get a month of Pro free.", path: "/invite" }), robots: { index: false } };

export default function InvitePage() {
  const paid = paidOfferOn();
  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="space-y-2">
        <h1 className="page-title">Invite a friend</h1>
        <p className="lead">
          {paid
            ? "Know someone else applying for degree apprenticeships? Send them your link. Their first month of Pro is half price, and when they subscribe you get a month of Pro free."
            : "Know someone else applying for degree apprenticeships? When they join with your link and use it, you both get more free tries."}
        </p>
      </div>
      <InviteApp paid={paid} />
    </div>
  );
}
