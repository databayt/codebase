/** GitHub REST over fetch. ONE token (env GITHUB_TOKEN) for every repo. `fetchImpl` is injectable for tests. */
import { colorFor, descriptionFor } from "./labels";

const API = "https://api.github.com";
export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface GhCtx { token: string; fetchImpl?: FetchLike }

const hdrs = (token: string) => ({
  Authorization: `Bearer ${token.trim()}`,
  Accept: "application/vnd.github+json",
  "X-GitHub-Api-Version": "2022-11-28",
  "User-Agent": "databayt-report",
  "Content-Type": "application/json",
});

const f = (c: GhCtx): FetchLike => c.fetchImpl ?? ((u, i) => fetch(u, i));

export async function ensureLabels(c: GhCtx, repo: string, names: string[]): Promise<void> {
  await Promise.all(
    names.map((name) =>
      f(c)(`${API}/repos/${repo}/labels`, {
        method: "POST",
        headers: hdrs(c.token),
        body: JSON.stringify({ name, color: colorFor(name), description: descriptionFor(name) }),
      }).catch(() => undefined),
    ),
  );
}

export interface CreatedIssue { number: number; url: string }

/** Create an issue; on 422 (unknown labels) create the labels and retry once. */
export async function createIssue(
  c: GhCtx,
  args: { repo: string; title: string; body: string; labels: string[] },
): Promise<CreatedIssue> {
  const payload = JSON.stringify({ title: args.title.slice(0, 256), body: args.body, labels: args.labels });
  const post = () => f(c)(`${API}/repos/${args.repo}/issues`, { method: "POST", headers: hdrs(c.token), body: payload });
  let res = await post();
  if (res.status === 422) {
    await ensureLabels(c, args.repo, args.labels);
    res = await post();
  }
  if (!res.ok) throw new Error(`GitHub createIssue ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
  const data = (await res.json()) as { number: number; html_url: string };
  return { number: data.number, url: data.html_url };
}

export async function postComment(c: GhCtx, repo: string, issueNumber: number, body: string): Promise<void> {
  const res = await f(c)(`${API}/repos/${repo}/issues/${issueNumber}/comments`, {
    method: "POST", headers: hdrs(c.token), body: JSON.stringify({ body }),
  });
  if (!res.ok) throw new Error(`GitHub postComment ${res.status}`);
}

export async function removeLabel(c: GhCtx, repo: string, issueNumber: number, label: string): Promise<void> {
  await f(c)(`${API}/repos/${repo}/issues/${issueNumber}/labels/${encodeURIComponent(label)}`, { method: "DELETE", headers: hdrs(c.token) });
}

export async function addLabels(c: GhCtx, repo: string, issueNumber: number, labels: string[]): Promise<void> {
  const call = () => f(c)(`${API}/repos/${repo}/issues/${issueNumber}/labels`, {
    method: "POST", headers: hdrs(c.token), body: JSON.stringify({ labels }),
  });
  let res = await call();
  if (res.status === 422) { await ensureLabels(c, repo, labels); res = await call(); }
  if (!res.ok) throw new Error(`GitHub addLabels ${res.status}`);
}
