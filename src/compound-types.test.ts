import { describe, expect, it } from '@jest/globals';
import {
  type CompoundDuration,
  ms,
  parseStrict,
  type StringValue,
} from './index';

// These tests are checked by `pnpm run typecheck` (and by ts-jest): every
// `@ts-expect-error` must flag a real error, and every other call must compile.

describe('parseStrict(compound string)', () => {
  it('should accept 2 and 3 segments in descending order', () => {
    expect(parseStrict('1h 30m')).toBe(5400000);
    expect(parseStrict('1h30m')).toBe(5400000);
    expect(parseStrict('2 days, 4 hours')).toBe(187200000);
    expect(parseStrict('1d 2h 3m')).toBe(93780000);
    expect(parseStrict('1 hour, 30 minutes')).toBe(5400000);
    expect(parseStrict('1y 2mo')).toBe(36817200000);
    expect(parseStrict('1s 500ms')).toBe(1500);
  });

  it('should accept a leading sign', () => {
    expect(parseStrict('-1h 30m')).toBe(-5400000);
  });

  it('should accept fractions, extra spaces and any supported casing', () => {
    expect(parseStrict('1.5h 30m')).toBe(7200000);
    expect(parseStrict('1h .5m')).toBe(3630000);
    expect(parseStrict('1  h  30 m')).toBe(5400000);
    expect(parseStrict('1H 30M')).toBe(5400000);
    expect(parseStrict('1 Hour 30 Minutes')).toBe(5400000);
  });

  it('should still accept every single-segment StringValue', () => {
    expect(parseStrict('1h')).toBe(3600000);
    expect(parseStrict('100')).toBe(100);
    expect(parseStrict('-1.5 hours')).toBe(-5400000);
    const value: StringValue = '1m';
    expect(parseStrict(value)).toBe(60000);
  });

  it('should reject more than 3 segments at compile time', () => {
    // @ts-expect-error - 4 segments
    expect(parseStrict('1d 2h 3m 4s')).toBe(93784000);
  });

  it('should reject repeated and ascending units at compile time', () => {
    // @ts-expect-error - repeated unit
    expect(parseStrict('1h 1h')).toBeNaN();
    // @ts-expect-error - repeated unit under another name
    expect(parseStrict('1h 1hour')).toBeNaN();
    // @ts-expect-error - ascending units
    expect(parseStrict('30m 1h')).toBeNaN();
    // @ts-expect-error - ascending units
    expect(parseStrict('1d 2h 3w')).toBeNaN();
  });

  it('should reject malformed segments at compile time', () => {
    // @ts-expect-error - sign on a later segment
    expect(parseStrict('1h -30m')).toBeNaN();
    // @ts-expect-error - segment without a unit
    expect(parseStrict('1h 30')).toBeNaN();
    // @ts-expect-error - unknown unit
    expect(parseStrict('1h 30x')).toBeNaN();
    // @ts-expect-error - exponent, which the runtime does not read
    expect(parseStrict('1e3h 30m')).toBeNaN();
    // @ts-expect-error - number ending in a dot
    expect(parseStrict('1.h 30m')).toBeNaN();
    // @ts-expect-error - two commas
    expect(parseStrict('1h,, 30m')).toBeNaN();
    // @ts-expect-error - trailing separator
    expect(parseStrict('1h 30m ')).toBeNaN();
    // @ts-expect-error - mixed casing, as for single segments
    expect(parseStrict('1h 30 MiNuTeS')).toBe(5400000);
  });

  it('should reject a plain string at compile time', () => {
    const value: string = '1h 30m';
    // @ts-expect-error - not known at compile time
    expect(parseStrict(value)).toBe(5400000);
  });
});

describe('ms(compound string) types', () => {
  it('should accept compound strings and reject malformed ones', () => {
    expect(ms('1h 30m')).toBe(5400000);
    expect(ms('-2 days, 4 hours')).toBe(-187200000);
    // @ts-expect-error - 4 segments
    expect(ms('1d 2h 3m 4s')).toBe(93784000);
  });

  it('should still format numbers', () => {
    const text: string = ms(5400000);
    expect(text).toBe('2h');
  });
});

describe('existing StringValue usages', () => {
  it('should still compile in generic and higher-order code', () => {
    function wrap<S extends StringValue>(value: S): number {
      return parseStrict(value) + ms(value);
    }
    expect(wrap('1s')).toBe(2000);

    const strict: (value: StringValue) => number = parseStrict;
    expect(strict('1m')).toBe(60000);
    expect(
      ['1s', '2s'].map((value) => parseStrict(value as StringValue)),
    ).toEqual([1000, 2000]);
  });
});

describe('CompoundDuration<T>', () => {
  it('should validate in user code', () => {
    function wait<T extends string>(value: CompoundDuration<T>): number {
      return parseStrict(value as StringValue);
    }
    expect(wait('1m 30s')).toBe(90000);
    expect(wait('5s')).toBe(5000);
    // @ts-expect-error - ascending units
    expect(wait('30s 1m')).toBeNaN();

    const valid: CompoundDuration<'1h 30m'> = '1h 30m';
    expect(valid).toBe('1h 30m');
    // @ts-expect-error - resolves to never
    const invalid: CompoundDuration<'1h 1h'> = '1h 1h';
    expect(invalid).toBe('1h 1h');
  });
});
