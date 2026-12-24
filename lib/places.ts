// Finds cities by name, with open-meteo.com. An extension that uses it needs
// geocoding-api.open-meteo.com in its sites.

export interface Found {
  name: string;
  region: string;
  latitude: number;
  longitude: number;
  /** Such as "JO". */
  country?: string;
}

/** The four that fit best: those whose name has all of it, the largest first, then the others. */
export async function findPlaces(typed: string): Promise<Found[]> {
  // جده is how many type جدة.
  const places = typed.endsWith("ه") ? await ask(`${typed.slice(0, -1)}ة`) : [];
  return places.length ? places : ask(typed);
}

async function ask(name: string): Promise<Found[]> {
  const language = /\p{Script=Arabic}/u.test(name) ? "ar" : /\p{Script=Cyrillic}/u.test(name) ? "ru" : "en";
  const answer = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(spelled(name))}&count=10&language=${language}`,
  );
  if (!answer.ok) throw new Error(`open-meteo.com answered ${answer.status}. Try again in a moment`);
  const { results = [] } = await answer.json();
  // مكة is also the start of مكة المكرمة.
  const exact = (found: any) => Number(`${plain(found.name)} `.startsWith(`${plain(name)} `));
  results.sort((a: any, b: any) => exact(b) - exact(a) || (b.population ?? 0) - (a.population ?? 0));
  return results.slice(0, 4).map((found: any) => ({
    name: found.name,
    region: [found.admin1, found.country].filter((part) => part && part !== found.name).join(", "),
    latitude: found.latitude,
    longitude: found.longitude,
    country: found.country_code,
  }));
}

// The service finds these only as they are written in full, which hardly anyone types.
const CITIES = [
  "عمّان", "إربد", "أبو ظبي", "أبوظبي", "الإسكندرية", "الإسماعيلية", "أسوان", "أسيوط", "أربيل", "أريحا",
  "أبها", "الأحساء", "إدلب", "إسطنبول", "أنقرة", "أنطاليا", "أم درمان", "أغادير", "أثينا", "أمستردام",
];

const plain = (name: string) =>
  name
    .toLowerCase()
    .replace(/[\u064B-\u0652]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه");

const spelled = (name: string) => CITIES.find((city) => plain(city) === plain(name)) ?? name;
