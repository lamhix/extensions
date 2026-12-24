// Verses of the Quran from alquran.cloud, whose text is Tanzil's. A verse is always shown and
// copied exactly as it comes, with its marks, and only ever from the text of the Quran: the
// service has commentaries too, and a search in all it has would mix them in.

interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
}
interface Verse {
  /** From 1 to 6236. */
  number: number;
  text: string;
  numberInSurah: number;
  surah: Omit<Surah, "numberOfAyahs">;
}

const SITE = "https://api.alquran.cloud/v1";
const ARABIC = "quran-simple";
/** Without marks, as people type. Only to find verses. */
const TO_SEARCH = "quran-simple-clean";
const ENGLISH = "en.sahih";
const MOST = 6;

export const search: Lamhix.Search = async (query) => {
  const typed = query.trim().replace(/[٠-٩]/g, (digit) => String("٠١٢٣٤٥٦٧٨٩".indexOf(digit)));
  if (!typed) {
    return [
      row("Type words of a verse", "For example: quran مع العسر يسرا"),
      row("Or its surah and number", "For example: quran 2:255, or quran الكهف 10"),
    ];
  }
  const numbers = /^(\d{1,3})(?:\s*[:/ ]\s*(\d{1,3}))?$/.exec(typed);
  if (numbers) return place(Number(numbers[1]), numbers[2] ? Number(numbers[2]) : undefined);
  const [, name = "", number] = /^(.*?)(?:\s*[:/ ]\s*(\d{1,3}))?$/.exec(typed)!;
  const surah = await called(name);
  if (surah && number) return place(surah.number, Number(number));
  // Letters alone are in thousands of verses.
  if (typed.replace(/\P{L}/gu, "").length < 3) return surah ? [open(surah)] : [row("Type a little more")];
  const found = await containing(typed);
  if (surah) return [...(await place(surah.number, 1)).slice(0, 1), open(surah), ...found];
  return found.length ? found : [row(`No verse with “${typed}”`)];
};

export const action: Lamhix.Act = (_id, query) => search(query);

/** The verse at a place, with its meaning in English. */
async function place(surah: number, number?: number): Promise<Lamhix.Item[]> {
  const known = (await surahs()).find((one) => one.number === surah);
  if (!known) return [row(`There is no surah ${surah}`, "They go from 1 to 114")];
  if (!number) return [open(known)];
  if (number > known.numberOfAyahs) return [row(`${plainName(known)} has ${known.numberOfAyahs} verses`), open(known)];
  const [arabic, english] = await ask<Verse[]>(`ayah/${surah}:${number}/editions/${ARABIC},${ENGLISH}`);
  return [verse(arabic!), translated(english!), open(known, number)];
}

async function containing(words: string): Promise<Lamhix.Item[]> {
  const arabic = /\p{Script=Arabic}/u.test(words);
  const edition = arabic ? TO_SEARCH : ENGLISH;
  const plain = arabic ? withoutMarks(words) : words;
  const found = await ask<{ matches: Verse[] } | null>(`search/${encodeURIComponent(plain)}/all/${edition}`);
  const wanted = letters(plain);
  const first = (found?.matches ?? [])
    // Not the ones that only have it in the basmala before their surah.
    .filter((match) => !arabic || own(match) === match.text || letters(own(match)).includes(wanted))
    .slice(0, MOST);
  if (!arabic) return first.map(translated);
  // What was searched has no marks; show the verses with them.
  return (await Promise.all(first.map(({ number }) => ask<Verse>(`ayah/${number}/${ARABIC}`)))).map(verse);
}

/**
 * The words of the verse itself. The service puts the basmala before the first verse of each
 * surah, where it is a line of its own; only in the first surah it is a verse.
 */
function own({ text, numberInSurah, surah }: Verse): string {
  // A mark that files start with, which isn't part of the text.
  const exact = text.replace(/^\uFEFF/, "").trim();
  if (numberInSurah !== 1 || surah.number === 1) return exact;
  const words = exact.split(" ");
  return words.length > 4 && letters(words.slice(0, 4).join(" ")) === "بسم الله الرحمن الرحيم" ? words.slice(4).join(" ") : exact;
}

function verse(found: Verse): Lamhix.Item {
  const { numberInSurah, surah } = found;
  const exact = own(found);
  const from = `${withoutMarks(surah.name)} ${numberInSurah}`;
  return { title: exact, subtitle: from, action: { type: "copy", text: `﴿${exact}﴾ [${from}]` } };
}

function translated({ text, numberInSurah, surah }: Verse): Lamhix.Item {
  const from = `${surah.englishName} ${surah.number}:${numberInSurah}, Saheeh International`;
  return { title: text, subtitle: from, icon: "🌐", action: { type: "copy", text: `${text} (${from})` } };
}

function open(surah: Surah, number?: number): Lamhix.Item {
  return {
    title: `Open ${plainName(surah)}${number ? ` ${number}` : ""}`,
    subtitle: `${surah.number} · ${surah.englishName}, ${surah.englishNameTranslation} · ${surah.numberOfAyahs} verses`,
    icon: "🔗",
    action: { type: "open", target: `https://quran.com/${surah.number}${number ? `/${number}` : ""}` },
  };
}

async function called(name: string): Promise<Surah | undefined> {
  const wanted = key(name);
  if (wanted.length < 2) return undefined;
  return (await surahs()).find((surah) => [surah.name, surah.englishName].some((name) => key(name) === wanted));
}

/** Their names don't change, so they are asked for once. */
async function surahs(): Promise<Surah[]> {
  const kept: Surah[] | undefined = lamhix.storage.get("surahs");
  if (kept) return kept;
  const all = (await ask<Surah[]>("surah")).map(({ number, name, englishName, englishNameTranslation, numberOfAyahs }) => ({
    number,
    name,
    englishName,
    englishNameTranslation,
    numberOfAyahs,
  }));
  lamhix.storage.set("surahs", all);
  return all;
}

async function ask<T>(path: string): Promise<T> {
  let answer = await fetch(`${SITE}/${path}`);
  // It takes twelve requests a second; two searches in a row are more.
  for (let tries = 0; answer.status === 429 && tries < 3; tries++) {
    await new Promise<void>((done) => setTimeout(done, 1100));
    answer = await fetch(`${SITE}/${path}`);
  }
  // A search that finds nothing is a 404 as well.
  if (answer.status === 404 && path.startsWith("search/")) return null as T;
  if (!answer.ok) throw new Error(`alquran.cloud answered ${answer.status}. Try again in a moment`);
  return (await answer.json()).data;
}

const withoutMarks = (text: string) => text.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/ٱ/g, "ا");
/** Words as they are compared, with every alif the same. */
const letters = (text: string) => withoutMarks(text).replace(/[أإآ]/g, "ا").replace(/\s+/g, " ").trim();
const plainName = (surah: Surah) => withoutMarks(surah.name);

/** A name as it is compared: سورة, the article, hamzas, dashes and doubled letters aside. */
function key(name: string): string {
  return withoutMarks(name)
    .toLowerCase()
    .replace(/^(سورة|surah|surat|sura)\s+/, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/^ال/, "")
    .replace(/^(al|an|ar|as|ash|at|ad|az|adh)[-\s]/, "")
    .replace(/[^\p{L}]/gu, "")
    .replace(/([a-z])\1/g, "$1");
}

const row = (title: string, subtitle?: string): Lamhix.Item => ({ title, subtitle, action: { type: "run", id: "stay" } });
