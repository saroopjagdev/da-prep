# Record of processing activities (DRAFT)

**Status:** draft. Prepared 2 October 2026 from the code. UK GDPR Article 30. [Operator: confirm and keep up to date.]

**Controller:** [legal name, address, email]. **Data protection lead:** [name].

| Activity | Categories of people | Categories of data | Purpose | Lawful basis (to confirm) | Recipients / processors | Transfers outside UK | Retention | Security |
|---|---|---|---|---|---|---|---|---|
| Accounts and sign-in | Users 16+ | Email; Google profile basics if used | Provide accounts | Contract | Supabase (EU); Google (US, optional) | US (Google): provider safeguards | Until account deletion | Supabase auth; RLS |
| Cloud sync | Signed-in users | Tracker, stories, practice and interview records | Sync between devices | Contract | Supabase (EU) | None | Until deleted by user | RLS; 1 MB cap per collection; tests |
| AI questions and feedback | All users | Text they enter; voice recordings for transcription | Provide feedback | Contract / legitimate interests | OpenAI (US) | US: OpenAI's UK transfer terms | Not stored by us; OpenAI API retention | Moderation; length limits; schema-checked outputs |
| Usage limits | Signed-in users | Counts per day, and a lifetime total (interviews, practice tests, reviews, AI calls) | Fair use, cost control | Legitimate interests | Supabase (EU); Upstash (rate limits) | [Upstash region: confirm] | Deleted with account | Server-only functions |
| Deadline email alerts | Signed-in users who follow an employer | Account email; employers followed; log of emails sent; private unsubscribe token | Tell them when a followed employer opens and a week before it closes | Consent (they opt in per employer; one-click unsubscribe in every email) | Resend (EU/US); Supabase (EU) | US (Resend): provider safeguards | Until unfollowed or account deletion | Server-only tables with no client access; one-click List-Unsubscribe; capped sends per run |
| Feedback request email (one-off, off until enabled) | Signed-in users who have used the site for a week or more and sent no feedback | Account email; log that it was sent; private unsubscribe token (shared with deadline emails) | Ask how the service is going, to improve it | Legitimate interests; one-click unsubscribe in the email. Review before enabling: PECR treats feedback requests as marketing, so confirm the basis for these recipients | Resend (EU/US); Supabase (EU) | US (Resend): provider safeguards | Until account deletion | Server-only tables; capped sends per run; off unless FEEDBACK_EMAILS_ENABLED is set |
| Start and cancel questions (one-off each, off until enabled) | Account holders who start or cancel Pro | Account email; log that it was sent; private unsubscribe token; their reply | Learn why people pay or leave, to improve the service | Legitimate interests; one-click unsubscribe in each email. Review before enabling: PECR may treat these as marketing, so confirm the basis, including for under-18s | Resend (EU/US); Supabase (EU); support mailbox | US (Resend): provider safeguards | Until account deletion; replies as for other messages | Server-only tables; once per account; off unless OUTREACH_EMAILS_ENABLED is set |
| Feedback and chosen comments | Signed-in users who send feedback | What they wrote; optional rating; date; whether they gave permission to quote and the display name they typed | Read feedback to improve the service; show chosen comments on the site | Legitimate interests (reading it); consent (publishing a comment, per message, ticked separately and not required) | Supabase (EU) | None | Until the person asks for removal or deletes their account | Server-only table with no client access; only chosen comments with permission are public (words and name only); admin-only curation |
| Payments | Payers (18+) | Stripe customer ID; plan; pass end date; consent record | Take payment, provide Pro | Contract; legal obligation (accounting) | Stripe (EU/US) | US: Stripe's safeguards | As required by law (typically 6 years for accounting) | Stripe-hosted checkout; webhook signature check |
| Hosting | All visitors | IP address, request logs | Run the site; prevent abuse | Legitimate interests | Vercel (global) | US/EU: Vercel's safeguards | Vercel log retention | HTTPS; rate limiting |
| Safeguarding records | People who contact us with a concern | Contact details; description of the concern | Protect young people | Vital interests / legitimate interests / legal obligation | DSL only | None | [Per safeguarding adviser] | Restricted access |

## Processor agreements to put in place
| Processor | Agreement | Where to accept it |
|---|---|---|
| OpenAI | Data Processing Addendum | OpenAI platform settings |
| Supabase | DPA | Supabase dashboard (organisation, legal documents) |
| Vercel | DPA | Vercel dashboard or vercel.com/legal |
| Stripe | Data Processing Agreement (part of Stripe's services agreement) | Stripe dashboard |
| Upstash (if used) | DPA | Upstash console |
