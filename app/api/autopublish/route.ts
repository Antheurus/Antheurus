export const runtime = "edge";

const GITHUB_TOKEN = process.env.GITHUB_TOKEN!;
const GITHUB_REPO = process.env.GITHUB_REPO!; // e.g. "yourusername/yourrepo"
const GITHUB_EMAIL = process.env.GITHUB_EMAIL!;
const GITHUB_USERNAME = process.env.GITHUB_USERNAME!;

const FILE_PATH = "LAST_UPDATED";
const API_BASE = `https://api.github.com/repos/${GITHUB_REPO}/contents/${FILE_PATH}`;

export async function GET() {
  const timestamp = new Date().toISOString();
  const content = btoa(timestamp); // base64 encode

  // Get current file SHA (required for update)
  const getRes = await fetch(API_BASE, {
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
    },
  });

  let sha: string | undefined;
  if (getRes.ok) {
    const data = await getRes.json();
    sha = data.sha;
  }

  // Commit the updated file
  const putRes = await fetch(API_BASE, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github+json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message: `chore: autopublish ${timestamp}`,
      content,
      sha,
      committer: {
        name: GITHUB_USERNAME,
        email: GITHUB_EMAIL,
      },
    }),
  });

  if (!putRes.ok) {
    const err = await putRes.text();
    return Response.json({ ok: false, error: err }, { status: 500 });
  }

  return Response.json({ ok: true, timestamp });
}
