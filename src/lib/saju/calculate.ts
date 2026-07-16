import { makePillar, Pillar } from "./constants";
import { getMonthTermInstantsForSajuYear } from "./verifiedTerms";

export interface BirthInput {
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:mm", 24h, Korea Standard Time wall-clock */
  time: string;
}

export interface SajuResult {
  year: Pillar;
  month: Pillar;
  day: Pillar;
  hour: Pillar;
  /** The "saju year" used for the year pillar (starts at 입춘, not Jan 1). */
  sajuYear: number;
}

const KST_OFFSET_HOURS = 9;
// Reference: 1900-01-31 (Gregorian) is a known 갑진(甲辰) day. stem index 0, branch index 4.
const DAY_PILLAR_REF_UTC = Date.UTC(1900, 0, 31, 12); // noon UTC as a stable anchor
const DAY_PILLAR_REF_STEM = 0;
const DAY_PILLAR_REF_BRANCH = 4;

// 진태양시(true solar time) correction: KST is defined by the 135°E meridian, but Korea
// actually sits around 127°E (Seoul ≈ 126.978°E), so the true local solar time runs
// behind the KST clock by (127.978 - 135) * 4 minutes/degree of longitude ≈ 32 minutes.
// This only matters for the *civil clock* pillars (day/hour, i.e. which 2-hour 시진 block
// and which calendar day a birth falls in) — the year/month pillar is determined by the
// sun's ecliptic longitude crossing a fixed threshold, a physical instant in absolute
// time that doesn't depend on the observer's longitude, so it is intentionally left
// uncorrected (see the true-UTC birthUtcMs comparison below).
const SEOUL_LONGITUDE_DEG = 126.978;
const STANDARD_MERIDIAN_DEG = 135;
const TRUE_SOLAR_TIME_CORRECTION_MS = (SEOUL_LONGITUDE_DEG - STANDARD_MERIDIAN_DEG) * 4 * 60 * 1000;

function hourBranchIndex(hour: number): number {
  // 23:00-00:59 -> 자(0), 01:00-02:59 -> 축(1), ... 21:00-22:59 -> 해(11)
  return Math.floor(((hour + 1) % 24) / 2);
}

export function calculateSaju({ date, time }: BirthInput): SajuResult {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);

  // Birth instant in UTC, given wall-clock is KST (UTC+9).
  const birthUtcMs = Date.UTC(y, mo - 1, d, h, mi) - KST_OFFSET_HOURS * 3600 * 1000;

  // --- Year & month pillar: locate the 절기 (solar term) interval containing birth instant.
  // Term instants come from a cross-validated ephemeris (see verifiedTerms.ts), not an
  // in-house approximation, so boundary cases (birth within minutes of a 절입 instant)
  // resolve the same way an authoritative 만세력 would.
  const candidateYears = [y - 2, y - 1, y, y + 1];
  const allTerms = candidateYears.flatMap((Y) => getMonthTermInstantsForSajuYear(Y).map((t) => ({ ...t, Y })));
  allTerms.sort((a, b) => a.utcMs - b.utcMs);

  let current = allTerms[0];
  for (const t of allTerms) {
    if (t.utcMs <= birthUtcMs) {
      current = t;
    } else {
      break;
    }
  }
  const sajuYear = current.Y;
  const monthIndex = current.m; // 0 = 인월 (Feb-ish), ... 11 = 축월 (Jan-ish)

  const yearOffset = sajuYear - 1984; // 1984 = 갑자(甲子)년
  const yearPillar = makePillar(yearOffset, yearOffset);

  const monthStemStart = (2 * (yearPillar.stemIndex % 5) + 2) % 10;
  const monthPillar = makePillar(monthStemStart + monthIndex, 2 + monthIndex);

  // --- Day & hour pillar civil clock: apply the true-solar-time correction, then work
  // from the corrected calendar day / hour instead of the raw KST digits.
  const correctedClockMs = Date.UTC(y, mo - 1, d, h, mi) + TRUE_SOLAR_TIME_CORRECTION_MS;
  const corrected = new Date(correctedClockMs);
  const ch = corrected.getUTCHours();

  // --- Day pillar: always the plain (corrected) calendar day. Unlike a common
  // misconception, the 23:00-23:59 "야자시" window does NOT roll the day pillar itself
  // forward — only the day used to derive the hour pillar's stem below advances. This
  // matches the default convention of established 만세력 tooling (verified by
  // cross-checking tens of thousands of dates against lunar-javascript's default sect).
  const dayAnchorUtcMs = Date.UTC(corrected.getUTCFullYear(), corrected.getUTCMonth(), corrected.getUTCDate(), 12);
  const dayDiff = Math.round((dayAnchorUtcMs - DAY_PILLAR_REF_UTC) / 86400000);
  const dayPillar = makePillar(DAY_PILLAR_REF_STEM + dayDiff, DAY_PILLAR_REF_BRANCH + dayDiff);

  // --- Hour pillar: the stem is derived from the NEXT day's day-stem when the corrected
  // time falls in 23:00-23:59 (자시 already belongs to the next day for this purpose),
  // even though the day pillar shown above does not advance.
  const hourDayShift = ch === 23 ? 1 : 0;
  const hourDayStemIndex = (DAY_PILLAR_REF_STEM + dayDiff + hourDayShift + 10) % 10;
  const bIndex = hourBranchIndex(ch);
  const hourStemStart = (2 * (hourDayStemIndex % 5)) % 10;
  const hourPillar = makePillar(hourStemStart + bIndex, bIndex);

  return { year: yearPillar, month: monthPillar, day: dayPillar, hour: hourPillar, sajuYear };
}
