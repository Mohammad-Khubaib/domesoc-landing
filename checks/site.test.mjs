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
  "SSO is on the roadmap",
  "its tip can be sealed to S3 Object Lock when the incident is resolved",
  "It can contain threats through the tools you already run",
  "An AI security analyst that shows its work.",
  "acts only where you allow it",
  "$8 an investigation",
  "$400 a month minimum that covers the first 50",
  "$7 an investigation",
  "2,000 prepaid for the year, $14,000",
  "Larger volumes: talk to us.",
  "Unlimited users",
  "Know when the AI is wrong",
  "each is set to automatic, approval or off. Approval is the default.",
  "10 always wait for a person",
  "60 days free for design partners",
  "The detection stage benchmarks at about 150,000 events per second per core. AI analysis and database writes set the real ceiling.",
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
  "a load test nobody ran": /load[- ]?tested/i,
  "what other vendors' tools do": /most (ai )?(security )?(tools|vendors|products)/i,
  "the old plan tiers": /\$1,000\b|\$2,500\b|\$15,000\b|detections a month/i,
  // Alerts under the severity threshold get no specialist investigation, and this page says so.
  "every alert investigated": /investigates every alert|every alert is/i,
  // Each of these returns to the page with the change that makes it true.
  "no limits": /nothing (ever )?stops at a limit|never (stops|dropped)/i,
  "one charge per event": /one event is one investigation|repeats are free/i,
  "a charge only where the AI ran": /pay only where the AI ran/i,
  "every mode for everyone": /one feature set/i,
  // The customer sets each action. There are no named modes on the page.
  "named modes": /\bsupervised\b|\b(full |fully )?autonomous\b|\b(three|all) modes\b/i,
  "status as health": /operational|uptime|\d+(\.\d+)?%/i,
};
for (const [name, pattern] of Object.entries(refused))
  for (const page of ["index.html", "status.html"])
    test(`${page} does not claim: ${name}`, () => assert.doesNotMatch(text(read(page)), pattern));

// Which side each action belongs on, read from the product's own rule at e996dd174ef5445e358ae94bb409bc344cd0dcb6.
const canRunAlone = {
  "Notify": "notify", "Block IP": "block_ip", "Block sender": "block_sender", "Quarantine file": "quarantine_file",
  "Disable account": "disable_account", "Revoke session": "revoke_session", "Force MFA": "force_mfa",
  "Snapshot host": "snapshot_host", "Collect memory dump": "collect_memory_dump", "Submit to sandbox": "submit_to_sandbox",
  "Enrich file hash": "enrich_file_hash", "Jira ticket": "create_jira_ticket", "ServiceNow ticket": "create_servicenow_ticket",
  "PagerDuty": "send_to_pagerduty", "Teams": "send_to_teams",
};
const alwaysWaits = {
  "Isolate host": "isolate_host", "Segment network": "network_segment_isolation", "Block domain": "block_domain",
  "Block URL": "block_url", "DNS sinkhole": "dns_sinkhole", "Kill process": "kill_process", "Reset password": "reset_password",
  "Remove from group": "remove_group_membership", "Revoke cloud credentials": "revoke_cloud_credentials",
  "Disable cloud instance": "disable_cloud_instance",
};
test("the action board puts every action on the side the code puts it", () => {
  const halves = index.slice(index.indexOf('class="split"')).split('class="num"').slice(1, 3);
  [canRunAlone, alwaysWaits].forEach((side, i) => {
    const listed = [...halves[i].slice(0, halves[i].indexOf("</ul>")).matchAll(/<li>([^<]+)</g)].map((m) => m[1]);
    assert.deepEqual(listed.toSorted(), Object.keys(side).toSorted());
    assert.equal(Number(halves[i].match(/>(\d+)</)[1]), listed.length);
  });
  assert.match(halves[0], /can run on their own/);
  assert.match(halves[1], /always wait for a person/);
});

// The investigation on the first screen is real, from the lab tenant, with names replaced. It is never written by hand.
const labLabel = "Lab example: a real investigation of a test event in our own lab, with one path and one tool name replaced. Not customer data.";
test("the investigation on the first screen is a labelled lab example", () => assert.ok(copy.includes(labLabel)));
test("the lab example's quoted words are unchanged", () => {
  const said = text(index.replace(/<sup>\d<\/sup>/g, "").replace(/<\/?mark[^>]*>/g, ""));
  for (const words of [
    "Windows Defender tampering (T1562.001) — an exclusion added for the [tunneling tool] path, positioned at the Defense Evasion kill-chain stage on a host also showing correlated malware detections.",
    "no confirmed lateral movement, destructive malware, or active exfiltration",
    "no actor account is causally linked to the exclusion change",
    "no process or command line tied to the tampering event was captured",
  ]) assert.ok(said.includes(words), words);
});
test("no placeholder is left on the page", () => assert.doesNotMatch(index, /placeholder/i));
test("example figures are labelled", () => assert.ok(copy.includes("Example figures, not customer data.")));

for (const page of pages) test(`${page} uses only the shared stylesheet`, () => {
  assert.doesNotMatch(read(page), /\sstyle=|<style/);
  assert.match(read(page), /href="site\.css"/);
});
test("fonts are served from this site", () => {
  for (const page of pages) assert.doesNotMatch(read(page), /fonts\.(googleapis|gstatic)\.com/);
});
test("font sizes and colours come from the named scale", () => {
  const rules = read("site.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/:root\{[\s\S]*?\}/g, "");
  assert.doesNotMatch(rules, /#[0-9a-f]{3,8}\b|rgba?\(|gradient/i);
  assert.doesNotMatch(rules, /font-size:\s*\d/);
});
