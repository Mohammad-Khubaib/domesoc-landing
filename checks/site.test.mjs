// Fails when a page states something the product does not do, or steps outside the shared design.
// Changing a value here needs the matching code line in DomeSOC, quoted in the pull request.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const pages = ["index.html", "status.html", "privacy.html", "terms.html"];
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
const text = (html) => html.replace(/<(script|style)[\s\S]*?<\/\1>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const index = read("index.html");
const copy = text(index);

const required = [
  "DomeSOC has 25 response actions",
  "35 integrations",
  "The default threshold is severity 3",
  "Contains above your confidence threshold, up to severity 3",
  "Fully autonomous where you allow it, with fixed safety limits.",
  "Unlimited users",
  "SSO is on the roadmap",
  "its tip can be sealed to S3 Object Lock when the incident is resolved",
  "It can contain threats through the tools you already run",
];
for (const claim of required) test(`says: ${claim}`, () => assert.ok(copy.includes(claim)));

const refused = {
  "removes or blocks claims": /\b(strips?|stripped|removes? unsupported|blocks? unsupported)\b/i,
  "no human needed": /zero human|no human (needed|intervention)/i,
  "savings without a source": /\$75k|replaces? (a|your) (tier|analyst)/i,
  "customers we cannot show": /most teams|trusted by|customers love/i,
  "a seat limit": /\d+ (analyst )?seats/i,
  "SSO as available": /SSO (included|available|and MFA)|MFA (and|,|&) SSO/i,
  "every action sealed": /every action (is )?sealed|tamper-proof|immutable/i,
  "status as health": /operational|uptime|\d+(\.\d+)?%/i,
};
for (const [name, pattern] of Object.entries(refused))
  for (const page of ["index.html", "status.html"])
    test(`${page} does not claim: ${name}`, () => assert.doesNotMatch(text(read(page)), pattern));

test("the action board lists as many actions as it counts", () => {
  const board = index.slice(index.indexOf('class="split"'));
  const halves = board.split('class="num"').slice(1, 3);
  const counts = halves.map((h) => [Number(h.match(/>(\d+)</)[1]), h.slice(0, h.indexOf("</ul>")).match(/<li>/g).length]);
  for (const [said, listed] of counts) assert.equal(listed, said);
  assert.equal(counts[0][0] + counts[1][0], 25);
});

test("every example is labelled", () => assert.equal(copy.match(/Example (assessment|figures), not customer data\./g)?.length, 2));

for (const page of pages) test(`${page} uses only the shared stylesheet`, () => {
  assert.doesNotMatch(read(page), /\sstyle=|<style/);
  assert.match(read(page), /href="site\.css"/);
});
test("font sizes and colours come from the named scale", () => {
  const rules = read("site.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/:root\{[\s\S]*?\}/g, "");
  assert.doesNotMatch(rules, /#[0-9a-f]{3,8}\b|rgba?\(|gradient/i);
  assert.doesNotMatch(rules, /font-size:\s*\d/);
});
