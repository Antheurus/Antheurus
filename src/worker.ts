export interface Env {
  GITHUB_TOKEN: string;
  GITHUB_REPO: string;   // e.g. "yourusername/yourrepo"
  GITHUB_USERNAME: string;
  GITHUB_EMAIL: string;
}

const FILE_PATH = "LAST_UPDATED";

async function updateLastUpdated(env: Env): Promise<void> {
  const timestamp = new Date().toISOString();
  const apiUrl = `https://api.github.com/repos/${env.GITHUB_REPO}/contents/${FILE_PATH}`;
  const headers = {
    Authorization: `Bearer ${env.GITHUB_TOKEN}`,
    Accept: "application/vnd.github+json",
    "User-Agent": "autopublish-cron",
    "Content-Type": "application/json",
  };

  // Get current SHA
  const getRes = await fetch(apiUrl, { headers });
  let sha: string | undefined;
  if (getRes.ok) {
    const data = await getRes.json() as { sha: string };
    sha = data.sha;
  }

  // Commit updated file
  const putRes = await fetch(apiUrl, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      message: `chore: autopublish ${timestamp}`,
      content: btoa(timestamp),
      sha,
      committer: { name: env.GITHUB_USERNAME, email: env.GITHUB_EMAIL },
    }),
  });

  if (!putRes.ok) {
    const err = await putRes.text();
    throw new Error(`GitHub API error: ${err}`);
  }
}

export default {
  // Cron trigger
  async scheduled(_event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(updateLastUpdated(env));
  },

  // Manual trigger via HTTP (for testing)
  async fetch(_req: Request, env: Env): Promise<Response> {
    await updateLastUpdated(env);
    return Response.json({ ok: true, timestamp: new Date().toISOString() });
  },
} satisfies ExportedHandler<Env>;
