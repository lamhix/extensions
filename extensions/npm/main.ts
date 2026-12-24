// Packages on npm. Enter opens one; the best match can be installed too.

interface Found {
  downloads?: { weekly?: number };
  package: {
    name: string;
    version: string;
    description?: string;
    links: { npm?: string; repository?: string };
  };
}

export const search: Lamhix.Search = async (query) => {
  const typed = query.trim();
  if (!typed) return [row("Type the name of a package", "For example: npm typescript")];
  const answer = await fetch(`https://registry.npmjs.org/-/v1/search?size=8&text=${encodeURIComponent(typed)}`);
  if (!answer.ok) throw new Error(`npm answered ${answer.status}. Try again in a moment`);
  const found: Found[] = (await answer.json()).objects;
  // The one with exactly this name first, whatever else is popular.
  found.sort((a, b) => Number(b.package.name === typed) - Number(a.package.name === typed));
  const [first] = found;
  if (!first) return [row(`No package for “${typed}”`)];
  const rows = found.map(({ downloads, package: { name, version, description } }): Lamhix.Item => ({
    title: `${name}  ${version}`,
    subtitle: [downloads?.weekly != null && `${short(downloads.weekly)} a week`, description?.replace(/\s+/g, " ").trim()].filter(Boolean).join(" · "),
    action: { type: "open", target: `https://www.npmjs.com/package/${name}` },
  }));
  const install = `npm install ${first.package.name}`;
  rows.splice(1, 0, { title: install, subtitle: "Copy the command", icon: "📋", action: { type: "copy", text: install } });
  const repository = first.package.links.repository?.replace(/^git\+/, "").replace(/\.git$/, "");
  if (repository?.startsWith("https://")) {
    rows.splice(2, 0, { title: "Open its repository", subtitle: repository, icon: "🔗", action: { type: "open", target: repository } });
  }
  return rows;
};

export const action: Lamhix.Act = (_id, query) => search(query);

function short(count: number): string {
  if (count >= 1e6) return `${(count / 1e6).toFixed(1)}M`;
  if (count >= 1e3) return `${Math.round(count / 1e3)}K`;
  return String(count);
}

const row = (title: string, subtitle?: string): Lamhix.Item => ({ title, subtitle, action: { type: "run", id: "stay" } });
