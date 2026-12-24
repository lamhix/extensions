// Pages of developer.mozilla.org with how each starts. Enter opens one.

interface Page {
  mdn_url: string;
  title: string;
  summary: string;
}

const SITE = "https://developer.mozilla.org";

export const search: Lamhix.Search = async (query) => {
  const typed = query.trim();
  if (!typed) return [row("Type what to look up", "For example: mdn flexbox")];
  const answer = await fetch(`${SITE}/api/v1/search?locale=en-US&size=8&q=${encodeURIComponent(typed)}`);
  if (!answer.ok) throw new Error(`MDN answered ${answer.status}. Try again in a moment`);
  const pages: Page[] = (await answer.json()).documents ?? [];
  if (!pages.length) return [row(`Nothing about “${typed}”`)];
  return pages.slice(0, 8).map((page) => ({
    title: page.title,
    subtitle: page.summary.replace(/\s+/g, " ").trim(),
    action: { type: "open", target: SITE + page.mdn_url },
  }));
};

export const action: Lamhix.Act = (_id, query) => search(query);

const row = (title: string, subtitle?: string): Lamhix.Item => ({ title, subtitle, action: { type: "run", id: "stay" } });
