// Public repositories by name or topic. Enter opens one; the best match can be cloned too.

interface Repository {
  full_name: string;
  html_url: string;
  clone_url: string;
  description: string | null;
  language: string | null;
  stargazers_count: number;
  archived: boolean;
}

export const search: Lamhix.Search = async (query) => {
  const typed = query.trim();
  if (!typed) return [row("Type what to look for", "For example: repo terminal emulator")];
  const answer = await fetch(`https://api.github.com/search/repositories?per_page=8&q=${encodeURIComponent(typed)}`, {
    headers: { Accept: "application/vnd.github+json" },
  });
  // Without an account it takes ten searches a minute.
  if (answer.status === 403 || answer.status === 429) throw new Error("GitHub wants a pause between searches. Try again in a minute");
  if (answer.status === 422) return [row("GitHub can't search for that")];
  if (!answer.ok) throw new Error(`GitHub answered ${answer.status}. Try again in a moment`);
  const found: Repository[] = (await answer.json()).items;
  const [first] = found;
  if (!first) return [row(`No repository for “${typed}”`)];
  const rows = found.map((repository): Lamhix.Item => ({
    title: repository.full_name,
    subtitle: [
      `★ ${short(repository.stargazers_count)}`,
      repository.language,
      repository.archived && "Archived",
      repository.description?.replace(/\s+/g, " ").trim(),
    ]
      .filter(Boolean)
      .join(" · "),
    action: { type: "open", target: repository.html_url },
  }));
  const clone = `git clone ${first.clone_url}`;
  rows.splice(1, 0, { title: clone, subtitle: "Copy the command", icon: "📋", action: { type: "copy", text: clone } });
  return rows;
};

export const action: Lamhix.Act = (_id, query) => search(query);

function short(count: number): string {
  if (count >= 1e3) return `${(count / 1e3).toFixed(count >= 1e4 ? 0 : 1)}K`;
  return String(count);
}

const row = (title: string, subtitle?: string): Lamhix.Item => ({ title, subtitle, action: { type: "run", id: "stay" } });
