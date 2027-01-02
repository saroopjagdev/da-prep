import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// A signed-in browser without a real Supabase: supabase-js reads this session from local storage (key sb-<host>-auth-token).
const signedIn = (page: Page) =>
  page.addInitScript(() => {
    const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
    const exp = Math.floor(Date.now() / 1000) + 24 * 3600;
    const user = { id: "00000000-0000-0000-0000-000000000001", aud: "authenticated", role: "authenticated", email: "e2e@example.com", app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() };
    const jwt = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, exp, role: "authenticated" })}.sig`;
    localStorage.setItem("sb-localhost-auth-token", JSON.stringify({ access_token: jwt, refresh_token: "e2e-refresh", token_type: "bearer", expires_in: 86400, expires_at: exp, user }));
  });

const clearRuns = (page: Page) => page.evaluate(() => localStorage.clear());

test("finance is a sector page with its calendar, and old finance links redirect", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/finance");
  await expect(page).toHaveURL(/\/sectors\/finance$/);
  await page.getByRole("link", { name: /season calendar/i }).first().click();
  await expect(page.getByRole("heading", { name: /finance application calendar/i })).toBeVisible();
  await expect(page.getByText("Goldman Sachs").first()).toBeVisible();
});

test("a firm-specific text interview reaches marked feedback", async ({ page }) => {
  await signedIn(page);
  await page.goto("/interview?firm=morgan-stanley");
  await expect(page.getByRole("combobox", { name: /^Employer/ })).toHaveValue("morgan-stanley");
  await page.getByRole("button", { name: "Commercial awareness" }).click();
  await page.getByRole("button", { name: /start interview/i }).click();
  for (let i = 0; i < 5; i++) {
    await expect(page.getByText(`Question ${i + 1} of 5`)).toBeVisible();
    const box = page.getByLabel("Your answer");
    const go = page.getByRole("button", { name: /next question|finish and get feedback/i });
    // Fill until the button enables: the question can re-render as it arrives and clear an early keystroke.
    await expect(async () => {
      await box.fill("I follow interest rate news and how it affects clients borrowing and trading.");
      await expect(go).toBeEnabled({ timeout: 1000 });
    }).toPass();
    await go.click();
  }
  await expect(page.getByText("Next 3 things to practise")).toBeVisible();
  await expect(page.getByRole("meter")).toHaveCount(6);
});

test("a text interview can ask one follow-up question after an answer, then moves on", async ({ page }) => {
  await signedIn(page);
  await page.goto("/interview?firm=morgan-stanley");
  await page.getByRole("button", { name: "Commercial awareness" }).click();
  await page.getByLabel("Ask me one follow-up question after each answer").check();
  await page.getByRole("button", { name: /start interview/i }).click();
  await expect(page.getByText("Question 1 of 5")).toBeVisible();
  const box = page.getByLabel("Your answer", { exact: true });
  const ask = page.getByRole("button", { name: /submit and get a follow-up/i });
  await expect(async () => {
    await box.fill("I follow interest rate news and how it affects clients borrowing and trading.");
    await expect(ask).toBeEnabled({ timeout: 1000 });
  }).toPass();
  await ask.click();
  await expect(page.getByText("Follow-up question", { exact: true })).toBeVisible();
  await page.getByLabel("Your answer to the follow-up question").fill("I measured it by reading the Bank of England decision each month.");
  await page.getByRole("button", { name: /next question/i }).click();
  await expect(page.getByText("Question 2 of 5")).toBeVisible();
  await expect(page.getByText("Follow-up question", { exact: true })).toBeHidden();
});

test("the cover letter planner shows an employer's values, counts words and copies the letter", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => undefined);
  await page.goto("/cover-letter");
  await expect(page.getByRole("heading", { level: 1, name: "Cover letter planner" })).toBeVisible();
  await page.getByRole("combobox", { name: /^Employer/ }).selectOption({ label: "Barclays" });
  await expect(page.getByRole("heading", { name: /What Barclays looks for/ })).toBeVisible();
  await page.getByLabel("Your name (for the sign-off)").fill("Alex Smith");
  await page.locator("#part-0").fill("I am applying for the degree apprenticeship because I enjoy numbers and teamwork.");
  await expect(page.getByText("13 words").first()).toBeVisible();
  await expect(page.getByLabel("Your letter").getByText("Yours sincerely,")).toBeVisible();
  await expect(page.getByLabel("Your letter").getByText("Alex Smith")).toBeVisible();
  await expect(page.getByRole("button", { name: "Copy letter" })).toBeEnabled();
});

test("a practice test can be completed and reviewed", async ({ page }) => {
  await signedIn(page);
  await page.goto("/tests/capp-critical");
  await clearRuns(page);
  await page.reload();
  await page.getByRole("button", { name: /^start/i }).first().click();
  await expect(page.getByRole("heading", { name: /question \d+ of/ })).toBeVisible();
  for (let i = 0; i < 20; i++) {
    if (!(await page.getByRole("heading", { name: /question \d+ of/ }).count())) break;
    await page.locator("main input[type=radio]").first().click();
    await page.getByRole("button", { name: /^(next|finish|submit)/i }).last().click();
  }
  await expect(page.getByText(/% correct/)).toBeVisible();
});

test("a bank mock process runs to its report", async ({ page }) => {
  await signedIn(page);
  await page.goto("/mock/bank-of-america");
  await clearRuns(page);
  await page.reload();
  for (let i = 0; i < 40; i++) {
    if (await page.getByText(/: report/).count()) break;
    const box = page.locator("main textarea:visible").first();
    if ((await box.count()) && !(await box.inputValue())) await box.fill("In Year 12 I led a team project; we planned weekly and finished early with top marks.");
    await page.locator("main .btn-primary:visible:not([disabled])").first().click();
    await page.waitForTimeout(300);
  }
  await expect(page.getByText(/: report/)).toBeVisible();
});

test("one stage of a mock process can be practised on its own, and it leaves no paused run behind", async ({ page }) => {
  await signedIn(page);
  await page.goto("/mock/bank-of-america");
  await clearRuns(page);
  await page.reload();
  await page.getByRole("button", { name: /Practise only stage \d+/ }).first().click();
  await expect(page.getByText(/practising this stage on its own/)).toBeVisible();
  for (let i = 0; i < 40; i++) {
    if (await page.getByRole("button", { name: "Back to the stages" }).count()) break;
    const box = page.locator("main textarea:visible").first();
    if ((await box.count()) && !(await box.inputValue())) await box.fill("In Year 12 I led a team project; we planned weekly and finished early with top marks.");
    await page.locator("main .btn-primary:visible:not([disabled])").first().click();
    await page.waitForTimeout(300);
  }
  await expect(page.getByRole("button", { name: "Back to the stages" })).toBeVisible();
  // A single stage never writes the paused-run slot, so the intro still offers a fresh start rather than a resume.
  expect(await page.evaluate(() => localStorage.getItem("da-prep:mock-run:bank-of-america"))).toBeNull();
  await page.getByRole("button", { name: "Back to the stages" }).click();
  await expect(page.getByRole("button", { name: "Start the mock process" })).toBeVisible();
});

test("feedback: any member can send it, and the permission to show it is a separate, unticked box", async ({ page }) => {
  await signedIn(page);
  let sent: Record<string, unknown> | null = null;
  await page.route("**/api/feedback", async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/feedback");
  await expect(page.getByRole("heading", { name: "Tell us how Level6 is going" })).toBeVisible();
  const permission = page.getByRole("checkbox", { name: /You may show my comment/ });
  await expect(permission).not.toBeChecked();
  await expect(page.getByLabel("Name to show")).toHaveCount(0);
  // A low rating is collected in full but is never offered for the site: the question changes and the permission box goes.
  await page.getByLabel("1 star").check({ force: true });
  await expect(permission).toHaveCount(0);
  await page.getByLabel("What should we fix or do better?").fill("The tests were too easy for me.");
  await page.getByRole("button", { name: "Send feedback" }).click();
  await expect(page.getByRole("status")).toContainText("Thank you");
  expect(sent).toMatchObject({ rating: 1, message: "The tests were too easy for me.", mayQuote: false });
});

test("feedback: a 4 or 5 star comment can be offered for the site, with a name, and a rating link pre-fills", async ({ page }) => {
  await signedIn(page);
  let sent: Record<string, unknown> | null = null;
  await page.route("**/api/feedback", async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({ json: { ok: true } });
  });
  await page.goto("/feedback?r=5");
  await expect(page.getByLabel("5 stars")).toBeChecked();
  await page.getByLabel("What is working, and what is not?").fill("The mock interviews helped a lot.");
  await page.getByRole("checkbox", { name: /You may show my comment/ }).check();
  await page.getByLabel("Name to show").fill("Aisha, Year 13");
  await page.getByRole("button", { name: "Send feedback" }).click();
  await expect(page.getByRole("status")).toContainText("Thank you");
  expect(sent).toMatchObject({ rating: 5, mayQuote: true, displayName: "Aisha, Year 13" });
});

test("a member gets a Dashboard link in the main menu, and a visitor does not", async ({ page, isMobile }) => {
  test.skip(isMobile, "the text menu is the desktop navigation");
  const nav = page.getByRole("navigation", { name: "Main" });
  await page.goto("/pricing");
  await expect(nav.getByRole("link", { name: "Pricing" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Dashboard", exact: true })).toHaveCount(0);
  await signedIn(page);
  await page.goto("/pricing");
  await nav.getByRole("link", { name: "Dashboard", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
});

test("opportunities: set my status from the row dropdown, add notes, and it survives a reload", async ({ page }) => {
  await signedIn(page);
  await page.goto("/opportunities");
  await clearRuns(page);
  await page.reload();
  await page.getByLabel("Search employers or programmes").fill("ubs");
  const row = page.locator("tbody tr").filter({ hasText: "UBS" }).first();
  await row.getByLabel("My status for UBS").selectOption("Applied");
  await row.getByRole("button", { name: /Notes and stages for UBS/ }).click();
  await expect(page.getByText(/Stages: 0 of \d+ done/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /My tracker/ }).click();
  await expect(page.locator("tbody tr").filter({ hasText: "UBS" }).getByLabel("My status for UBS")).toHaveValue("Applied");
});

test("the My tracker button on the tracker page shows only the employers you have set a status for", async ({ page }) => {
  await signedIn(page);
  await page.goto("/opportunities");
  await clearRuns(page);
  await page.reload();
  await page.locator("tbody tr").filter({ hasText: "Barclays" }).first().getByLabel("My status for Barclays").selectOption("Interested");
  await page.getByRole("button", { name: /My tracker/ }).click();
  await expect(page.getByRole("button", { name: /My tracker/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByLabel(/My status for/)).toHaveCount(1);
});

test("the old tracker link goes to your list on opportunities", async ({ page }) => {
  await page.goto("/tracker");
  await expect(page).toHaveURL(/\/opportunities\?mine=1/);
});

test("employer pages link to matching practice", async ({ page }) => {
  await page.goto("/employers/goldman-sachs");
  await expect(page.getByRole("heading", { name: "At a glance" })).toBeVisible();
  await page.getByRole("link", { name: /run the goldman sachs mock process/i }).click();
  await expect(page).toHaveURL(/\/mock\/goldman-sachs/);
});

test("a short employer page says plainly when there is no degree apprenticeship", async ({ page }) => {
  await page.goto("/employers/dains");
  await expect(page.getByRole("heading", { level: 1, name: /Dains degree apprenticeship 2027/ })).toBeVisible();
  await expect(page.getByText("No degree apprenticeship found")).toBeVisible();
  await expect(page.getByRole("link", { name: "Open the page we read" })).toBeVisible();
});

test("pricing shows the single Pro plan and asks signed-out visitors to sign in", async ({ page }) => {
  await page.goto("/pricing");
  await expect(page.getByText("£9.99 a month").first()).toBeVisible();
  // Only one paid plan is sold: no pass, no other price.
  await expect(page.getByText("£17")).toHaveCount(0);
  await expect(page.getByText(/3-month pass|one-off/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Sign in" }).first()).toBeVisible();
});

test("unknown pages show a friendly 404", async ({ page }) => {
  const res = await page.goto("/this-page-does-not-exist");
  expect(res?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

const PAGES = ["/", "/opportunities", "/sectors/finance", "/sectors/finance/calendar", "/sectors/finance/myths", "/employers/ubs", "/deadlines", "/learn", "/learn/degree-apprenticeship-vs-university", "/tests/hsbc-simulate", "/mock/natwest", "/mock/santander", "/interview", "/tests", "/games", "/games/provider/arctic-shores", "/games/balloon", "/employers", "/tracker", "/review", "/cv", "/cover-letter", "/pricing", "/privacy", "/terms", "/accessibility"];

for (const path of PAGES) {
  test(`no automatically detectable accessibility problems on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForTimeout(800);
    const result = await new AxeBuilder({ page }).analyze();
    expect(result.violations.map((v) => v.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  });
}

test("related pages share tabs: tests and feedback", async ({ page }) => {
  await signedIn(page);
  await page.goto("/practice");
  await page.getByRole("navigation", { name: "Practice tests" }).getByRole("link", { name: "Employer-style tests" }).click();
  await expect(page).toHaveURL(/\/tests$/);
  await page.goto("/cv");
  await page.getByRole("navigation", { name: "CV and statement review" }).getByRole("link", { name: "Statement and answers" }).click();
  await expect(page).toHaveURL(/\/review$/);
});

test("opportunities are grouped by sector", async ({ page }) => {
  await signedIn(page);
  await page.goto("/opportunities");
  const groups = page.locator("tbody th[scope='colgroup']");
  await expect(groups.first()).toContainText("Finance and accountancy");
  await page.getByLabel("Filter by sector").selectOption({ label: "Engineering" });
  await expect(page.locator("tbody th[scope='colgroup']").first()).toContainText("Engineering");
});

test("opportunities scroll straight through with no Show more, and each sector folds away", async ({ page }) => {
  await signedIn(page);
  await page.goto("/opportunities");
  await expect(page.getByRole("button", { name: /show more/i })).toHaveCount(0);
  expect(await page.locator("tbody tr select[aria-label^='My status for']").count()).toBeGreaterThan(100);
  const first = page.locator("tbody th[scope='colgroup'] button").first();
  const rowsBefore = await page.locator("tbody tr select[aria-label^='My status for']").count();
  await first.click();
  await expect(first).toHaveAttribute("aria-expanded", "false");
  expect(await page.locator("tbody tr select[aria-label^='My status for']").count()).toBeLessThan(rowsBefore);
  await first.click();
  await expect(first).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("tbody tr select[aria-label^='My status for']")).toHaveCount(rowsBefore);
});

test("the deadlines table never squeezes a column, and on a phone the closing date sits under the employer", async ({ page, isMobile }) => {
  await page.goto("/deadlines");
  const table = page.getByRole("table", { name: /open now/i });
  await expect(table.locator("tbody tr").first()).toBeVisible();
  // A long closing note once made one column huge and crushed the others to a letter wide.
  const widths = await table.locator("thead th:visible").evaluateAll((ths) => ths.map((t) => t.getBoundingClientRect().width));
  expect(Math.min(...widths)).toBeGreaterThan(70);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  if (isMobile) await expect(table.locator("tbody tr").first().getByText(/Closes /)).toBeVisible();
});

test("employer guides and mock processes live together on one page, grouped by sector with a search box", async ({ page }) => {
  await page.goto("/employers");
  await expect(page.getByRole("heading", { level: 1, name: "Employer guides" })).toBeVisible();
  expect(await page.getByRole("link", { name: "Read the guide" }).count()).toBeGreaterThan(30);
  expect(await page.getByRole("link", { name: "Run the mock" }).count()).toBeGreaterThan(5);
  await page.getByLabel("Search employers").fill("natwest");
  await expect(page.getByRole("link", { name: "Read the guide" })).toHaveCount(1);
  await expect(page.getByRole("link", { name: "Run the mock" })).toHaveAttribute("href", "/mock/natwest");
  await page.getByRole("link", { name: "Read the guide" }).click();
  await expect(page).toHaveURL(/\/employers\/natwest/);
  await page.getByRole("link", { name: /Run the NatWest.* mock process/ }).first().click();
  await expect(page).toHaveURL(/\/mock\/natwest/);
  await expect(page.getByRole("link", { name: /Read the NatWest.* guide/ })).toBeVisible();
});

test("the old mock index and guides filter links go to the employer guides page", async ({ page }) => {
  await page.goto("/mock");
  await expect(page).toHaveURL(/\/employers$/);
  await page.goto("/opportunities?guides=1");
  await expect(page).toHaveURL(/\/employers$/);
});

test("the landing page stays full width even if the server sent it inside the narrow page column", async ({ page }) => {
  // A cached server render of "/" once carried the max-w-5xl wrapper, which clipped the hero and its floating cards until the
  // visitor navigated away and back. Recreate that wrapper and check the hero still spans the window.
  await page.goto("/");
  const hero = page.locator(".landing > section").first();
  await expect(hero).toBeVisible();
  await page.locator(".page-shell").evaluate((el) => {
    el.setAttribute("class", "page-shell animate-fade-up mx-auto w-full max-w-5xl px-4 py-10 sm:pb-14");
  });
  const viewport = page.viewportSize()!.width;
  const box = (await hero.boundingBox())!;
  expect(Math.round(box.width)).toBeGreaterThanOrEqual(viewport - 20);
});

test("a new visitor sees the pitch with a way to start, and opportunities still follows ?q=", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Know every stage before you apply/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /See degree apprenticeships open now/ })).toBeVisible();
  // The decorative laptop on the landing page shows a copy of the dashboard, so look for the real heading, not the text.
  await expect(page.getByRole("heading", { name: "Your next steps" })).toBeHidden();
  await page.goto("/opportunities?q=natwest");
  await expect(page.getByLabel("Search employers or programmes")).toHaveValue("natwest");
  await expect(page.locator("tbody tr").filter({ hasText: "NatWest Group" }).getByText("Not open yet", { exact: true }).filter({ visible: true })).toBeVisible();
});

const withActivity = (page: Page) =>
  page.addInitScript(() => localStorage.setItem("da-prep:practice", JSON.stringify([{ id: "p1", date: new Date().toISOString(), category: "numerical", score: 7, total: 10 }])));

test("a signed-in person gets the dashboard instead of the pitch, and /?pitch=1 shows the pitch", async ({ page }) => {
  await signedIn(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Your next steps" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /Know every stage before you apply/ })).toBeHidden();
  await expect(page.getByRole("region", { name: "Start here" })).toBeVisible();
  await page.goto("/?pitch=1");
  await expect(page.getByRole("heading", { level: 1, name: /Know every stage before you apply/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your next steps" })).toBeHidden();
});

test("saved practice and a tracker without an account still get the landing page, not the dashboard", async ({ page }) => {
  await withActivity(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Know every stage before you apply/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your next steps" })).toBeHidden();
});

test("the dashboard has no accessibility problems", async ({ page }) => {
  await signedIn(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Your next steps" })).toBeVisible();
  await page.waitForTimeout(800); // let the fade-in finish, or axe reads blended colours
  const result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});

const usage = (page: Page, practice: { used: number; limit: number }) =>
  page.route("**/api/usage", (route) => route.fulfill({ json: { plan: "free", enforced: true, interviews: { used: 0, limit: 2 }, reviews: { used: 0, limit: 2 }, practice } }));

// On a phone the account links sit inside the Menu button.
const openMenu = async (page: Page, isMobile: boolean) => {
  if (isMobile) await page.getByRole("button", { name: "Menu" }).click();
};

test("the header offers Pricing to visitors and Go Pro to free members", async ({ page, isMobile }) => {
  await page.goto("/");
  await openMenu(page, isMobile);
  await expect(page.getByRole("link", { name: "Pricing", exact: true }).first()).toHaveAttribute("href", "/pricing");
  await signedIn(page);
  await usage(page, { used: 0, limit: 2 });
  await page.goto("/opportunities");
  await openMenu(page, isMobile);
  await expect(page.getByRole("link", { name: "Go Pro" }).first()).toHaveAttribute("href", "/pricing");
});

test("the deadlines page lists who is open, soonest closing first, with share and print", async ({ page }) => {
  await page.goto("/deadlines");
  await expect(page.getByRole("heading", { level: 1, name: /deadlines, 2027 intake/ })).toBeVisible();
  const open = page.getByRole("table", { name: /open now/i });
  await expect(open.locator("tbody tr").first()).toBeVisible();
  const closes = await open.locator("tbody tr td:nth-child(4)").allInnerTexts();
  expect(closes.length).toBeGreaterThan(0);
  await expect(page.getByRole("button", { name: "Share this page" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Print or save as PDF/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Create a free account" })).toHaveAttribute("href", "/login?mode=signup");
});

test("a visit counts its source and where it began, with nothing that identifies the visitor", async ({ page }) => {
  const sent: { event: string; source: string; campaign: string }[] = [];
  await page.route("**/api/event", (route) => {
    sent.push(JSON.parse(route.request().postData() ?? "{}"));
    return route.fulfill({ status: 204 });
  });
  await page.goto("/employers/ubs?utm_source=school&utm_campaign=Year 13 Talk");
  await expect.poll(() => sent.some((e) => e.event === "visit_employer")).toBe(true);
  const visit = sent.find((e) => e.event === "visit_employer")!;
  expect(Object.keys(visit).sort()).toEqual(["campaign", "event", "source"]);
  expect(visit.source).toBe("school");
  expect(visit.campaign).toBe("year-13-talk");
});

test("a signed-in member can follow an employer for deadline emails, and it reverts if saving fails", async ({ page }) => {
  await signedIn(page);
  let fail = false;
  const posts: { key: string; on: boolean }[] = [];
  await page.route("**/api/alerts", async (route) => {
    if (route.request().method() === "GET") return route.fulfill({ json: { keys: [] } });
    posts.push(JSON.parse(route.request().postData() ?? "{}"));
    return fail ? route.fulfill({ status: 500, json: { error: "Could not save that." } }) : route.fulfill({ json: { ok: true } });
  });
  await page.goto("/opportunities");
  const button = page.getByRole("button", { name: /Email me when .* opens and before it closes/ }).first();
  await expect(button).toHaveText("Alert me");
  await button.click();
  await expect(button).toHaveText("Alerts on");
  await expect(button).toHaveAttribute("aria-pressed", "true");
  expect(posts[0].on).toBe(true);
  fail = true;
  await button.click();
  await expect(page.getByRole("alert").filter({ hasText: "Could not save that." })).toBeVisible();
  await expect(button).toHaveText("Alerts on"); // the failed unfollow put it back
});

test("the unsubscribe page needs a button press and then confirms", async ({ page }) => {
  let posted = 0;
  await page.route("**/api/alerts/unsubscribe**", (route) => {
    posted++;
    return route.fulfill({ json: { ok: true } });
  });
  await page.goto("/unsubscribe?t=11111111-2222-3333-4444-555555555555");
  expect(posted).toBe(0); // opening the link alone changes nothing
  await page.getByRole("button", { name: "Stop all deadline emails" }).click();
  await expect(page.getByRole("status")).toContainText("You will not get any more deadline emails");
  expect(posted).toBe(1);
});

test("a Pro member sees no Go Pro prompt", async ({ page, isMobile }) => {
  await signedIn(page);
  await page.route("**/api/usage", (route) => route.fulfill({ json: { plan: "pro", enforced: true } }));
  await page.goto("/opportunities");
  await openMenu(page, isMobile);
  await expect(page.getByRole("link", { name: "Account" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Go Pro" })).toHaveCount(0);
});

test("free members are told about their free mock interviews, and that firm mock processes are Pro", async ({ page }) => {
  await signedIn(page);
  await usage(page, { used: 0, limit: 2 });
  await page.goto("/interview");
  await expect(page.getByText(/2 free marked mock interviews left/)).toBeVisible();
  await page.goto("/mock/bank-of-america");
  await expect(page.getByText(/Firm mock processes are part of Pro/).first()).toBeVisible();
});

test("free practice stops when the free tests are used, and says why", async ({ page }) => {
  await signedIn(page);
  await usage(page, { used: 2, limit: 2 });
  await page.goto("/practice");
  await expect(page.getByRole("heading", { name: /used your 2 free practice tests/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /Numerical/ }).first()).toBeDisabled();
  await page.goto("/tests/shl-numerical");
  await expect(page.getByRole("heading", { name: /used your 2 free practice tests/ })).toBeVisible();
});

const bonusUsage = (page: Page, steps: { applied: boolean; interview: boolean; practice: boolean }, unlocked = false) =>
  page.route("**/api/usage", (route) =>
    route.fulfill({
      json: {
        plan: "free",
        enforced: true,
        interviews: { used: 1, limit: unlocked ? 3 : 1 },
        reviews: { used: 0, limit: unlocked ? 3 : 1 },
        practice: { used: 1, limit: unlocked ? 3 : 1 },
        bonus: { unlocked, extra: 2, steps },
      },
    }),
  );

test("a free member who used their practice test sees which steps unlock 2 more of each", async ({ page }) => {
  await signedIn(page);
  await bonusUsage(page, { applied: false, interview: false, practice: true });
  await page.goto("/practice");
  await expect(page.getByRole("heading", { name: /used your 1 free practice test$/ })).toBeVisible();
  const note = page.getByRole("note").filter({ hasText: /unlock 2 more/ });
  await expect(note.getByRole("link", { name: "Apply to an employer from the tracker" })).toHaveAttribute("href", "/opportunities");
  await expect(note.getByText(/any two of these/)).toBeVisible();
  await expect(note.getByText("Start a practice test")).toBeVisible();
  await expect(note.getByRole("link", { name: "Start a practice test" })).toHaveCount(0); // done, so no longer a link
});

test("following an Apply link in the tracker tells the server, once the member is signed in", async ({ page }) => {
  await signedIn(page);
  await bonusUsage(page, { applied: false, interview: false, practice: false });
  let applied = 0;
  await page.route("**/api/tracker/applied", (route) => {
    applied++;
    return route.fulfill({ json: { ok: true } });
  });
  await page.route("https://**/*", (route) => route.abort()); // never leave the app: the click is what counts
  await page.goto("/opportunities");
  const link = page.getByRole("link", { name: /^(Apply|Careers)$/ }).first();
  await expect(link).toHaveAttribute("target", "_blank");
  await link.click();
  await expect.poll(() => applied).toBeGreaterThan(0);
});

test("free practice shows what is left", async ({ page }) => {
  await signedIn(page);
  await usage(page, { used: 1, limit: 2 });
  await page.goto("/practice");
  await expect(page.getByText("1 of 2 free practice tests left")).toBeVisible();
  await expect(page.getByRole("button", { name: /Numerical/ }).first()).toBeEnabled();
});

test("starting a test the server refuses shows its reason and does not start", async ({ page }) => {
  await signedIn(page);
  await usage(page, { used: 1, limit: 2 });
  await page.route("**/api/practice/start", (route) => route.fulfill({ status: 402, json: { error: "You've used your 2 free practice tests." } }));
  await page.goto("/tests/capp-critical");
  await page.evaluate(() => localStorage.removeItem("da-prep:assess-run:capp-critical"));
  await page.getByRole("button", { name: /^start/i }).first().click();
  await expect(page.locator("p[role=alert]")).toContainText("used your 2 free practice tests");
});

for (const [path, what] of [
  ["/practice", /take practice tests/],
  ["/tests/capp-critical", /take this practice test/],
  ["/mock/bank-of-america", /practise the Bank of America mock process/i],
  ["/interview", /practise a mock interview/],
  ["/review", /get CV and statement review/],
  ["/cv", /check your CV/],
  ["/stories", /build your stories bank/],
  ["/progress", /see your progress/],
] as const) {
  test(`without an account, ${path} asks for one instead of opening the tool`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: /create a free account to/i })).toContainText(what);
    await expect(page.getByRole("link", { name: "Create a free account" }).first()).toHaveAttribute("href", /^\/login\?mode=signup&next=/);
  });
}

test("without an account the opportunities list is view-only", async ({ page }) => {
  await page.goto("/opportunities");
  await expect(page.locator("tbody tr").first()).toBeVisible();
  await expect(page.getByLabel(/My status for/)).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Sign up to track" }).first()).toBeVisible();
  // After signing up they come back to the tracker they were using, not the home page.
  await expect(page.getByRole("link", { name: "Sign up to track" }).first()).toHaveAttribute("href", "/login?mode=signup&next=/opportunities");
  await expect(page.getByRole("button", { name: /My tracker/ })).toHaveCount(0);
});

test("employer pages show the firm's logo beside its name", async ({ page }) => {
  await page.goto("/employers/ubs");
  const logo = page.getByRole("img", { name: "UBS logo" });
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(0);
});

test("the sign up to track link stays on one line", async ({ page }) => {
  await page.goto("/opportunities");
  const box = await page.getByRole("link", { name: "Sign up to track" }).first().boundingBox();
  expect(box!.height).toBeLessThan(24);
});

test("sign in uses an email and password, with a way to create an account or reset", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByLabel("Email address")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await page.getByRole("button", { name: "Create an account" }).click();
  await expect(page.getByRole("button", { name: "Create free account" })).toBeVisible();
  await page.getByRole("button", { name: "Sign in" }).first().click();
  await page.getByRole("button", { name: "Forgot password?" }).click();
  await expect(page.getByRole("button", { name: "Email me a reset link" })).toBeVisible();
  await expect(page.getByLabel("Password")).toHaveCount(0);
});

const seedPractice = (page: Page) =>
  page.addInitScript(() => {
    const d = (n: number) => new Date(Date.now() - n * 864e5).toISOString();
    localStorage.setItem(
      "da-prep:practice",
      JSON.stringify([
        { id: "p3", date: d(1), category: "Numerical reasoning (SHL Verify Interactive style)", testId: "shl-numerical", score: 8, total: 10, seconds: 600 },
        { id: "p2", date: d(3), category: "Numerical reasoning (SHL Verify Interactive style)", testId: "shl-numerical", score: 6, total: 10, seconds: 700 },
        { id: "p1", date: d(6), category: "Numerical reasoning (SHL Verify Interactive style)", testId: "shl-numerical", score: 4, total: 10, seconds: 800 },
        { id: "v1", date: d(2), category: "Verbal reasoning (Cappfinity)", testId: "capp-verbal", score: 5, total: 12, seconds: 900 },
        { id: "old", date: d(5), category: "sjt", score: 3, total: 5 },
      ]),
    );
  });

test("progress shows each practice test over time, by skill, and what to practise next", async ({ page }) => {
  await signedIn(page);
  await seedPractice(page);
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Practice tests" })).toBeVisible();
  await expect(page.getByText("Tests taken").locator("..").getByText("5", { exact: true })).toBeVisible();
  // Weakest skill first, and it is what to practise next.
  await expect(page.getByText("Practise next").locator("..").getByText("Verbal reasoning")).toBeVisible();
  await expect(page.getByRole("img", { name: /scores over time: 3 attempts, from 40% .* to 80%/ })).toBeVisible();
  await expect(page.getByText("Up 40 points since your first attempt.")).toBeVisible();
  await page.getByText("All attempts").first().click();
  await expect(page.getByText("8/10 (80%)").first()).toBeVisible();
  // An older result saved before tests were tracked by id still shows, as a quick quiz.
  await expect(page.getByRole("heading", { name: "Quick quiz: Situational judgement" })).toBeVisible();
});

test("the progress page has no accessibility problems with history", async ({ page }) => {
  await signedIn(page);
  await seedPractice(page);
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Practice tests" })).toBeVisible();
  await page.waitForTimeout(800);
  const result = await new AxeBuilder({ page }).analyze();
  expect(result.violations.map((v) => v.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
});

test("finishing a practice test adds it to progress", async ({ page }) => {
  await signedIn(page);
  await page.goto("/tests/capp-critical");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.getByRole("button", { name: /^start/i }).first().click();
  await expect(page.getByRole("heading", { name: /question \d+ of/ })).toBeVisible();
  for (let i = 0; i < 20; i++) {
    if (!(await page.getByRole("heading", { name: /question \d+ of/ }).count())) break;
    await page.locator("main input[type=radio]").first().click();
    await page.getByRole("button", { name: /^(next|finish|submit)/i }).last().click();
  }
  await expect(page.getByText(/% correct/)).toBeVisible();
  await page.goto("/progress");
  await expect(page.getByRole("heading", { name: "Practice tests" })).toBeVisible();
  await expect(page.getByText("1 attempt").first()).toBeVisible();
});

// A visitor without an account gets one free go at each game (up to three games), kept as a flag in the browser (lib/guestGames.ts).
const usedGo = (page: Page, ids: string[]) => page.addInitScript((v) => localStorage.setItem("l6:guest-games", v), JSON.stringify(ids));

test("a visitor without an account can try a game once: the description, a Start button and a note that no account is needed", async ({ page }) => {
  await page.goto("/games/balloon");
  await expect(page.getByRole("heading", { level: 1, name: "Balloon bank" })).toBeVisible();
  await expect(page.getByText("Have a go, no account needed")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  await expect(page.getByText(/Appetite for risk/)).toBeVisible();
});

test("a visitor's free go runs to a result and then asks them to create an account, which leads back to the game", async ({ page }) => {
  await page.goto("/games/balloon");
  await page.getByRole("button", { name: "Start" }).click();
  const result = resultRegion(page);
  for (let n = 0; n < 60 && !(await result.isVisible()); n++) {
    await page.getByRole("button", { name: "Pump" }).click();
    const bank = page.getByRole("button", { name: /^Bank/ });
    if (await bank.isEnabled().catch(() => false)) await bank.click();
  }
  await expect(result).toBeVisible();
  await expect(page.getByRole("heading", { name: "That was your free go. Want another?" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Play again" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Create a free account" })).toHaveAttribute("href", "/login?mode=signup&next=%2Fgames%2Fballoon");
  // The go is used: coming back shows the sign-up card, not the game.
  await page.reload();
  await expect(page.getByRole("heading", { name: "Create a free account to play Balloon bank again" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start" })).toHaveCount(0);
});

// Every playable game, not just one: once the free go at it is used, a visitor gets the sign-up card and no Start button.
for (const id of ["balloon", "cards", "tower", "digit-span", "flashback", "stop", "sequence", "keypress", "money-exchange-1", "stroop"]) {
  test(`the ${id} game asks a visitor to create an account once their free go is used`, async ({ page }) => {
    await usedGo(page, [id]);
    await page.goto(`/games/${id}`);
    await expect(page.getByRole("heading", { name: /^Create a free account to play .* again$/ })).toBeVisible();
    await expect(page.getByText("You have had your free go at this one.")).toBeVisible();
    await expect(page.getByRole("button", { name: /^(Start|Play|Begin)/ })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Create a free account" }).first()).toHaveAttribute("href", new RegExp(`^/login\\?mode=signup&next=%2Fgames%2F${id}$`));
  });
}

test("a visitor who has tried three games is asked to create an account for a fourth", async ({ page }) => {
  await usedGo(page, ["cards", "tower", "stroop"]);
  await page.goto("/games/balloon");
  await expect(page.getByRole("heading", { name: /^Create a free account to play .* again$/ })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start" })).toHaveCount(0);
});

test("the Neurosight page is an explainer: its games open with a free go for a visitor", async ({ page }) => {
  await page.goto("/games/provider/neurosight");
  await expect(page.getByRole("heading", { level: 1, name: /Neurosight practice/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^(Start|Play|Begin)/ })).toHaveCount(0);
  await page.getByRole("link", { name: "Play", exact: true }).first().click();
  await expect(page).toHaveURL(/\/games\/(flashback|digit-span|reaction)$/);
  await expect(page.getByText("Have a go, no account needed")).toBeVisible();
});

test("a signed-in member can play Four decks to the end and see their numbers and the disclaimer", async ({ page }) => {
  await signedIn(page);
  await page.goto("/games/cards");
  await expect(page.getByText(/not affiliated with or endorsed/i).first()).toBeVisible();
  await page.getByRole("button", { name: "Start" }).click();
  for (let i = 0; i < 40; i++) await page.getByRole("button", { name: "Draw a card from deck C" }).click();
  await expect(page.getByRole("region", { name: "Your result" })).toBeVisible();
  await expect(page.getByText("Steadier decks (C and D)")).toBeVisible();
  await expect(page.getByRole("button", { name: "Play again" })).toBeVisible();
});

test("a signed-in member can play Balloon bank to the end", async ({ page }) => {
  await signedIn(page);
  await page.goto("/games/balloon");
  await page.getByRole("button", { name: "Start" }).click();
  const result = page.getByRole("region", { name: "Your result" });
  for (let n = 0; n < 40 && !(await result.isVisible()); n++) {
    await page.getByRole("button", { name: "Pump" }).click();
    const bank = page.getByRole("button", { name: /^Bank/ });
    if (await bank.isEnabled().catch(() => false)) await bank.click();
  }
  await expect(result).toBeVisible();
  await expect(page.getByText("Balloons burst")).toBeVisible();
});

test("an employer whose process names a game provider links to that provider's page, which lists its employers and games", async ({ page }) => {
  await page.goto("/employers/airbus");
  await expect(page.getByText("Practise the games:").first()).toBeVisible();
  await page.getByRole("link", { name: "Arctic Shores" }).first().click();
  await expect(page).toHaveURL(/\/games\/provider\/arctic-shores$/);
  await expect(page.getByRole("heading", { name: "Arctic Shores practice" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Airbus" }).first()).toHaveAttribute("href", "/employers/airbus");
  await expect(page.getByRole("link", { name: "Play" }).first()).toHaveAttribute("href", "/games/balloon");
});

test("the games hub starts with providers, each listing its employers and linking to its page", async ({ page }) => {
  await page.goto("/games");
  const first = page.getByRole("heading", { name: "Arctic Shores", level: 3 });
  await expect(first).toBeVisible();
  await page.getByRole("link", { name: "Open Arctic Shores" }).click();
  await expect(page).toHaveURL(/\/games\/provider\/arctic-shores$/);
});

const startGame = async (page: Page, id: string) => {
  await signedIn(page);
  await page.goto(`/games/${id}`);
  await page.getByRole("button", { name: "Start" }).click();
};
const resultRegion = (page: Page) => page.getByRole("region", { name: "Your result" });

test("Colour words runs to its result", async ({ page }) => {
  await startGame(page, "stroop");
  for (let i = 0; i < 40; i++) await page.getByRole("button", { name: /^red/i }).click();
  await expect(resultRegion(page)).toBeVisible();
  await expect(page.getByText("Average time, word differs from ink")).toBeVisible();
});

test("Money exchange runs both parts to its result", async ({ page }) => {
  await startGame(page, "money");
  for (let i = 0; i < 6; i++) await page.getByRole("button", { name: /^Send \d+/ }).click();
  await expect(page.getByText(/Part 2/)).toBeVisible();
  for (let i = 0; i < 8; i++) await page.getByRole("button", { name: "Accept" }).click();
  await expect(resultRegion(page)).toBeVisible();
  await expect(page.getByText("Average sent to partner")).toBeVisible();
});

test("Tower can be solved in the fewest moves on every level", async ({ page }) => {
  await startGame(page, "tower");
  const peg = (n: number) => page.getByRole("button", { name: new RegExp(`^Peg ${n + 1}`) });
  async function solve(k: number, from: number, to: number, via: number) {
    if (k === 0) return;
    await solve(k - 1, from, via, to);
    await peg(from).click();
    await peg(to).click();
    await solve(k - 1, via, to, from);
  }
  for (const discs of [3, 4, 5]) await solve(discs, 0, 2, 1);
  await expect(resultRegion(page)).toBeVisible();
  await expect(page.getByText("Every level in the fewest moves")).toBeVisible();
});

test("Digit span: the digits shown can be typed back and are marked correct", async ({ page }) => {
  await startGame(page, "digit-span");
  const seen: string[] = [];
  let gap = true;
  const input = page.locator("#span-answer");
  for (let n = 0; n < 200 && !(await input.isVisible()); n++) {
    const label = await page.locator('p[aria-live="assertive"][aria-label^="Digit "]').first().getAttribute("aria-label", { timeout: 100 }).catch(() => null);
    if (label && gap) seen.push(label.replace("Digit ", ""));
    gap = !label;
    await page.waitForTimeout(80);
  }
  expect(seen).toHaveLength(3);
  await input.fill(seen.join(""));
  await page.getByRole("button", { name: "Check" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Correct." })).toBeVisible();
});

test("Keypress runs through its five rounds to a result", async ({ page }) => {
  await startGame(page, "keypress");
  await page.getByRole("button", { name: /^Press/ }).click();
  await expect(resultRegion(page)).toBeVisible({ timeout: 40_000 });
  await expect(page.getByText("Presses while told to wait")).toBeVisible();
});

test("Flashback, Shape reaction and Block sequence start and take input", async ({ page }) => {
  await startGame(page, "flashback");
  await page.getByRole("button", { name: /^Same/ }).click();
  await page.getByRole("button", { name: /^Different/ }).click();
  await expect(page.getByText(/2 answered/)).toBeVisible();

  await page.goto("/games/reaction");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText("Shape 1 of 40")).toBeVisible();
  await page.getByRole("button", { name: /^Press/ }).click(); // too early: counted, not a crash

  await page.goto("/games/sequence");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByText(/Tap the tiles in the same order/)).toBeVisible({ timeout: 15_000 });
  for (const t of [1, 2, 3]) await page.getByRole("button", { name: new RegExp(`^Tile ${t}`) }).click();
  await expect(page.getByRole("status").filter({ hasText: /Correct\.|Not quite/ })).toBeVisible();
});

test("a free member with an application at the online tests stage is offered Pro for that stage, with what is left", async ({ page }) => {
  await signedIn(page);
  await fakeUsage(free(0))(page);
  await page.addInitScript(() => localStorage.setItem("da-prep:applications", JSON.stringify([{ id: "a1", employer: "Arup", role: "Civil Engineering", deadline: "", status: "Online tests", notes: "" }])));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Online tests for Arup" })).toBeVisible();
  const note = page.getByRole("note", { name: "Pro for this stage" });
  await expect(note).toContainText("1 free practice test left");
  await expect(note.getByRole("link", { name: /Unlock unlimited practice/ })).toHaveAttribute("href", "/pricing");

  await page.unroute("**/api/usage");
  await fakeUsage(free(1))(page);
  await page.reload();
  await expect(page.getByRole("note", { name: "Pro for this stage" })).toContainText("used your free practice tests");

  await page.unroute("**/api/usage");
  await fakeUsage({ plan: "pro", enforced: true })(page);
  await page.reload();
  await expect(page.getByRole("note", { name: "Pro for this stage" })).toHaveCount(0);
});

test("a free member sees what a firm mock process contains, with a sample question, before any marked stage; a Pro member does not", async ({ page }) => {
  await signedIn(page);
  await fakeUsage(free(0))(page);
  await page.goto("/mock/natwest");
  const panel = page.getByRole("region", { name: "Part of Pro" });
  await expect(panel.getByRole("heading", { name: /Run the whole .* process/ })).toBeVisible();
  await expect(panel.getByText(/Sample question/)).toBeVisible();
  await expect(panel.getByRole("link", { name: /Unlock Pro/ })).toHaveAttribute("href", "/pricing");

  await page.unroute("**/api/usage");
  await fakeUsage({ plan: "pro", enforced: true })(page);
  await page.reload();
  await expect(page.getByRole("region", { name: "Part of Pro" })).toHaveCount(0);
});

test("a free member whose game round is used up is offered Pro, not a second round", async ({ page }) => {
  await signedIn(page);
  await page.route("**/api/games/start", (route) => route.fulfill({ status: 402, json: { error: "You've used your free game round." } }));
  await page.goto("/games/reaction");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("heading", { name: /You have used your 1 free game round/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "See Pro" })).toHaveAttribute("href", "/pricing");
  await expect(page.getByText("Shape 1 of 40")).toHaveCount(0);
});

test("the tracker's row actions are on screen without scrolling sideways, on a laptop and a phone", async ({ page }) => {
  await signedIn(page);
  await page.route("**/api/alerts", (route) => route.fulfill({ json: { keys: [] } }));
  await page.goto("/opportunities");
  const alert = page.getByRole("button", { name: /Email me when .* opens and before it closes/ }).first();
  await expect(alert).toBeVisible();
  // Inside the table's own scroll area, not merely inside the window: the table must not need a sideways scroll.
  const box = (await alert.boundingBox())!;
  const region = page.getByRole("region", { name: "Opportunities tracker table" });
  const edge = (await region.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(edge.x);
  expect(box.x + box.width).toBeLessThanOrEqual(edge.x + edge.width + 1);
  expect(await region.evaluate((el) => el.scrollWidth > el.clientWidth + 1)).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)).toBe(false);
  await expect(page.getByRole("link", { name: /^(Guide|Apply|Careers)$/ }).first()).toBeVisible();
});

test("Sign up free opens the create-account form, and sign-in stays the default for Log in", async ({ page, isMobile }) => {
  test.skip(isMobile, "the header buttons live in the menu on a phone");
  await page.goto("/opportunities");
  await page.getByRole("link", { name: "Sign up free" }).click();
  await expect(page).toHaveURL(/\/login\?mode=signup$/);
  await expect(page.getByRole("button", { name: "Create free account" })).toBeVisible();
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeVisible();
});

test("the backup tools are tucked away for someone who is not signed in", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Download backup" })).toBeHidden();
  await page.getByText("Back up or restore the data on this device").click();
  await expect(page.getByRole("button", { name: "Download backup" })).toBeVisible();
});

test("a new member can start a mock interview in one click with a sample advert", async ({ page }) => {
  await signedIn(page);
  await page.goto("/interview");
  await page.getByRole("button", { name: "Start with a sample question" }).click();
  await expect(page.getByText("Question 1 of 5")).toBeVisible();
});

test("a brand-new member's home asks them to pick employers, and tapping Track adds one to the tracker", async ({ page }) => {
  await signedIn(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Pick the employers you are aiming for" })).toBeVisible();
  const first = page.getByRole("region", { name: "Start here" }).getByRole("button", { name: /^Track / }).first();
  const employer = ((await first.getAttribute("aria-label")) ?? "").replace(/^Track /, "");
  expect(employer).not.toBe("");
  await first.click();
  await expect(page.getByRole("heading", { name: "Track 2 more to build your list" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Your applications" })).toContainText(employer);
  await page.goto("/opportunities?mine=1");
  await expect(page.getByLabel(/My status for/)).toHaveCount(1);
});

const fakeUsage = (u: object) => (page: Page) => page.route("**/api/usage", (route) => route.fulfill({ json: u }));
const free = (used: number) => ({ plan: "free", enforced: true, interviews: { used, limit: 1 }, practice: { used, limit: 1 }, reviews: { used: 0, limit: 1 }, bonus: { unlocked: false, extra: 2, steps: { applied: false, interview: false, practice: false } } });

test("the home page offers Pro once a free allowance is used up, shows what is left before that, and nothing to a Pro member", async ({ page }) => {
  await signedIn(page);
  await fakeUsage(free(0))(page);
  await page.goto("/");
  await expect(page.getByRole("link", { name: "See what Pro adds" })).toHaveAttribute("href", "/pricing");
  await expect(page.getByText("1 of 1 free left").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /Unlock Pro/ })).toHaveCount(0);

  await page.unroute("**/api/usage");
  await fakeUsage(free(1))(page);
  await page.reload();
  await expect(page.getByRole("link", { name: /Unlock Pro: / })).toHaveAttribute("href", "/pricing");
  await expect(page.getByText("Used up").first()).toBeVisible();

  await page.unroute("**/api/usage");
  await fakeUsage({ plan: "pro", enforced: true })(page);
  await page.reload();
  await expect(page.getByText("Pro is on.")).toBeVisible();
  await expect(page.getByRole("link", { name: /Unlock Pro|See what Pro adds/ })).toHaveCount(0);
});

test("after creating an account the form says what to do next, with an inbox link, a resend and a way back", async ({ page }) => {
  let resent = 0;
  await page.route("**/auth/v1/signup**", (route) =>
    route.fulfill({ json: { id: "u-new", aud: "authenticated", role: "", email: "new@gmail.com", identities: [{ id: "i1" }], app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() } }),
  );
  await page.route("**/auth/v1/resend**", (route) => {
    resent++;
    return route.fulfill({ json: {} });
  });
  await page.goto("/login?mode=signup&next=/practice");
  await page.getByLabel("Email address").fill("new@gmail.com");
  await page.getByLabel("Password").fill("a-long-enough-password");
  await page.getByRole("button", { name: "Create free account" }).click();
  await expect(page.getByText("Check your email")).toBeVisible();
  await expect(page.getByText(/signed in straight away, with no password to type/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Open Gmail" })).toHaveAttribute("href", "https://mail.google.com/");
  expect(await page.evaluate(() => localStorage.getItem("da-prep:after-auth"))).toBe("/practice");
  await page.getByRole("button", { name: "send it again" }).click();
  await expect(page.getByText(/Sent again/)).toBeVisible();
  expect(resent).toBe(1);
  await page.getByRole("button", { name: "Use a different one" }).click();
  await expect(page.getByRole("button", { name: "Create free account" })).toBeVisible();
});

test("the header has five clear items with Log in and Sign up beside them, and the old confusing groups are gone", async ({ page, isMobile }) => {
  test.skip(isMobile, "the dropdowns are the desktop navigation");
  await page.goto("/");
  const nav = page.getByRole("navigation").first();
  for (const name of ["Tracker", "Employers", "Practise", "Learn", "Pricing"]) await expect(nav.getByRole("link", { name, exact: true }).first()).toBeVisible();
  for (const name of ["Prepare", "My prep", "Home"]) await expect(nav.getByRole("link", { name, exact: true })).toHaveCount(0);
  await expect(nav.getByRole("link", { name: "Log in" })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Sign up free" })).toBeVisible();
  await nav.getByRole("link", { name: "Practise", exact: true }).first().hover();
  await expect(page.getByRole("link", { name: /Progress and stories/ }).first()).toBeVisible();
});

test("the plans page puts the payment form first, with who Pro is for and the feedback example below it", async ({ page }) => {
  await signedIn(page);
  await page.goto("/pricing");
  await expect(page.getByRole("heading", { name: "Is Pro for you?" })).toBeVisible();
  const example = (await page.getByRole("heading", { name: "What marked feedback looks like" }).boundingBox())!;
  const pay = (await page.getByRole("heading", { name: "Before you pay" }).boundingBox())!;
  // The payment form used to sit below these; it now comes straight after the plan cards so the way to buy is not buried.
  expect(pay.y).toBeLessThan(example.y);
});

test("plans: a short comparison of Free and Pro sits under the payment form", async ({ page }) => {
  await page.goto("/pricing");
  const table = page.getByRole("table", { name: "Free and Pro compared" });
  await expect(table).toBeVisible();
  await expect(table.getByRole("row", { name: /Firm mock processes/ })).toContainText("Not included");
  await expect(page.getByRole("heading", { name: "Questions" })).toBeVisible();
  await expect(page.locator("main details")).toHaveCount(3);
});

test("practice tests are grouped by provider, every test is still listed, and the jargon is gone", async ({ page }) => {
  await page.goto("/tests");
  await expect(page.getByRole("heading", { level: 1, name: "Employer-style practice tests" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "SHL Verify style" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Situational judgement" })).toBeVisible();
  expect(await page.getByRole("link", { name: "Start", exact: true }).count()).toBeGreaterThanOrEqual(20);
  await expect(page.getByText("Same format as:").first()).toBeVisible();
  await expect(page.getByText(/Replicates:/)).toHaveCount(0);
});

test("an employer guide has an On this page list that jumps to its sections", async ({ page }) => {
  await page.goto("/employers/barclays");
  const toc = page.getByRole("navigation", { name: "On this page" });
  await expect(toc.getByRole("link", { name: "Process" })).toBeVisible();
  await toc.getByRole("link", { name: "Process" }).click();
  await expect(page).toHaveURL(/#process$/);
  await expect(page.locator("#process")).toBeVisible();
});

test("a free member sees which tracker links lead to Pro", async ({ page }) => {
  await signedIn(page);
  await usage(page, { used: 0, limit: 1 });
  await page.route("**/api/alerts", (route) => route.fulfill({ json: { keys: [] } }));
  await page.goto("/opportunities");
  await expect(page.getByTitle("Firm mock processes are part of Pro").filter({ visible: true }).first()).toBeVisible();
});

test("finishing a game points to marked feedback and to Pro", async ({ page }) => {
  await signedIn(page);
  await usage(page, { used: 0, limit: 1 });
  await page.goto("/games/cards");
  await page.getByRole("button", { name: "Start" }).click();
  for (let i = 0; i < 40; i++) await page.getByRole("button", { name: "Draw a card from deck C" }).click();
  await expect(page.getByRole("heading", { name: /Want feedback on how you answer/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Try a mock interview" })).toHaveAttribute("href", "/interview");
  await expect(page.getByRole("link", { name: "See Pro" })).toHaveAttribute("href", "/pricing");
});
