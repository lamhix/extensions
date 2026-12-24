// Short examples of terminal commands, from the pages of the tldr project (CC BY 4.0).
// Enter copies one.

const SYSTEMS = { common: "", linux: "Linux", osx: "macOS", windows: "Windows" };
type System = keyof typeof SYSTEMS;

export const search: Lamhix.Search = async (query) => {
  const typed = query.trim();
  if (!typed) return [row("Type a command", "For example: tldr tar")];
  const name = typed.toLowerCase().replace(/\s+/g, "-");
  if (/[/\\]|^\.+$/.test(name)) return [row(`No examples for “${typed}”`)];
  const systems = Object.keys(SYSTEMS) as System[];
  const pages = await Promise.all(systems.map((system) => page(system, name)));
  // One for every system is enough; else what each one has.
  const rows = pages[0]?.length ? pages[0] : pages.flat();
  return rows.length ? rows : [row(`No examples for “${typed}”`, "Type the name of the command itself")];
};

export const action: Lamhix.Act = (_id, query) => search(query);

async function page(system: System, name: string): Promise<Lamhix.Item[]> {
  const answer = await fetch(`https://raw.githubusercontent.com/tldr-pages/tldr/main/pages/${system}/${encodeURIComponent(name)}.md`);
  if (answer.status === 404) return [];
  if (!answer.ok) throw new Error(`GitHub answered ${answer.status}. Try again in a moment`);
  const page = await answer.text();
  const rows: Lamhix.Item[] = [];
  let what = "";
  for (const line of page.split(/\r?\n/)) {
    if (line.startsWith("- ")) {
      // [c]reate marks the letter of the option it explains.
      what = line.slice(2).replace(/:$/, "").replace(/\[(\w{1,3})\]/g, "$1").replace(/`/g, "");
    } else if (/^`.*`$/.test(line)) {
      const command = plain(line.slice(1, -1));
      rows.push({
        title: command,
        subtitle: [SYSTEMS[system], what].filter(Boolean).join(" · "),
        action: { type: "copy", text: command },
      });
    }
  }
  const manual = /^> More information: <(https:\/\/[^>\s]+)>/m.exec(page)?.[1];
  if (rows.length && manual) rows.push({ title: "Open its manual", subtitle: manual, icon: "🔗", action: { type: "open", target: manual } });
  return rows;
}

/** {{path/to/file}} is for you to fill in, and {{[-C|--directory]}} a choice of two. */
function plain(command: string): string {
  return command
    .replace(/\{\{\[([^|\]]+)\|[^\]]+\]\}\}/g, "$1")
    .replace(/\{\{(.*?)\}\}(?!\})/g, "$1")
    .replace(/\\([{}])/g, "$1");
}

const row = (title: string, subtitle?: string): Lamhix.Item => ({ title, subtitle, action: { type: "run", id: "stay" } });
