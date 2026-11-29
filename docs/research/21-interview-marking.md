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

## 4. Further sources read (29 November 2026)

- **Civil Service strengths framework** (https://www.gov.uk/government/publications/success-profiles/success-profiles-strengths, read in full): "Strengths are the things that we do regularly, do well and that motivate us." Three elements: performance ("you can perform an activity/behaviour to a high level of capability"), engagement ("you feel motivated, enthused and empowered when doing the activity"), use ("you do the activity regularly and as often as possible"). "There are no right or wrong answers", and candidates should not rehearse. Used for strengths questions.
- **UCAS personal statement** (https://www.ucas.com/applying/applying-to-university/writing-your-personal-statement/how-to-write-your-personal-statement, read): the three questions, 4,000 characters, what to include, and what to avoid: exaggeration ("you may be asked to expand in an interview"), clichés and quotes, repeating yourself across the questions. Used for personal statements and motivation answers.
- **UCAS cover letter** (https://www.ucas.com/careers-advice/how-to-write-a-cover-letter, read): state the role, relate achievements to the skills in the job description, show research and genuine interest in the organisation, include stats where possible, do not repeat the CV word for word, finish with a short conclusion, roughly one side of A4. Used for cover letters.
- **UCAS CV** (https://www.ucas.com/careers-advice/how-to-write-a-cv, read): sections (contact details, introduction, work experience, education, other achievements and skills, hobbies), tailor to the job description, two sides of A4, "work experience and qualifications will usually be the deciding factor". The National Careers Service CV page returned 404. Used for CVs.
- **University of York assessment centres** (https://www.york.ac.uk/students/work-volunteering-careers/apply-interview/assessment-centres/, read): named criteria per exercise. Group: team work, collaboration without dominating, communication (listening, expressing ideas, persuasion), problem solving, setting goals and priorities. Presentation: communication, time management, thinking and delivering under pressure, responding to questions. Case study: analytical thinking, identifying key issues, logical reasoning, commercial awareness, a persuasive and justified recommendation. In-tray: prioritising, organising, analysing, time management, written communication, explaining your rationale. Used for assessment-centre exercises in mock processes. (The Sheffield page returned 404; Kent redirected.)
- **Commercial awareness**: university careers services and ICAEW describe it as understanding how an organisation operates and the wider environment (customers, competitors, suppliers, the economy), shown by researching the employer and sector and giving an opinion backed by evidence. Aimed at graduates, not school leavers specifically. Used for commercial questions.
- **Technical interviews**: university career services and employer-insight pages agree that interviewers assess how you think: say your reasoning aloud, check you understand the problem and state assumptions, discuss trade-offs, communicate clearly. Used for technical questions.
- **Employer values**: every mock interview, motivation, strengths and ethics answer, statement, answer and cover letter also checks for one of the chosen employer's own published values (from `lib/firms`).

## 5. Element by element

| Element | Basis |
|---|---|
| Interview marking, competency and ethics | Civil Service behaviours at AA and AO, published wording kept; STAR; reported guidance on own part and results |
| Interview marking, strengths | Civil Service strengths framework: perform, engage, use |
| Interview marking, motivation | UCAS preparation and future-plans questions; reported guidance on being specific and naming the role |
| Interview marking, commercial | Commercial awareness definition and what employers look for |
| Interview marking, technical | Technical interview guidance: reasoning aloud, assumptions, trade-offs, plain words |
| Employer fit | The chosen employer's own published values |
| Personal statement, application answer, cover letter, CV marking | UCAS guidance (statement, cover letter, CV); Civil Service STAR for written examples |
| Length, word limit, personal details | Decided by code from the text, never by the model |
| Mock process interview and video stages | Employer's own framework plus STAR and reported guidance |
| Mock process exercises | York named criteria for case, presentation, group and in-tray |
| Every tick | Needs the candidate's own words, checked in code; marks are computed from verified indicators |
| Timing presets | HireVue guidance (default); per-firm values are candidate reports, labelled |
| Question themes | The question types in `13-video-interviews.md` section 3 |
| Delivery note (pace, fillers) | A side note from the transcript; HireVue says its AI scoring ignores tone and visuals, so it does not affect marks |
| Preparation time and re-record presets | Research shows both raise ratings in recorded interviews (Basch 2021; Roulin et al. 2022); presets follow each employer's reported settings |

Nothing in this file is shown on the site. Sources are kept here and in code comments for maintenance.

## 6. Mock processes and presentation practice

- Every employer mock is built from what the employer's own stage text says the assessment centre contains (`exerciseParts` in `lib/mockprocess/auto.ts`): a group exercise becomes a scripted group stage, a role-play a scripted role-play, a presentation a presentation plus assessor questions, an in-tray or written task a written exercise, a case study a case study. Of the 21 auto-built exercise stages, 13 name a group exercise, 9 a presentation, and others an in-tray task or role-play; all were previously built as the same generic case study.
- Group and role-play stages are scripted conversations marked on four behaviours (collaboration, influence, listening, initiative). The criteria they test are the ones the University of York names for group exercises: team work, collaborating without dominating, communication (listening, expressing ideas, persuasion), problem solving, setting goals and priorities. The role-play practises the same behaviours with a customer.
- Presentations are marked on a clear message, structure, time and responding to questions (York: communication, time management, thinking and delivering under pressure, responding to questions). Assessor questions are marked on answering directly, justifying choices and being honest about weak points.
- Written exercises are marked on prioritising, organising, explaining rationale and written communication (York in-tray criteria).
- Five hand-built mocks (Barclays, Lloyds, J.P. Morgan, Morgan Stanley, Amazon) previously said group exercises cannot be simulated alone; each now has a scripted group stage with a note that the employer's real task is not published or differs.
- FCA now has a mock (two published stages, one of them an assessment centre). CIBC publishes one stage and the Civil Service Fast Track route is retired, so neither has a mock.
- Presentation practice (`/presentation`) lets a user choose a brief, preparation time (5, 10 or 15 minutes) and presenting time (3, 5 or 7 minutes). Employers set their own, so these are typical settings and the page says to check the invitation.
- The briefs, scenarios and written tasks are original: employers do not publish theirs.
