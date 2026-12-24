// Where the sun is, after the formulas made popular by praytimes.org (right to a minute or
// so), and the arithmetic Hijri calendar.

export interface Place {
  name: string;
  latitude: number;
  longitude: number;
  /** Such as "JO", when it is known. */
  country?: string;
}

export interface Method {
  id: string;
  name: string;
  /** How far the sun is below the horizon, in degrees. */
  fajr: number;
  isha: number;
  /** Isha is this long after Maghrib instead. */
  minutes?: number;
}

export const METHODS: [Method, ...Method[]] = [
  { id: "mwl", name: "Muslim World League", fajr: 18, isha: 17 },
  { id: "jordan", name: "Jordan", fajr: 18, isha: 18 },
  { id: "makkah", name: "Umm al-Qura", fajr: 18.5, isha: 0, minutes: 90 },
  { id: "egypt", name: "Egyptian Authority", fajr: 19.5, isha: 17.5 },
  { id: "isna", name: "ISNA", fajr: 15, isha: 15 },
  { id: "karachi", name: "Karachi", fajr: 18, isha: 18 },
];

type Day = [year: number, month: number, day: number];

const RADIANS = Math.PI / 180;
const sin = (degrees: number) => Math.sin(degrees * RADIANS);
const cos = (degrees: number) => Math.cos(degrees * RADIANS);
const tan = (degrees: number) => Math.tan(degrees * RADIANS);
/** The remainder, never below zero. */
const wrap = (value: number, by: number) => ((value % by) + by) % by;

/** Its declination in degrees, and the equation of time in hours. */
function sun(julianDay: number): [number, number] {
  const d = julianDay - 2451545;
  const g = wrap(357.529 + 0.98560028 * d, 360);
  const q = wrap(280.459 + 0.98564736 * d, 360);
  const l = wrap(q + 1.915 * sin(g) + 0.02 * sin(2 * g), 360);
  const e = 23.439 - 0.00000036 * d;
  const ascension = wrap(Math.atan2(cos(e) * sin(l), cos(l)) / RADIANS / 15, 24);
  return [Math.asin(sin(e) * sin(l)) / RADIANS, q / 15 - ascension];
}

function julianDay([year, month, day]: Day): number {
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const century = Math.floor(year / 100);
  const leap = 2 - century + Math.floor(century / 4);
  return Math.floor(365.25 * (year + 4716)) + Math.floor(30.6001 * (month + 1)) + day + leap - 1524.5;
}

export interface Times {
  /** Fajr, sunrise, Dhuhr, Asr, Maghrib and Isha in hours from midnight UTC of that day. */
  hours: number[];
  /** Those of them that come from the length of the night: the sun hardly goes low enough. */
  estimated: number[];
}

/** Nothing where the sun doesn't rise and set that day. */
export function prayerTimes(date: Day, place: Place, method: Method, hanafi: boolean): Times | undefined {
  const { latitude, longitude } = place;
  const start = julianDay(date) - longitude / 360;
  const noon = (at: number) => wrap(12 - sun(start + at)[1], 24);
  /** When it is this far below the horizon, before (-1) or after (1) noon. */
  const when = (angle: number, at: number, side: -1 | 1) => {
    const [declination] = sun(start + at);
    const cosine = (-sin(angle) - sin(declination) * sin(latitude)) / (cos(declination) * cos(latitude));
    return noon(at) + (side * Math.acos(cosine)) / RADIANS / 15;
  };
  const [declination] = sun(start + 13 / 24);
  const shadow = (hanafi ? 2 : 1) + tan(Math.abs(latitude - declination));
  const sunrise = when(0.833, 6 / 24, -1);
  const maghrib = when(0.833, 18 / 24, 1);
  // The cosine of no angle gives NaN.
  if (Number.isNaN(sunrise) || Number.isNaN(maghrib)) return undefined;
  const times = [
    when(method.fajr, 5 / 24, -1),
    sunrise,
    noon(12 / 24),
    when(-Math.atan(1 / shadow) / RADIANS, 13 / 24, 1),
    maghrib,
    method.minutes ? maghrib + method.minutes / 60 : when(method.isha, 18 / 24, 1),
  ];
  // In the summers of the north the sun stays near the horizon all night, or almost. Then
  // Fajr and Isha are no further from the day than a part of the night, a sixtieth of it for
  // each degree, as is done there.
  const night = 24 - (maghrib - sunrise);
  const estimated: number[] = [];
  const [fajr = NaN, , , , , isha = NaN] = times;
  if (!(sunrise - fajr <= (method.fajr / 60) * night)) {
    times[0] = sunrise - (method.fajr / 60) * night;
    estimated.push(0);
  }
  if (!method.minutes && !(isha - maghrib <= (method.isha / 60) * night)) {
    times[5] = maghrib + (method.isha / 60) * night;
    estimated.push(5);
  }
  return { hours: times.map((hours) => hours - longitude / 15), estimated };
}

/** The direction of the Kaaba, in degrees from true north. */
export function qibla({ latitude, longitude }: Place): number {
  const [north, east] = [21.4225, 39.8262];
  const bearing = Math.atan2(
    sin(east - longitude),
    cos(latitude) * tan(north) - sin(latitude) * cos(east - longitude),
  );
  return wrap(bearing / RADIANS, 360);
}

/** A date of today's calendar in the arithmetic Hijri one. */
export function toHijri([year, month, day]: Day): Day {
  const whole = Math.trunc;
  const a = whole((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  const days = day + whole((153 * m + 2) / 5) + 365 * y + whole(y / 4) - whole(y / 100) + whole(y / 400) - 32045;
  let l = days - 1948440 + 10632;
  const n = whole((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    whole((10985 - l) / 5316) * whole((50 * l) / 17719) + whole(l / 5670) * whole((43 * l) / 15238);
  l = l - whole((30 - j) / 15) * whole((17719 * j) / 50) - whole(j / 16) * whole((15238 * j) / 43) + 29;
  const hijriMonth = whole((24 * l) / 709);
  return [30 * n + j - 30, hijriMonth, l - whole((709 * hijriMonth) / 24)];
}
