// Prayer times, the Qibla and the Hijri date, worked out here. It remembers one city, chosen
// the first time, and asks a site only to find a city by its name.
import { findPlaces } from "../../lib/places";
import { type Method, METHODS, type Place, prayerTimes, qibla, toHijri } from "./sun";
import { type City, CITIES, usualMethod } from "./cities";

const NAMES = [
  ["Fajr", "الفجر"],
  ["Sunrise", "الشروق"],
  ["Dhuhr", "الظهر"],
  ["Asr", "العصر"],
  ["Maghrib", "المغرب"],
  ["Isha", "العشاء"],
] as const;

const MONTHS = [
  "محرم", "صفر", "ربيع الأول", "ربيع الآخر", "جمادى الأولى", "جمادى الآخرة",
  "رجب", "شعبان", "رمضان", "شوال", "ذو القعدة", "ذو الحجة",
];

const QIBLA = ["qibla", "qiblah", "قبلة", "القبلة", "اتجاه القبلة"];
const HIJRI = ["hijri", "هجري", "الهجري", "التاريخ الهجري"];

export const search: Lamhix.Search = async (query) => {
  const typed = plain(query);
  if (!typed) return home() ? everything() : [...cities().map(choose), hijriRow(today())];

  const date = /^(?:hijri |هجري )?(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(typed);
  if (date) {
    const [year = 0, month = 0, day = 0] = date.slice(1).map(Number);
    const real = new Date(Date.UTC(year, month - 1, day));
    if (real.getUTCMonth() !== month - 1 || real.getUTCDate() !== day) return [note("There is no such date")];
    return [hijriRow([year, month, day])];
  }
  const spot = /^(-?\d+(?:\.\d+)?)(?:\s*,\s*|\s+)(-?\d+(?:\.\d+)?)$/.exec(typed);
  if (spot) {
    const [latitude = 0, longitude = 0] = spot.slice(1).map(Number);
    if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return [note("There is no such place")];
    return [choose({ name: `${latitude}, ${longitude}`, latitude, longitude })];
  }

  const fits = (names: readonly string[]) => names.some((name) => plain(name).startsWith(typed));
  const rows = home() ? timeRows().filter((_, i) => fits(NAMES[i] ?? [])) : [];
  if (fits(QIBLA)) rows.push(home() ? qiblaRow() : note("Choose your city first", "Type its name"));
  if (fits(HIJRI)) rows.push(hijriRow(today()));
  const listed = cities().filter((city) => fits([city.name, city.arabic]));
  rows.push(...listed.map(choose));
  // The words above are no cities, and one letter finds nothing.
  if (rows.length > listed.length || typed.length < 2) return rows;
  try {
    const found = await findPlaces(query.trim());
    const near = (a: Place, b: Place) => Math.hypot(a.latitude - b.latitude, a.longitude - b.longitude) < 0.3;
    rows.push(...found.filter((place) => !listed.some((city) => near(city, place))).map(choose));
  } catch (err) {
    if (!rows.length) throw err;
  }
  return rows.length
    ? rows
    : [note(`No city called “${query.trim()}”`, "Your place also works as numbers, such as 31.95, 35.91")];
};

export const action: Lamhix.Act = (id, query) => {
  const [what, value = ""] = id.split(/:(.*)/s);
  switch (what) {
    case "home":
      lamhix.storage.set("home", JSON.parse(value));
      return everything();
    case "cities":
      return cities().map(choose);
    case "methods":
      return methodRows();
    case "method":
      lamhix.storage.set("method", value);
      return everything();
    case "asr":
      lamhix.storage.set("hanafi", !hanafi());
      return everything();
    default:
      return search(query);
  }
};

const home = (): Place | undefined => lamhix.storage.get("home");
const hanafi = () => Boolean(lamhix.storage.get("hanafi"));

/** The method chosen, or the one used where the city is. */
function method(place: Place): Method {
  const chosen = lamhix.storage.get("method") || usualMethod(place);
  return METHODS.find(({ id }) => id === chosen) ?? METHODS[0];
}

function everything(): Lamhix.Item[] {
  const place = home();
  if (!place) return cities().map(choose);
  return [
    ...timeRows(),
    hijriRow(today()),
    qiblaRow(),
    { title: `City: ${place.name}`, subtitle: "Choose another. Times are on this computer's clock", icon: "📍", action: run("cities") },
    {
      title: `Method: ${method(place).name}`,
      subtitle: "How Fajr and Isha are worked out",
      icon: "⚙️",
      action: run("methods"),
    },
    {
      title: `Asr: ${hanafi() ? "Hanafi" : "Standard"}`,
      subtitle: hanafi() ? "Change to Standard (Shafi'i, Maliki, Hanbali)" : "Change to Hanafi, which is later",
      icon: "⚙️",
      action: run("asr"),
    },
  ];
}

/** Today's six times, on the clock of this computer, with the next one marked. */
function timeRows(): Lamhix.Item[] {
  const place = home();
  if (!place) return [];
  const [year, month, day] = today();
  const times = prayerTimes([year, month, day], place, method(place), hanafi());
  if (!times) return [note("The sun doesn't rise and set there today", "So far north or south, follow the times of a city nearby")];
  const moments = times.hours.map((hours) => new Date(Date.UTC(year, month - 1, day) + Math.round(hours * 3600) * 1000));
  const now = Date.now();
  const next = moments.findIndex((moment) => moment.getTime() > now);
  return moments.map((moment, i) => {
    const [english, arabic] = NAMES[i]!;
    const time = `${two(moment.getHours())}:${two(moment.getMinutes())}`;
    const estimated = times.estimated.includes(i) ? " · estimated, as the night is too light" : "";
    const about = `${arabic} · ${place.name}, ${method(place).name}${estimated}`;
    const left = Math.floor((moment.getTime() - now) / 60_000);
    return {
      title: `${english}  ${time}`,
      subtitle: i === next ? `Next, in ${Math.floor(left / 60)}h ${left % 60}m · ${about}` : about,
      icon: i === next ? "🕌" : "🕓",
      action: { type: "copy", text: time },
    };
  });
}

function qiblaRow(): Lamhix.Item {
  const place = home()!;
  const bearing = qibla(place);
  const point = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.floor((bearing + 22.5) / 45) % 8];
  const text = `${Math.round(bearing)}° ${point}`;
  return {
    title: `Qibla  ${text}`,
    subtitle: `From true north, from ${place.name}`,
    icon: "🧭",
    action: { type: "copy", text },
  };
}

function hijriRow(date: [number, number, number]): Lamhix.Item {
  const [year, month, day] = toHijri(date);
  return {
    title: `${day} ${MONTHS[month - 1]} ${year} هـ`,
    subtitle: `Hijri date of ${date[0]}-${two(date[1])}-${two(date[2])}, may differ by a day from the announced one`,
    icon: "🌙",
  };
}

function methodRows(): Lamhix.Item[] {
  const chosen = lamhix.storage.get("method") || "";
  const row = (id: string, name: string, about: string): Lamhix.Item => ({
    title: name,
    subtitle: id === chosen ? `${about} · in use` : about,
    icon: id === chosen ? "✅" : "⚙️",
    action: run(`method:${id}`),
  });
  return [
    row("", "Automatic", "The one used where your city is"),
    ...METHODS.map(({ id, name, fajr, isha, minutes }) =>
      row(id, name, `Fajr ${fajr}°, Isha ${minutes ? `${minutes} minutes after Maghrib` : `${isha}°`}`),
    ),
  ];
}

/** All of them, those with the time of this computer first. */
function cities(): City[] {
  const year = new Date().getFullYear();
  // Without summer time: the larger of the two, as it counts the minutes behind UTC.
  const here = -Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset()) / 60;
  return [...CITIES].sort((a, b) => Math.abs(a.offset - here) - Math.abs(b.offset - here));
}

function choose(place: Place & { arabic?: string; region?: string }): Lamhix.Item {
  const { name, latitude, longitude, country } = place;
  return {
    title: place.arabic ? `${name}  ${place.arabic}` : name,
    subtitle: place.region ? `${place.region} · Make it my city` : "Make it my city. For any other, type its name",
    icon: "📍",
    action: run(`home:${JSON.stringify({ name, latitude, longitude, country })}`),
  };
}

const run = (id: string): Lamhix.Action => ({ type: "run", id });
const note = (title: string, subtitle?: string): Lamhix.Item => ({ title, subtitle, action: run("stay") });
const two = (value: number) => String(value).padStart(2, "0");

function today(): [number, number, number] {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()];
}

/** Without case, and Arabic in one spelling. */
const plain = (text: string) =>
  text
    .trim()
    .toLowerCase()
    .replace(/[\u0640\u064B-\u0652]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660));
