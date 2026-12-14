const s = 1000;
const m = s * 60;
const h = m * 60;
const d = h * 24;
const w = d * 7;
const y = d * 365.25;
const mo = y / 12;

interface UnitInfo {
  /** Position from the largest unit (0) to the smallest. */
  rank: number;
  /** Size in milliseconds. */
  size: number;
}

const unitTable: [size: number, names: string[]][] = [
  [y, ['years', 'year', 'yrs', 'yr', 'y']],
  [mo, ['months', 'month', 'mo']],
  [w, ['weeks', 'week', 'w']],
  [d, ['days', 'day', 'd']],
  [h, ['hours', 'hour', 'hrs', 'hr', 'h']],
  [m, ['minutes', 'minute', 'mins', 'min', 'm']],
  [s, ['seconds', 'second', 'secs', 'sec', 's']],
  [1, ['milliseconds', 'millisecond', 'msecs', 'msec', 'ms']],
];

/**
 * Lowercase unit names to their rank and size.
 */
const units: Map<string, UnitInfo> = new Map(
  unitTable.flatMap(([size, names], rank) =>
    names.map((name): [string, UnitInfo] => [name, { rank, size }]),
  ),
);

/**
 * One number and an optional unit. Spaces may separate them.
 */
const segment = /(\d*\.?\d+) *([a-z]*)/iy;

/**
 * What may separate two segments: spaces and at most one comma.
 */
const separator = / *,? */y;

interface CompoundUnit {
  size: number;
  short: string;
  long: string;
}

const compoundUnits: CompoundUnit[] = [
  { size: y, short: 'y', long: 'year' },
  { size: mo, short: 'mo', long: 'month' },
  { size: w, short: 'w', long: 'week' },
  { size: d, short: 'd', long: 'day' },
  { size: h, short: 'h', long: 'hour' },
  { size: m, short: 'm', long: 'minute' },
  { size: s, short: 's', long: 'second' },
  { size: 1, short: 'ms', long: 'millisecond' },
];

type Years = 'years' | 'year' | 'yrs' | 'yr' | 'y';
type Months = 'months' | 'month' | 'mo';
type Weeks = 'weeks' | 'week' | 'w';
type Days = 'days' | 'day' | 'd';
type Hours = 'hours' | 'hour' | 'hrs' | 'hr' | 'h';
type Minutes = 'minutes' | 'minute' | 'mins' | 'min' | 'm';
type Seconds = 'seconds' | 'second' | 'secs' | 'sec' | 's';
type Milliseconds = 'milliseconds' | 'millisecond' | 'msecs' | 'msec' | 'ms';
type Unit =
  | Years
  | Months
  | Weeks
  | Days
  | Hours
  | Minutes
  | Seconds
  | Milliseconds;

type UnitAnyCase = Capitalize<Unit> | Uppercase<Unit> | Unit;

export type StringValue =
  | `${number}`
  | `${number}${UnitAnyCase}`
  | `${number} ${UnitAnyCase}`;

/**
 * Unit groups from the largest to the smallest. A compound duration must use
 * them in this order, each at most once.
 */
type UnitGroups = [
  Years,
  Months,
  Weeks,
  Days,
  Hours,
  Minutes,
  Seconds,
  Milliseconds,
];

type AnyCase<U extends string> = U | Capitalize<U> | Uppercase<U>;

type Digit = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';

type IsDigits<S extends string> = S extends `${Digit}${infer Rest}`
  ? Rest extends ''
    ? true
    : IsDigits<Rest>
  : false;

type TrimEnd<S extends string> = S extends `${infer Rest} ` ? TrimEnd<Rest> : S;

type TrimStart<S extends string> = S extends ` ${infer Rest}`
  ? TrimStart<Rest>
  : S;

/**
 * Mirrors the runtime number syntax: `\d*\.?\d+`, followed by any spaces.
 */
type IsNumber<S extends string> =
  TrimEnd<S> extends `${infer Int}.${infer Frac}`
    ? Int extends ''
      ? IsDigits<Frac>
      : IsDigits<Int> extends true
        ? IsDigits<Frac>
        : false
    : IsDigits<TrimEnd<S>>;

/**
 * Strips the separator between two segments: spaces, then an optional comma,
 * then spaces. `'1h30m'`, `'1h 30m'` and `'1h, 30m'` are all valid.
 */
type StripSeparator<S extends string> = TrimStart<S> extends `,${infer Rest}`
  ? TrimStart<Rest>
  : TrimStart<S>;

/**
 * Every rest of `S` left after one `<number><unit>` segment whose unit is
 * one of `U`.
 */
type SegmentRest<S extends string, U extends string> = U extends string
  ? S extends `${infer N}${U}${infer Rest}`
    ? IsNumber<N> extends true
      ? Rest
      : never
    : never
  : never;

/**
 * `true` if `S` is at most `3 - Count['length']` segments whose units are drawn, in order, from
 * the groups `G`.
 */
type IsSegments<
  S extends string,
  G extends string[],
  Count extends unknown[],
> = Count['length'] extends 3
  ? false
  : G extends [infer Head, ...infer Tail]
    ? Head extends string
      ? Tail extends string[]
        ?
            | AfterSegment<SegmentRest<S, AnyCase<Head>>, Tail, Count>
            | IsSegments<S, Tail, Count>
        : never
      : never
    : false;

type AfterSegment<
  Rest extends string,
  G extends string[],
  Count extends unknown[],
> = Rest extends ''
  ? true
  : Rest extends string
    ? IsSegments<StripSeparator<Rest>, G, [...Count, unknown]>
    : never;

/**
 * `true` if `S` is a compound duration of 1 to 3 segments, such as
 * `'1h 30m'`, `'1h30m'` or `'-2 days, 4 hours'`.
 */
type IsCompound<S extends string> = S extends `-${infer Rest}`
  ? IsSegments<Rest, UnitGroups, []>
  : IsSegments<S, UnitGroups, []>;

/**
 * Validates a duration string at compile time. Resolves to `T` if `T` is a
 * {@link StringValue} or a compound duration of up to 3 segments in
 * descending unit order (`'1h 30m'`, `'1h30m'`, `'2 days, 4 hours'`,
 * `'-1d 2h 3m'`), and to `never` otherwise.
 *
 * @example
 * function wait<T extends string>(value: CompoundDuration<T>) {}
 */
export type CompoundDuration<T extends string> = T extends StringValue
  ? T
  : true extends IsCompound<T>
    ? T
    : never;

interface Options {
  /**
   * Set to `true` to use verbose formatting. Defaults to `false`.
   */
  long?: boolean;
  /**
   * Set to `true` to format as several units, such as `1h 30m`. Defaults to
   * `false`.
   */
  compound?: boolean;
  /**
   * The largest number of units in a compound format. The last unit is
   * rounded. Only used with `compound: true`. Defaults to `2`.
   */
  maxUnits?: number;
}

/**
 * Parse or format the given value.
 *
 * @param value - The string or number to convert
 * @param options - Options for the conversion
 * @throws Error if `value` is not a non-empty string or a number
 */
export function ms(value: StringValue, options?: Options): number;
export function ms<T extends string>(
  value: CompoundDuration<T>,
  options?: Options,
): number;
export function ms(value: number, options?: Options): string;
export function ms(value: string | number, options?: Options): number | string {
  if (typeof value === 'string') {
    const parsed: number = parse(value);
    return parsed;
  } else if (typeof value === 'number') {
    return format(value, options);
  }
  throw new Error(
    `Value provided to ms() must be a string or number. value=${JSON.stringify(value)}`,
  );
}

/**
 * Parse the given string and return milliseconds.
 *
 * @param str - A string to parse to milliseconds
 * @returns The parsed value in milliseconds, or `NaN` if the string can't be
 * parsed
 */
export function parse(str: string): number {
  if (typeof str !== 'string' || str.length === 0 || str.length > 100) {
    throw new Error(
      `Value provided to ms.parse() must be a string with length between 1 and 99. value=${JSON.stringify(str)}`,
    );
  }
  let index = 0;
  let sign = 1;
  if (str.startsWith('-')) {
    sign = -1;
    index = 1;
  }

  let total = 0;
  let segments = 0;
  let previousRank = -1;
  while (index < str.length) {
    if (segments > 0) {
      separator.lastIndex = index;
      separator.exec(str);
      index = separator.lastIndex;
    }

    segment.lastIndex = index;
    const match = segment.exec(str);
    if (!match) {
      return NaN;
    }
    index = segment.lastIndex;

    const [, value, unit] = match as unknown as [string, string, string];
    const n = parseFloat(value);

    if (unit === '') {
      // A number without a unit is milliseconds, but only on its own.
      if (segments > 0 || index < str.length) {
        return NaN;
      }
      return sign * n;
    }

    const found = units.get(unit.toLowerCase());
    // Units go from the largest to the smallest, each at most once.
    if (!found || found.rank <= previousRank) {
      return NaN;
    }
    previousRank = found.rank;
    total += n * found.size;
    segments++;
  }

  if (segments === 0) {
    return NaN;
  }
  return sign * total;
}

/**
 * Parse the given StringValue and return milliseconds.
 *
 * @param value - A typesafe StringValue to parse to milliseconds
 * @returns The parsed value in milliseconds, or `NaN` if the string can't be
 * parsed
 */
export function parseStrict(value: StringValue): number;
export function parseStrict<T extends string>(
  value: CompoundDuration<T>,
): number;
export function parseStrict(value: string): number {
  return parse(value);
}

/**
 * Short format for `ms`.
 */
function fmtShort(ms: number): StringValue {
  const msAbs = Math.abs(ms);
  if (msAbs >= y) {
    return `${Math.round(ms / y)}y`;
  }
  if (msAbs >= mo) {
    return `${Math.round(ms / mo)}mo`;
  }
  if (msAbs >= w) {
    return `${Math.round(ms / w)}w`;
  }
  if (msAbs >= d) {
    return `${Math.round(ms / d)}d`;
  }
  if (msAbs >= h) {
    return `${Math.round(ms / h)}h`;
  }
  if (msAbs >= m) {
    return `${Math.round(ms / m)}m`;
  }
  if (msAbs >= s) {
    return `${Math.round(ms / s)}s`;
  }
  return `${ms}ms`;
}

/**
 * Long format for `ms`.
 */
function fmtLong(ms: number): StringValue {
  const msAbs = Math.abs(ms);
  if (msAbs >= y) {
    return plural(ms, msAbs, y, 'year');
  }
  if (msAbs >= mo) {
    return plural(ms, msAbs, mo, 'month');
  }
  if (msAbs >= w) {
    return plural(ms, msAbs, w, 'week');
  }
  if (msAbs >= d) {
    return plural(ms, msAbs, d, 'day');
  }
  if (msAbs >= h) {
    return plural(ms, msAbs, h, 'hour');
  }
  if (msAbs >= m) {
    return plural(ms, msAbs, m, 'minute');
  }
  if (msAbs >= s) {
    return plural(ms, msAbs, s, 'second');
  }
  return `${ms} ms`;
}

/**
 * Format the given integer as a string.
 *
 * @param ms - milliseconds
 * @param options - Options for the conversion
 * @returns The formatted string
 */
export function format(ms: number, options?: Options): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) {
    throw new Error('Value provided to ms.format() must be of type number.');
  }

  if (options?.compound) {
    return fmtCompound(ms, options.long === true, options.maxUnits ?? 2);
  }

  return options?.long ? fmtLong(ms) : fmtShort(ms);
}

/**
 * Compound format for `ms`, such as `1h 30m` or `1 hour 30 minutes`.
 */
function fmtCompound(ms: number, long: boolean, maxUnits: number): string {
  if (!Number.isInteger(maxUnits) || maxUnits < 1) {
    throw new Error(
      `Option maxUnits provided to ms.format() must be a positive integer. maxUnits=${JSON.stringify(maxUnits)}`,
    );
  }

  const msAbs = Math.abs(ms);
  let first = compoundUnits.findIndex((unit) => msAbs >= unit.size);
  if (first === -1) {
    first = compoundUnits.length - 1;
  }
  const last = Math.min(first + maxUnits, compoundUnits.length) - 1;

  // Whole units down to the last one, which is rounded.
  const counts: number[] = compoundUnits.map(() => 0);
  let rest = msAbs;
  for (let i = first; i < last; i++) {
    const size = compoundUnits[i].size;
    counts[i] = Math.floor(rest / size);
    rest -= counts[i] * size;
  }
  counts[last] = Math.round(rest / compoundUnits[last].size);

  // Rounding can fill a unit, such as `1h 60m`: carry it into the next one.
  for (let i = last; i > 0; i--) {
    if (counts[i] * compoundUnits[i].size >= compoundUnits[i - 1].size) {
      counts[i] = 0;
      counts[i - 1] += 1;
    }
  }

  const parts: string[] = [];
  counts.forEach((count, i) => {
    if (count > 0) {
      parts.push(fmtSegment(count, compoundUnits[i], long));
    }
  });
  if (parts.length === 0) {
    return fmtSegment(0, compoundUnits[compoundUnits.length - 1], long);
  }
  return `${ms < 0 ? '-' : ''}${parts.join(' ')}`;
}

/**
 * One segment of a compound format, such as `30m` or `30 minutes`.
 */
function fmtSegment(count: number, unit: CompoundUnit, long: boolean): string {
  if (!long) {
    return `${count}${unit.short}`;
  }
  return `${count} ${unit.long}${count === 1 ? '' : 's'}`;
}

/**
 * Pluralization helper.
 */
function plural(
  ms: number,
  msAbs: number,
  n: number,
  name: string,
): StringValue {
  const isPlural = msAbs >= n * 1.5;
  return `${Math.round(ms / n)} ${name}${isPlural ? 's' : ''}` as StringValue;
}
