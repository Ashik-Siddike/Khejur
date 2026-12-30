import { NextResponse } from "next/server";

function pickCalculationMethod(lat: number, lng: number): { id: number; name: string } {
  // Saudi Arabia / Gulf -> Umm Al-Qura (4)
  if (lat >= 12 && lat <= 33 && lng >= 34 && lng <= 60) {
    return { id: 4, name: "Umm Al-Qura (Makkah)" };
  }
  // Bangladesh / India / Pakistan -> University of Islamic Sciences, Karachi (1)
  if (lat >= 6 && lat <= 37 && lng >= 60 && lng <= 98) {
    return { id: 1, name: "Karachi (South Asia)" };
  }
  // North America -> ISNA (2)
  if (lat >= 15 && lat <= 72 && lng >= -170 && lng <= -50) {
    return { id: 2, name: "ISNA (North America)" };
  }
  // Europe / Global fallback -> Muslim World League (3)
  return { id: 3, name: "Muslim World League" };
}

/** Converts a local date ("DD-MM-YYYY") + "HH:MM" in a given IANA timezone to exact UTC epoch ms */
function zonedTimeToUtcMs(dateDdMmYyyy: string, timeHhMm: string, timeZone: string): number {
  const [dd, mm, yyyy] = dateDdMmYyyy.split("-").map(Number);
  const [hh, min] = timeHhMm.split(" ")[0].split(":").map(Number);

  // Initial UTC guess matching local wall clock numbers
  const utcGuess = Date.UTC(yyyy, mm - 1, dd, hh, min, 0);
  try {
    const fmt = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    const parts = Object.fromEntries(fmt.formatToParts(new Date(utcGuess)).map((p) => [p.type, p.value]));
    const asUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour === "24" ? "0" : parts.hour),
      Number(parts.minute),
      Number(parts.second)
    );
    const offsetMs = asUtc - utcGuess;
    return utcGuess - offsetMs;
  } catch {
    return utcGuess;
  }
}

function format12Hour(hhmm: string): string {
  const clean = hhmm.split(" ")[0];
  const [hRaw, mRaw] = clean.split(":").map(Number);
  if (Number.isNaN(hRaw) || Number.isNaN(mRaw)) return clean;
  const suffix = hRaw >= 12 ? "PM" : "AM";
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h12}:${String(mRaw).padStart(2, "0")} ${suffix}`;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat") ?? "23.8103");
  const lng = Number(searchParams.get("lng") ?? "90.4125");
  const explicitName = searchParams.get("name")?.trim() || "";

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
    return NextResponse.json({ success: false, error: "Invalid coordinates." }, { status: 400 });
  }

  const method = pickCalculationMethod(lat, lng);
  const nowSec = Math.floor(Date.now() / 1000);
  const tomorrowSec = nowSec + 86400;

  try {
    const [todayRes, tomRes, geoRes] = await Promise.all([
      fetch(
        `https://api.aladhan.com/v1/timings/${nowSec}?latitude=${lat}&longitude=${lng}&method=${method.id}`,
        { next: { revalidate: 1800 } }
      ),
      fetch(
        `https://api.aladhan.com/v1/timings/${tomorrowSec}?latitude=${lat}&longitude=${lng}&method=${method.id}`,
        { next: { revalidate: 1800 } }
      ),
      explicitName
        ? Promise.resolve(null)
        : fetch(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
            { next: { revalidate: 86400 } }
          ).catch(() => null),
    ]);

    const todayJson = await todayRes.json();
    const tomJson = await tomRes.json();
    if (todayJson?.code !== 200 || !todayJson?.data?.timings?.Maghrib) {
      return NextResponse.json(
        { success: false, error: "Could not retrieve prayer timings right now." },
        { status: 502 }
      );
    }

    let cityName = explicitName;
    if (!cityName && geoRes && geoRes.ok) {
      const geo = await geoRes.json();
      const city = geo.city || geo.locality || geo.principalSubdivision || "";
      const country = geo.countryName || "";
      cityName = [city, country].filter(Boolean).join(", ");
    }
    if (!cityName) {
      cityName = `${Math.abs(lat).toFixed(2)}° ${lat >= 0 ? "N" : "S"}, ${Math.abs(lng).toFixed(2)}° ${lng >= 0 ? "E" : "W"}`;
    }

    const tz = todayJson.data.meta?.timezone || "Asia/Dhaka";
    const todayDate = todayJson.data.date?.gregorian?.date; // DD-MM-YYYY
    const todayMaghribRaw = todayJson.data.timings.Maghrib;
    const todayFajrRaw = todayJson.data.timings.Fajr;
    const hijri = todayJson.data.date?.hijri;
    const hijriLabel = hijri
      ? `${hijri.day} ${hijri.month?.en ?? ""} ${hijri.year} AH`
      : "";

    const tomorrowDate = tomJson?.data?.date?.gregorian?.date || todayDate;
    const tomorrowMaghribRaw = tomJson?.data?.timings?.Maghrib || todayMaghribRaw;

    const todayMaghribUtcMs = zonedTimeToUtcMs(todayDate, todayMaghribRaw, tz);
    const tomorrowMaghribUtcMs = zonedTimeToUtcMs(tomorrowDate, tomorrowMaghribRaw, tz);

    return NextResponse.json({
      success: true,
      cityName,
      timezone: tz,
      methodName: method.name,
      hijriLabel,
      todayFajrFormatted: format12Hour(todayFajrRaw),
      todayMaghribFormatted: format12Hour(todayMaghribRaw),
      todayMaghribUtcMs,
      tomorrowMaghribFormatted: format12Hour(tomorrowMaghribRaw),
      tomorrowMaghribUtcMs,
      lat,
      lng,
    });
  } catch (err) {
    console.error("GET /api/iftar-time:", err);
    return NextResponse.json(
      { success: false, error: "Prayer timing service temporarily unreachable." },
      { status: 502 }
    );
  }
}
