# Mock interview and video interview: what each element rests on

Research date 29 November 2026. Rule for this section of the site: every element a user reads must trace to a source, and where no source exists the page must say so. "Official" means a statement published by the body concerned. "Reported" means candidate and prep-site reports, as in `13-video-interviews.md`. Secondary means we saw the finding in a search summary, not the paper.

## 1. What HireVue says about how answers are evaluated (official)

Read directly on https://www.hirevue.com/platform/our-science (HireVue's own help-centre articles returned 403, so their detail is from search summaries only):
- AI-scored assessments analyse "the transcript of what a candidate says", and not "facial expressions, body language, appearance, background, or tone of voice". HireVue "does not use facial analysis" in its assessments.
- Scoring is against "job-related competencies and defined evaluation criteria", established "for the role rather than applying one universal Hirevue score to every candidate".
- Scores are "tied to behavioral anchors (BARS)". The page does not define BARS or give the scale.
- "Recruiters always make the final call." Candidates can opt out of AI scoring (mechanics not stated).
- HireVue's help centre (search summary, not read): models were built by I-O psychologists scoring responses with behaviourally anchored rating scales.

**Consequences for the site:** mark content, not delivery; mark against behaviours, not an invented scale; say that employers set their own criteria and that people make the final decision.

## 2. Behavioural anchors we can use (official)

The Civil Service Success Profiles behaviours, https://www.gov.uk/government/publications/success-profiles/success-profiles-civil-service-behaviours (updated 29 January 2025), publish "examples of effective behaviour" for each behaviour at AA and AO grade, the entry grades. They are written as things you can see someone do, which is what BARS anchors are. The page also says behaviours can be assessed through application forms, interviews, assessment centres and simulations including presentation, in-tray, written, group and role-play exercises, and recommends STAR: "set the scene, show what and how you did and the overall outcome". It gives no mark scheme or scoring scale.

Used in `lib/interview-anchors.ts`: Working together, Making effective decisions, Developing self and others, Changing and improving, Managing a quality service, Delivering at pace, Leadership, and Communicating and influencing, with the published wording kept in each indicator's `quote`.

Not covered by anything published: motivation, strengths, commercial-awareness and technical answers have no official anchors at this level. They are marked only on reported guidance (specific, own part, own story, names the role), and every screen says so.

## 3. Research on marking and preparation (secondary: from search summaries)

| Finding | Use | Source |
|---|---|---|
| Interviews with anchored rating scales had higher criterion validity (.35 vs .26) and rater agreement (.77 vs .73) than ones without, in a review of past-behaviour studies | Supports marking against anchored indicators, not a free 0 to 100 | Levashina, Hartwell, Morgeson and Campion (2014), Personnel Psychology 67(1), via secondary summaries |
| Structured interviews predict job performance better than unstructured | Supports question themes and a fixed rubric | Huffcutt and Arthur (1994), via secondary summaries |
| Preparation time before answering raises interview performance ratings in asynchronous video interviews | Keep think time; explain why practising with it matters | Basch et al. (2021), International Journal of Selection and Assessment, https://onlinelibrary.wiley.com/doi/10.1111/ijsa.12341 |
| Longer preparation time and re-recording opportunities raised ratings and made applicant reactions more favourable | Re-record presets are a real difference between employers; show them | Roulin, Wong, Langer and Bourdage (2022), via search listing |
| Answer length was positively correlated with performance ratings | Do not coach people to cut answers short; the 1 to 2 minute advice is reported guidance only | Basch et al. (2021) |
| Applicants rated higher in asynchronous than live structured interviews, possibly because of preparation time; one later study found no difference when preparation time was removed | Do not claim video is easier or harder | Langer et al. (2017); Kleinlogel et al. (2023), via search listings |

Not found: any study on what separates scores for content versus delivery in video interviews, and any evidence that filler words or speaking pace change ratings.

## 4. Element by element

| Element | Basis | Status |
|---|---|---|
| Timing presets (think time, answer time, questions, retakes) | HireVue guidance (official for the default); per-firm values are candidate reports and labelled | Backed; per-firm values are reported |
| Question themes per stage (`THEMES`) | Our own selection from the question types in `13-video-interviews.md` section 3 (reported) | Reported types only; no research says these five per stage are the right five |
| Generated questions | Model, from our themes, the advert and the firm profile | Not independently sourced; may reuse a reported question where one fits |
| Marking: behaviours shown | Civil Service published behaviours (competency, ethics) plus reported guidance | Backed (new) |
| Evidence quotes | Each tick must quote the candidate; the code rejects quotes not found in the answer | Backed by construction (new) |
| 0 to 100 and 0 to 10 scores | Computed from the share of indicators shown; previously the model's opinion, with "5 is average for a teenager" invented | Replaced |
| Six skill bars (structure, specificity, motivation and so on) | Model opinion, no anchor | Removed from the screen; kept optional in saved data |
| STAR parts | Civil Service guidance recommends STAR for examples | Backed |
| Stronger answer | Model, told to use only what the candidate said and to mark gaps `[add detail]` | Guarded, not sourced |
| Delivery note (pace, filler words) | Worked out from the transcript. HireVue says AI scoring ignores tone and visuals; no research found on fillers or pace | Kept as an aside, now labelled as not affecting marks |
| Video presets "like a real HireVue interview" | HireVue's format and reported per-firm settings | Backed for format; scoring on our side is practice, not HireVue's |
| "Why this firm" and other model-answer guidance in `13` section 4 | Reported guidance (Interview Guys, Management Consulted) | Reported |

## 5. Still unbacked or open

1. Marking for motivation, strengths, commercial and technical answers uses reported guidance only. A better basis would be employer-published criteria for those stages (employer values and behaviours are in `lib/firms`), or the Civil Service Strengths framework (https://www.gov.uk/government/publications/success-profiles/success-profiles-strengths, not yet read).
2. CV, personal statement and cover letter review still show "Score out of 100" produced by the model. Same fix needed.
3. Mock-process scoring (`lib/mockprocess/score.ts`) is separate and still model-scored.
4. The five themes per stage have no source of their own.
5. HireVue's help-centre articles on BARS and opt-out were blocked; if someone can open them in a browser, their text should replace the summary-level claims above.
6. Basch and Roulin findings come from search summaries; the papers should be read before they are quoted in user-facing copy.
