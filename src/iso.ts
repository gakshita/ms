// This entry point is self-contained on purpose: importing `ms` must not pull
// in any ISO code, and importing `ms/iso` does not need the rest of `ms`.
const s = 1000;
const m = s * 60;
const h = m * 60;
const d = h * 24;
const w = d * 7;

/**
 * `[sign]P[nY][nM][nW][nD][T[nH][nM][nS]]`. Years and months are matched only
 * to be rejected with a clear error. Only seconds may be fractional, with `.`
 * or `,` as ISO 8601 allows.
 */
const duration =
  /^(?<sign>[+-])?P(?:(?<years>\d+)Y)?(?:(?<months>\d+)M)?(?:(?<weeks>\d+)W)?(?:(?<days>\d+)D)?(?:T(?=\d)(?:(?<hours>\d+)H)?(?:(?<minutes>\d+)M)?(?:(?<seconds>\d+(?:[.,]\d+)?)S)?)?$/i;

/**
 * Parse an ISO 8601 duration, such as `P1DT2H30M` or `PT1.5S`, and return
 * milliseconds.
 *
 * Weeks, days, hours, minutes and (fractional) seconds are supported. A
 * leading `-` or `+` sign applies to the whole duration.
 *
 * @param str - An ISO 8601 duration
 * @returns The duration in milliseconds, or `NaN` if the string is not an ISO
 * 8601 duration
 * @throws Error if `str` is not a string of 1 to 100 characters, or if it has
 * years (`PnY`) or months (`PnM`): those are calendar-relative in ISO 8601,
 * so they have no fixed length in milliseconds
 */
export function parseISO(str: string): number {
  if (typeof str !== 'string' || str.length === 0 || str.length > 100) {
    throw new Error(
      `Value provided to parseISO() must be a string with length between 1 and 100. value=${JSON.stringify(str)}`,
    );
  }

  const match = duration.exec(str);
  // `P` and `PT` alone have no component.
  if (!match?.groups || /^[+-]?P$/i.test(str)) {
    return NaN;
  }

  // Named capture groups need to be manually typed today.
  // https://github.com/microsoft/TypeScript/issues/32098
  const groups = match.groups as Partial<
    Record<
      | 'sign'
      | 'years'
      | 'months'
      | 'weeks'
      | 'days'
      | 'hours'
      | 'minutes'
      | 'seconds',
      string
    >
  >;

  if (groups.years !== undefined || groups.months !== undefined) {
    throw new Error(
      `ISO 8601 years (PnY) and months (PnM) are calendar-relative, so parseISO() cannot convert them to a fixed number of milliseconds. Use weeks or days instead. value=${JSON.stringify(str)}`,
    );
  }

  const total =
    Number(groups.weeks ?? 0) * w +
    Number(groups.days ?? 0) * d +
    Number(groups.hours ?? 0) * h +
    Number(groups.minutes ?? 0) * m +
    Number((groups.seconds ?? '0').replace(',', '.')) * s;

  return groups.sign === '-' ? -total : total;
}

/**
 * Format milliseconds as an ISO 8601 duration, such as `P1DT2H30M` or
 * `PT1.5S`.
 *
 * The value is rounded to whole milliseconds. The output uses days, hours,
 * minutes and seconds only (never years, months or weeks), so `parseISO()`
 * reads it back to the same value. Zero is `PT0S`.
 *
 * @param ms - Milliseconds
 * @returns The ISO 8601 duration
 * @throws Error if `ms` is not a finite number, or is larger in magnitude than
 * `Number.MAX_SAFE_INTEGER`
 */
export function formatISO(ms: number): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) {
    throw new Error('Value provided to formatISO() must be of type number.');
  }
  if (Math.abs(ms) > Number.MAX_SAFE_INTEGER) {
    throw new Error(
      `Value provided to formatISO() must be between -Number.MAX_SAFE_INTEGER and Number.MAX_SAFE_INTEGER. value=${ms}`,
    );
  }

  let rest = Math.round(Math.abs(ms));
  if (rest === 0) {
    return 'PT0S';
  }

  const days = Math.floor(rest / d);
  rest -= days * d;
  const hours = Math.floor(rest / h);
  rest -= hours * h;
  const minutes = Math.floor(rest / m);
  rest -= minutes * m;
  const seconds = Math.floor(rest / s);
  const millis = rest - seconds * s;

  let time = '';
  if (hours > 0) {
    time += `${hours}H`;
  }
  if (minutes > 0) {
    time += `${minutes}M`;
  }
  if (millis > 0) {
    const fraction = String(millis).padStart(3, '0').replace(/0+$/, '');
    time += `${seconds}.${fraction}S`;
  } else if (seconds > 0) {
    time += `${seconds}S`;
  }

  return `${ms < 0 ? '-' : ''}P${days > 0 ? `${days}D` : ''}${time === '' ? '' : `T${time}`}`;
}
