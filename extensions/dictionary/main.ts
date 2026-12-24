// What a word means, in English, for words of any language that Wiktionary has.

interface Entry {
  language: string;
  partOfSpeech: string;
  /** With HTML in it. */
  definitions: { definition: string }[];
}

const SITE = "https://en.wiktionary.org";
const MOST = 9;

export const search: Lamhix.Search = async (query) => {
  const typed = query.trim();
  if (!typed) return [row("Type a word", "For example: def serendipity")];
  // As it is in books: Arabic without the small marks, and the first word of a sentence.
  const plain = typed.normalize("NFC").replace(/[\u064B-\u0652\u0670]/g, "");
  for (const word of new Set([plain, plain.toLowerCase()])) {
    const rows = await meanings(word);
    if (rows.length) return rows;
  }
  return similar(typed);
};

export const action: Lamhix.Act = (id, query) => (id.startsWith("word ") ? search(id.slice(5)) : search(query));

async function meanings(word: string): Promise<Lamhix.Item[]> {
  const answer = await fetch(`${SITE}/api/rest_v1/page/definition/${encodeURIComponent(word.replace(/ /g, "_"))}`);
  if (answer.status === 404) return [];
  if (!answer.ok) throw new Error(`Wiktionary answered ${answer.status}. Try again in a moment`);
  const languages: Record<string, Entry[]> = await answer.json();
  // The language its letters are most likely in comes first.
  const first = /\p{Script=Arabic}/u.test(word) ? "ar" : /\p{Script=Cyrillic}/u.test(word) ? "ru" : /\p{Script=Greek}/u.test(word) ? "el" : "en";
  const entries = [...(languages[first] ?? []), ...Object.keys(languages).filter((code) => code !== first).flatMap((code) => languages[code]!)];
  // Codes and symbols that are the same everywhere, after the words.
  entries.sort((a, b) => Number(a.language === "Translingual") - Number(b.language === "Translingual"));
  const rows = entries.flatMap(({ language, partOfSpeech, definitions }) =>
    definitions
      .map(({ definition }) => text(definition))
      .filter(Boolean)
      .map((meaning): Lamhix.Item => ({
        title: meaning,
        subtitle: `${word} · ${partOfSpeech} · ${language}`,
        action: { type: "copy", text: meaning },
      })),
  );
  if (!rows.length) return [];
  const page: Lamhix.Item = {
    title: `Open “${word}” in Wiktionary`,
    subtitle: "How it is said, where it comes from, and more meanings",
    icon: "🔗",
    action: { type: "open", target: `${SITE}/wiki/${encodeURIComponent(word.replace(/ /g, "_"))}` },
  };
  return [...rows.slice(0, MOST), page];
}

/** Words that start like it, for one that isn't there. */
async function similar(typed: string): Promise<Lamhix.Item[]> {
  const answer = await fetch(`${SITE}/w/api.php?action=opensearch&redirects=resolve&limit=8&format=json&search=${encodeURIComponent(typed)}`);
  if (!answer.ok) throw new Error(`Wiktionary answered ${answer.status}. Try again in a moment`);
  const words: string[] = (await answer.json())[1] ?? [];
  if (!words.length) return [row(`No word “${typed}”`)];
  return words.map((word) => ({ title: word, subtitle: "Show what it means", action: { type: "run", id: `word ${word}` } }));
}

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…" };

function text(html: string): string {
  return html
    .replace(/<(style|sup)\b[\s\S]*?<\/\1>/g, "")
    // The examples and quotations under a meaning.
    .replace(/<(ul|ol|dl)\b[\s\S]*$/, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&(#x?[\da-f]+|\w+);/gi, (all, name: string) => {
      if (name[0] !== "#") return NAMED[name] ?? all;
      const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : Number(name.slice(1));
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all;
    })
    .replace(/\s+/g, " ")
    .trim();
}

const row = (title: string, subtitle?: string): Lamhix.Item => ({ title, subtitle, action: { type: "run", id: "stay" } });
