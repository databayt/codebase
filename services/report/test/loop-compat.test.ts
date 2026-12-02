/**
 * What kun/scripts/support/loop.mjs `pull` reads from an issue (gh issue list --repo databayt/hogwarts --label support):
 *   labels: "support" (filter), "tier:N", "stage:S", "lane:L", closed:ali / quality:up ... (written later by the loop itself)
 *   body:   /<!-- case:(\S+) -->/  -> id = m[1].replaceAll("/", "-"); school = id.split("-")[0]
 *   title:  /^\[([a-z-]+)\]/ -> topic
 * This test re-implements those reads verbatim and runs them against an issue this service filed.
 */
import { describe, expect, it } from "vitest";
import { runReport } from "../src/pipeline";
import { fakeGitHub, makeApps, makeEnv } from "./helpers/env";

const labelVal = (names: string[], prefix: string) => {
  const n = names.find((x) => x.startsWith(prefix));
  return n ? n.slice(prefix.length) : null;
};

describe("support issues are readable by loop.mjs pull", () => {
  it("label, case marker, topic and tier all parse", async () => {
    const env = await makeEnv();
    const apps = await makeApps();
    const gh = fakeGitHub();
    const res = await runReport({ env, fetchImpl: gh.fetchImpl }, "hogwarts", apps.hogwarts!, {
      description: "ما قادر ادخل الحصه", tenantId: "cmu8b8skl0000sd86bswyr9t3", pageUrl: "https://alabidae.balqalam.com/ar/login",
    });
    const { title, body, labels } = gh.issues()[0]!.body as { title: string; body: string; labels: string[] };

    expect(labels.includes("support")).toBe(true);
    const mk = /<!-- case:(\S+) -->/.exec(body);
    expect(mk).not.toBeNull();
    const id = mk![1]!.replaceAll("/", "-");
    expect(id.split("-")[0]).toBe("alabidae"); // caseSchool(id) -> a configured school
    expect(id).toContain(res.ref);
    expect((/^\[([a-z-]+)\]/.exec(title) || [])[1]).toBeTruthy();
    expect(Number(labelVal(labels, "tier:"))).toBeGreaterThan(0);
    expect(labelVal(labels, "stage:")).toBe("triage"); // c.stage === "triage" -> picked up by the loop
    expect(labelVal(labels, "lane:")).toBe("human");
    expect(labels).toEqual(expect.arrayContaining(["dept:support", "type:ops", "rate:1"])); // ledger labels (kun#214)
    // the issue must not leak the raw contact data the loop's scrub gate blocks
    expect(body).not.toMatch(/@|\+\d/);
  });
});
