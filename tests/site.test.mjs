// Browser tests for the static site: serves ./site locally and checks it in Chromium
// at desktop and mobile sizes. Run with: npm test
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { chromium } from "playwright";

const ROOT = resolve(import.meta.dirname, "..", "site");
const TYPES = { ".html": "text/html", ".css": "text/css", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".js": "text/javascript" };

// Same policy CloudFront sends (infra/terraform/main.tf), so any violation shows up as a console error.
const CSP = "default-src 'self'; img-src 'self'; style-src 'self'; script-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";

// Minimal static server that behaves like CloudFront: index.html at "/", 404.html otherwise.
function serve() {
  const server = createServer(async (req, res) => {
    const path = new URL(req.url, "http://x").pathname;
    const file = normalize(join(ROOT, path === "/" ? "index.html" : path));
    if (!file.startsWith(ROOT)) return res.writeHead(400).end();
    try {
      const body = await readFile(file);
      res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "content-security-policy": CSP }).end(body);
    } catch {
      res.writeHead(404, { "content-type": "text/html" }).end(await readFile(join(ROOT, "404.html")));
    }
  });
  return new Promise((ok) => server.listen(0, "127.0.0.1", () => ok(server)));
}

const results = [];
// Number of test() calls in this file: 2 viewports x 4 + the page-wide tests below.
const TOTAL_TESTS = 8 + (await readFile(new URL(import.meta.url), "utf8")).split("\nawait test(").length - 1;
async function test(name, fn) {
  try {
    await fn();
    results.push(["PASS", name]);
  } catch (err) {
    results.push(["FAIL", name, err.message]);
  }
}

const server = await serve();
const base = `http://127.0.0.1:${server.address().port}`;
// CI uses the Chrome already installed on the runner (PW_CHANNEL=chrome); locally, Playwright's Chromium.
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
// Most tests check the flat page. The 3D journey has its own tests below (journey: true).
const launchPage = browser.newPage.bind(browser);
browser.newPage = async ({ journey = false, ...options } = {}) => {
  const p = await launchPage(options);
  await p.addInitScript((j) => {
    try {
      sessionStorage.setItem("intro-seen", "1");
      if (!j) localStorage.setItem("portfolio-view", "flat");
    } catch {}
  }, journey);
  return p;
};

for (const [label, viewport] of [["desktop", { width: 1280, height: 900 }], ["mobile", { width: 390, height: 844 }]]) {
  const page = await browser.newPage({ viewport });
  const problems = [];
  page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));

  await page.goto(base, { waitUntil: "networkidle" });

  await test(`${label}: loads with no errors or failed requests`, async () => {
    assert.deepEqual(problems, []);
  });

  await test(`${label}: title, one h1 and all sections present`, async () => {
    assert.match(await page.title(), /Sai Thanush/);
    assert.equal(await page.locator("h1").count(), 1);
    for (const id of ["about", "principles", "experience", "projects", "skills", "education", "contact"]) {
      assert.equal(await page.locator(`section#${id}`).count(), 1, `missing #${id}`);
    }
  });

  await test(`${label}: no horizontal scrolling`, async () => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `page is ${overflow}px wider than the viewport`);
  });

  await test(`${label}: portrait image is loaded`, async () => {
    const ok = await page.locator("img.portrait").evaluate((img) => img.complete && img.naturalWidth > 0);
    assert.ok(ok);
  });

  await page.screenshot({ path: `tests/screenshot-${label}.png`, fullPage: true });
  await page.close();
}

const page = await browser.newPage();
await page.goto(base);

await test("every image has alt text", async () => {
  const missing = await page.locator("img:not([alt]), img[alt='']").count();
  assert.equal(missing, 0);
});

await test("headings do not skip levels", async () => {
  const levels = await page.$$eval("h1,h2,h3,h4", (hs) => hs.map((h) => Number(h.tagName[1])));
  levels.forEach((lvl, i) => i && assert.ok(lvl - levels[i - 1] <= 1, `h${levels[i - 1]} -> h${lvl}`));
});

await test("in-page links point at existing sections", async () => {
  const hrefs = await page.$$eval("a[href^='#']", (as) => as.map((a) => a.getAttribute("href")));
  for (const href of hrefs) assert.equal(await page.locator(href).count(), 1, `${href} has no target`);
});

await test("external links use https and noopener", async () => {
  const links = await page.$$eval("a[href^='http']", (as) => as.map((a) => [a.href, a.rel]));
  assert.ok(links.length > 0);
  for (const [href, rel] of links) {
    assert.ok(href.startsWith("https://"), href);
    assert.match(rel, /noopener/, href);
  }
});

await test("skip link becomes visible on keyboard focus", async () => {
  await page.keyboard.press("Tab");
  const box = await page.locator(".skip").boundingBox();
  assert.ok(box && box.x >= 0, "skip link stays off-screen");
});

await test("page works with a strict CSP (no inline styles or scripts)", async () => {
  // Check the HTML as served: the CSP forbids inline <script>, style="" and on*= handlers in
  // markup. (Styles the script sets through the CSSOM are allowed by CSP and not counted.)
  const html = await (await fetch(base)).text();
  const markup = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "");
  assert.equal((markup.match(/<script(?![^>]*\bsrc=)[^>]*>/g) ?? []).length, 0, "inline script");
  assert.equal((markup.match(/\sstyle=/g) ?? []).length, 0, "inline style attribute");
  assert.equal((markup.match(/\son[a-z]+=/g) ?? []).length, 0, "inline event handler");
  // CSP violations at runtime surface as console errors, which the viewport tests fail on
});

await test("social preview tags are present", async () => {
  for (const prop of ["og:title", "og:description", "og:image", "og:url"]) {
    assert.equal(await page.locator(`meta[property='${prop}']`).count(), 1, prop);
  }
  assert.equal(await page.locator("meta[name='description']").count(), 1);
});

await test("mobile menu opens, closes with Escape and returns focus", async () => {
  const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await phone.goto(base);
  const btn = phone.locator("#menu-btn");
  await btn.click();
  assert.equal(await btn.getAttribute("aria-expanded"), "true");
  await phone.locator("#menu a[href='#projects']").waitFor({ state: "visible" });
  await phone.keyboard.press("Escape");
  assert.equal(await btn.getAttribute("aria-expanded"), "false");
  assert.equal(await phone.evaluate(() => document.activeElement?.id), "menu-btn");
  await phone.close();
});

await test("with reduced motion everything is visible at once and no intro shows", async () => {
  const calm = await browser.newPage({ reducedMotion: "reduce" });
  await calm.goto(base, { waitUntil: "networkidle" });
  assert.equal(await calm.locator("#loader").isVisible(), false);
  const hidden = await calm.$$eval(".reveal", (els) => els.filter((e) => getComputedStyle(e).opacity !== "1").length);
  assert.equal(hidden, 0);
  await calm.close();
});

await test("content is readable with scripts disabled", async () => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const nojs = await ctx.newPage();
  await nojs.goto(base);
  assert.equal(await nojs.locator("#menu a[href='#projects']").isVisible(), true);
  assert.match(await nojs.locator("#experience").innerText(), /Goldman Sachs/);
  await ctx.close();
});

await test("story timeline: the year, range and counter follow the current entry; arrow keys move", async () => {
  const st = await browser.newPage();
  await st.goto(base);
  assert.equal(await st.locator(".entry.is-active").getAttribute("id"), "entry-amazon");
  assert.equal(await st.locator("#story-year").innerText(), "2025");
  await st.locator("#entry-coforge").click();
  await st.waitForFunction(() => document.querySelector(".entry.is-active")?.id === "entry-coforge");
  assert.equal(await st.locator("#story-year").innerText(), "2019");
  assert.equal(await st.locator("#exp-n").innerText(), "03");
  await st.locator("#entry-coforge").focus();
  await st.keyboard.press("ArrowUp");
  assert.equal(await st.evaluate(() => document.activeElement?.id), "entry-gs");
  await st.waitForFunction(() => document.querySelector("#story-range")?.textContent?.includes("2024"));
  // every entry keeps its full details on the page
  assert.equal(await st.locator(".entry > ul:not(.tags) li").count(), 10);
  await st.close();
});

await test("doors: each opens its room and the others close", async () => {
  const d = await browser.newPage();
  await d.goto(base);
  assert.equal(await d.locator(".room:visible").count(), 1);
  await d.locator('.door-btn[aria-controls="room-cloud"]').click();
  assert.equal(await d.locator("#room-cloud").isVisible(), true);
  assert.equal(await d.locator("#room-services").isVisible(), false);
  assert.equal(await d.locator('.door-btn[aria-controls="room-cloud"]').getAttribute("aria-expanded"), "true");
  await d.close();
});

await test("pull cord switches the lights and remembers it", async () => {
  const c = await browser.newPage();
  await c.goto(base);
  assert.equal(await c.locator("html").getAttribute("data-theme"), null);
  await c.locator("#cord").click();
  assert.equal(await c.locator("html").getAttribute("data-theme"), "light");
  assert.equal(await c.locator("#cord").getAttribute("aria-pressed"), "true");
  await c.reload();
  assert.equal(await c.locator("html").getAttribute("data-theme"), "light");
  await c.close();
});

await test("halftone shader draws the portrait when WebGL is available", async () => {
  const h = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [];
  h.on("pageerror", (e) => errs.push(e.message));
  await h.goto(base, { waitUntil: "networkidle" });
  const hasGL = await h.evaluate(() => !!document.createElement("canvas").getContext("webgl"));
  if (hasGL) {
    await h.waitForFunction(() => document.documentElement.classList.contains("ht-on"));
    assert.equal(await h.locator("#halftone").isVisible(), true);
  } else {
    assert.equal(await h.locator("img.portrait").isVisible(), true);
  }
  assert.deepEqual(errs, []);
  await h.close();
});

await test("project details open and close like an accordion", async () => {
  const acc = await browser.newPage();
  await acc.goto(base);
  const first = acc.locator("details.accordion").first();
  assert.equal(await first.evaluate((d) => d.open), false);
  await first.locator("summary").click();
  assert.equal(await first.evaluate((d) => d.open), true);
  assert.match(await first.innerText(), /advisory lock/);
  await acc.close();
});

await test("reading progress grows and back-to-top appears after scrolling", async () => {
  const sc = await browser.newPage({ reducedMotion: "reduce" });
  await sc.goto(base);
  assert.equal(await sc.locator("#to-top.show").count(), 0);
  await sc.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await sc.locator("#to-top.show").waitFor();
  const p = await sc.locator("#progress-bar").evaluate((el) => Number(getComputedStyle(el).getPropertyValue("--p")));
  assert.ok(p > 0.95, `progress is ${p}`);
  await sc.close();
});

await test("the stated test count on the page matches this suite", async () => {
  const stated = await page.locator("#projects dd", { hasText: /^\d+$/ }).allInnerTexts();
  assert.ok(stated.includes(String(TOTAL_TESTS)), `page says ${stated}, suite has ${TOTAL_TESTS}`);
});

await test("certifications link to their Credly verification pages", async () => {
  const hrefs = await page.$$eval("#education a.verify", (as) => as.map((a) => a.href));
  assert.equal(hrefs.length, 3);
  for (const href of hrefs) assert.match(href, /^https:\/\/www\.credly\.com\/badges\/[0-9a-f-]{36}$/);
});

await test("skill playground: chips fall into the box and can be thrown", async () => {
  const pg = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await pg.goto(base);
  await pg.locator("#pit").scrollIntoViewIfNeeded();
  await pg.locator("#pit.live").waitFor();
  await pg.waitForTimeout(2500);
  const box = await pg.locator("#pit").boundingBox();
  const chips = await pg.$$eval("#pit span", (els) => els.map((e) => e.getBoundingClientRect().toJSON()));
  for (const c of chips) {
    assert.ok(c.left >= box.x - 1 && c.right <= box.x + box.width + 1, "chip stays inside the box");
  }
  // grab a chip that nothing is resting on (the one whose centre is really on top)
  const index = await pg.$$eval("#pit span", (els) => els.findIndex((e) => {
    const r = e.getBoundingClientRect();
    return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === e;
  }));
  assert.ok(index >= 0, "a chip can be grabbed");
  const chip = pg.locator("#pit span").nth(index);
  const before = await chip.boundingBox();
  await pg.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await pg.mouse.down();
  // throw toward the middle of the box so a wall can't stop it
  const dir = before.x + before.width / 2 < box.x + box.width / 2 ? 1 : -1;
  for (let i = 1; i <= 8; i++) await pg.mouse.move(before.x + before.width / 2 + dir * i * 25, before.y + before.height / 2 - i * 10);
  await pg.mouse.up();
  const after = await chip.boundingBox();
  assert.ok(Math.abs(after.x - before.x) > 40, "dragging moves the chip");
  await pg.close();
});

await test("with reduced motion the skill playground is a plain list", async () => {
  const calm = await browser.newPage({ reducedMotion: "reduce" });
  await calm.goto(base);
  await calm.locator("#pit").scrollIntoViewIfNeeded();
  await calm.waitForTimeout(500);
  assert.equal(await calm.locator("#pit.live").count(), 0);
  assert.equal(await calm.locator("#pit span").first().isVisible(), true);
  await calm.close();
});

await test("hero numbers match the page: certifications earned", async () => {
  const stated = await page.locator(".hero-stats div", { hasText: "Certifications earned" }).locator("dd").innerText();
  const listed = await page.locator("#education .cert").count();
  assert.equal(Number(stated), listed);
});

await test("3D journey: sections become stations and scrolling flies between them", async () => {
  const j = await browser.newPage({ journey: true, viewport: { width: 1440, height: 900 } });
  await j.goto(base);
  await j.locator("html.journey").waitFor();
  assert.equal(await j.locator("main .station").count(), 9);
  assert.equal(await j.locator(".station-active").getAttribute("id"), "top");
  const seg = await j.evaluate(() => Math.round(innerHeight * 1.1));
  await j.evaluate((y) => window.scrollTo(0, y), seg * 4);
  await j.waitForFunction(() => document.querySelector(".station-active")?.id === "experience");
  assert.equal(await j.locator('#menu a[href="#experience"]').getAttribute("aria-current"), "true");
  await j.locator("#entry-gs").click();
  await j.waitForFunction(() => document.querySelector(".entry.is-active")?.id === "entry-gs");
  await j.close();
});

await test("3D journey: nav links fly the camera instead of jumping", async () => {
  const j = await browser.newPage({ journey: true, viewport: { width: 1440, height: 900 } });
  await j.goto(base);
  await j.locator("html.journey").waitFor();
  await j.locator('#menu a[href="#education"]').click();
  await j.waitForFunction(() => document.querySelector(".station-active")?.id === "education", null, { timeout: 8000 });
  await j.close();
});

await test("3D journey: the Flat view switch turns it off and is remembered", async () => {
  const j = await browser.newPage({ journey: true, viewport: { width: 1440, height: 900 } });
  await j.goto(base);
  await j.locator("html.journey").waitFor();
  await j.locator("#view-btn").click();
  assert.equal(await j.locator("html.journey").count(), 0);
  assert.equal(await j.locator("#view-btn").getAttribute("aria-pressed"), "true");
  await j.reload();
  await j.locator("#experience").waitFor();
  assert.equal(await j.locator("html.journey").count(), 0);
  await j.close();
});

await test("3D journey stays off on phones and with reduced motion", async () => {
  const phone = await browser.newPage({ journey: true, viewport: { width: 390, height: 844 } });
  await phone.goto(base);
  await phone.waitForLoadState("networkidle");
  assert.equal(await phone.locator("html.journey").count(), 0);
  assert.equal(await phone.locator("#experience").isVisible(), true);
  await phone.close();
  const calm = await browser.newPage({ journey: true, reducedMotion: "reduce", viewport: { width: 1440, height: 900 } });
  await calm.goto(base);
  await calm.waitForLoadState("networkidle");
  assert.equal(await calm.locator("html.journey").count(), 0);
  await calm.close();
});

await test("certifications: a grid on desktop", async () => {
  const wide = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await wide.goto(base);
  assert.equal(await wide.locator(".slider-nav").isVisible(), false);
  const tops = await wide.$$eval("#certs .cert", (cs) => cs.map((c) => Math.round(c.getBoundingClientRect().top)));
  assert.equal(new Set(tops).size, 2, "four cards in two rows");
  await wide.close();
});

await test("certification slider on phones: buttons and arrow keys move one card at a time", async () => {
  const sl = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await sl.goto(base);
  await sl.locator("#certs").scrollIntoViewIfNeeded();
  const center = () => sl.$$eval("#certs .cert", (cs) => cs.findIndex((c) => c.classList.contains("is-center")));
  assert.equal(await center(), 0);
  assert.equal(await sl.locator('.slide-btn[data-dir="-1"]').isDisabled(), true);
  await sl.locator('.slide-btn[data-dir="1"]').click();
  await sl.waitForFunction(() => document.querySelectorAll("#certs .cert")[1].classList.contains("is-center"));
  await sl.locator("#certs").focus();
  await sl.keyboard.press("ArrowRight");
  await sl.waitForFunction(() => document.querySelectorAll("#certs .cert")[2].classList.contains("is-center"));
  await sl.close();
});

await test("door faces show a summary without any interaction", async () => {
  const sums = await page.locator(".door .door-sum").allInnerTexts();
  assert.equal(sums.length, 4);
  for (const s of sums) assert.ok(s.trim().length > 5);
});

await test("each technology list appears at most twice (cards and playground)", async () => {
  assert.equal(await page.locator(".orbit, .marquee").count(), 0);
});

await test("unknown pages return the 404 page", async () => {
  const res = await page.goto(`${base}/does-not-exist`);
  assert.equal(res.status(), 404);
  assert.match(await page.locator("h1").innerText(), /not found/i);
});

await browser.close();
server.close();

for (const [status, name, detail] of results) console.log(`${status}  ${name}${detail ? `\n      ${detail}` : ""}`);
const failed = results.filter(([s]) => s === "FAIL").length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
