import { PASS_PLAN, passOffered } from "@/lib/plans";
import { pageMeta } from "@/lib/site";
import { CONTACT_EMAIL, LEGAL_UPDATED, OPERATOR_NAME } from "@/lib/legal";

export const metadata = pageMeta({
  title: "Terms of use",
  description: "The terms for using Level6, including plans, cancellation and using AI responsibly in applications.",
  path: "/terms",
});

export default function Terms() {
  return (
    <div className="max-w-2xl space-y-4 text-sm leading-relaxed">
      <h1 className="page-title">Terms of use</h1>
      <p className="text-muted">Last updated {LEGAL_UPDATED}.</p>

      <h2 className="card-title">Who we are</h2>
      <p>
        Level6 is run by {OPERATOR_NAME}.
        {CONTACT_EMAIL ? (
          <>
            {" "}Contact: <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
          </>
        ) : null}{" "}
        By using the site you agree to these terms. You must be 16 or over.
      </p>

      <h2 className="card-title">What this service is</h2>
      <p>
        Level6 provides practice tools and general guidance for people applying for degree apprenticeships. It is not
        careers, legal or financial advice. It is independent: it is not affiliated with, endorsed by or sponsored by
        any employer, university, test provider or government body. Employer, product and programme names are used only
        to describe publicly advertised opportunities and belong to their owners.
      </p>

      <h2 className="card-title">Guidance and accuracy</h2>
      <p>
        Application processes, entry requirements, salaries and closing dates change often and differ by employer. Our
        employer guides are based on public sources and candidate reports gathered on the date shown on each page and
        may be out of date or wrong. Always check the employer&apos;s own advert. Practice questions are original and
        will not match any real employer test. AI feedback can be wrong or inconsistent: use it as one input, not a
        prediction of your result. We do not guarantee any outcome.
      </p>

      <h2 className="card-title">Use of AI in your applications</h2>
      <p>
        Some employers limit or ban AI help, or outside coaching, in applications and assessments. It is your
        responsibility to read and follow each employer&apos;s rules. Use Level6 to practise and to learn what a good
        answer looks like, and write your applications in your own words.
      </p>

      <h2 className="card-title">Your content</h2>
      <p>
        You are responsible for what you enter. Do not submit other people&apos;s personal data or anything you do not
        have the right to share. You keep ownership of your content; you give us permission to process it to provide
        the service, as described in our privacy notice.
      </p>

      <h2 className="card-title">Acceptable use</h2>
      <p>
        Do not overload, probe or misuse the service, try to bypass limits, submit harmful or unlawful content, or use
        it to produce work you intend to pass off as someone else&apos;s. We may limit or suspend accounts that do.
      </p>

      <h2 className="card-title">Free and Pro plans</h2>
      <p>
        You can browse the employer list and guides without an account. The practice tests, mock processes, tracker and CV and statement review tools need a free account, which you must be 16 or over to create. Free use is limited as shown on the Plans page. Each account gets one CV and statement review, one practice test, one AI mock interview, one practice game round and one AI-drafted STAR story. These do not renew. If you do any two of these three things, you get 2 more of each, once: apply to an employer through the tracker (by following its Apply link), take an AI mock interview, or start a practice test. We may decline or withdraw this bonus where we reasonably believe it is being claimed through automated or repeated use. If you invite a friend, you may earn extra free tries or, when they pay for Pro, a month of Pro. These rewards are never cash. They apply only to new accounts with a confirmed email, and we may reverse them if a payment is refunded or disputed, or where we reasonably believe the invite scheme is being abused. Firm mock processes are not part of the free plan. Pro removes the practice, game and mock interview limits and includes every firm mock process, subject to fair-use limits. We may change what each plan includes, but not for a period you have already paid for. Pro is a monthly subscription (£9.99 a month)
        that renews automatically until you cancel, and the price is shown before you pay. Prices are in pounds sterling, and payments are handled securely by Stripe, so we never see your card details. You can cancel at any time
        from the Plans page (Manage or cancel subscription) and keep Pro until the end of the month you have paid for.
        Because Pro is a digital service
        you start using immediately, you ask for it to begin straight away when you buy. You have a right to cancel
        within 14 days of buying; if you do, we will refund you minus a proportionate amount for the time you have
        already had Pro. To cancel or ask for a refund, contact us. Nothing here affects your statutory rights.
      </p>
      {passOffered() && (
        <p>
          The {PASS_PLAN.name} is a one-off payment of {PASS_PLAN.price} (shown before you pay) that gives you Pro for {PASS_PLAN.lengthText} from the day you buy it. It
          does not renew and there is nothing to cancel. Your 14-day right to cancel applies in the same way: if you cancel within 14 days
          of buying, we refund you minus a proportionate amount for the days you have had Pro, and Pro ends when you are refunded. When
          the {PASS_PLAN.lengthText} are up your account returns to the free plan with everything you saved kept.
        </p>
      )}

      <h2 className="card-title">Deleting your account</h2>
      <p>
        You can delete your account whenever you like from the Sign in page (Account section). Doing so permanently
        removes your cloud data and cancels any subscription.
      </p>

      <h2 className="card-title">Availability, liability and changes</h2>
      <p>
        The service is provided as is, and we may change or withdraw features. We are not liable for loss from relying
        on guidance or feedback, or for events outside our control, but nothing limits liability that cannot be limited
        by law. These terms are governed by the law of England and Wales. We may update them; the date above shows the
        latest version.
      </p>
    </div>
  );
}
