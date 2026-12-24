import type { Place } from "./sun";

export interface City extends Place {
  arabic: string;
  /** The method used there. */
  method: string;
  /** Hours from UTC, without summer time. */
  offset: number;
}

const city = (
  name: string,
  arabic: string,
  latitude: number,
  longitude: number,
  offset: number,
  method = "mwl",
): City => ({ name, arabic, latitude, longitude, offset, method });

export const CITIES = [
  city("Amman", "عمّان", 31.9539, 35.9106, 3, "jordan"),
  city("Riyadh", "الرياض", 24.7136, 46.6753, 3, "makkah"),
  city("Dubai", "دبي", 25.2048, 55.2708, 4),
  city("Doha", "الدوحة", 25.2854, 51.531, 3),
  city("Kuwait City", "الكويت", 29.3759, 47.9774, 3),
  city("Manama", "المنامة", 26.2285, 50.586, 3),
  city("Muscat", "مسقط", 23.588, 58.3829, 4),
  city("Baghdad", "بغداد", 33.3152, 44.3661, 3, "egypt"),
  city("Damascus", "دمشق", 33.5138, 36.2765, 3, "egypt"),
  city("Beirut", "بيروت", 33.8938, 35.5018, 2, "egypt"),
  city("Jerusalem", "القدس", 31.7683, 35.2137, 2),
  city("Gaza", "غزة", 31.5017, 34.4668, 2),
  city("Sanaa", "صنعاء", 15.3694, 44.191, 3, "makkah"),
  city("Cairo", "القاهرة", 30.0444, 31.2357, 2, "egypt"),
  city("Khartoum", "الخرطوم", 15.5007, 32.5599, 2, "egypt"),
  city("Tripoli", "طرابلس", 32.8872, 13.1913, 2),
  city("Tunis", "تونس", 36.8065, 10.1815, 1),
  city("Algiers", "الجزائر", 36.7538, 3.0588, 1),
  city("Casablanca", "الدار البيضاء", 33.5731, -7.5898, 1),
  city("Istanbul", "إسطنبول", 41.0082, 28.9784, 3),
  city("Karachi", "كراتشي", 24.8607, 67.0011, 5, "karachi"),
  city("Delhi", "دلهي", 28.6139, 77.209, 5.5, "karachi"),
  city("Jakarta", "جاكرتا", -6.2088, 106.8456, 7),
  city("Kuala Lumpur", "كوالالمبور", 3.139, 101.6869, 8),
  city("London", "لندن", 51.5074, -0.1278, 0),
  city("Paris", "باريس", 48.8566, 2.3522, 1),
  city("Berlin", "برلين", 52.52, 13.405, 1),
  city("New York", "نيويورك", 40.7128, -74.006, -5, "isna"),
  city("Chicago", "شيكاغو", 41.8781, -87.6298, -6, "isna"),
  city("Los Angeles", "لوس أنجلوس", 34.0522, -118.2437, -8, "isna"),
  city("Toronto", "تورونتو", 43.6532, -79.3832, -5, "isna"),
  city("Sydney", "سيدني", -33.8688, 151.2093, 10),
];

/** The one in the list nearest to a place. */
export function nearest(place: Place): City {
  const far = (city: City) =>
    Math.hypot(
      city.latitude - place.latitude,
      (city.longitude - place.longitude) * Math.cos((place.latitude * Math.PI) / 180),
    );
  return CITIES.reduce((best, city) => (far(city) < far(best) ? city : best));
}
