import { describe, expect, it } from '@jest/globals';
import { ms, parse } from './index';

describe('parse(compound string)', () => {
  it('should sum segments separated by a space', () => {
    expect(parse('1h 30m')).toBe(5400000);
  });

  it('should sum segments without a separator', () => {
    expect(parse('1h30m')).toBe(5400000);
    expect(parse('1m30s')).toBe(90000);
    expect(parse('1min30sec')).toBe(90000);
  });

  it('should sum segments separated by a comma', () => {
    expect(parse('2 days, 4 hours')).toBe(187200000);
    expect(parse('1h,30m')).toBe(5400000);
    expect(parse('1h ,  30m')).toBe(5400000);
  });

  it('should apply a leading sign to the whole value', () => {
    expect(parse('-1h 30m')).toBe(-5400000);
    expect(parse('-1h30m')).toBe(-5400000);
    expect(parse('-2 days, 4 hours')).toBe(-187200000);
  });

  it('should accept every unit once, from the largest to the smallest', () => {
    expect(parse('1y 2mo 3w 4d 5h 6m 7s 8ms')).toBe(
      31557600000 +
        2 * 2629800000 +
        3 * 604800000 +
        4 * 86400000 +
        5 * 3600000 +
        6 * 60000 +
        7 * 1000 +
        8,
    );
  });

  it('should tell months from minutes and milliseconds', () => {
    expect(parse('1mo 1m')).toBe(2629800000 + 60000);
    expect(parse('1m 1ms')).toBe(60001);
    expect(parse('1s1ms')).toBe(1001);
  });

  it('should accept fractional segments', () => {
    expect(parse('1.5h 30m')).toBe(7200000);
    expect(parse('1h .5m')).toBe(3630000);
  });

  it('should be case-insensitive', () => {
    expect(parse('1H 30M')).toBe(5400000);
    expect(parse('1 Hour 30 MINUTES')).toBe(5400000);
  });

  it('should return NaN for a repeated unit', () => {
    expect(parse('1h 1h')).toBeNaN();
    expect(parse('1h 1hour')).toBeNaN();
  });

  it('should return NaN for units in ascending order', () => {
    expect(parse('30m 1h')).toBeNaN();
    expect(parse('1ms 1s')).toBeNaN();
  });

  it('should return NaN for a sign on a later segment', () => {
    expect(parse('1h -30m')).toBeNaN();
    expect(parse('-1h -30m')).toBeNaN();
    expect(parse('--1h')).toBeNaN();
  });

  it('should return NaN for a segment without a unit in a compound', () => {
    expect(parse('1h 30')).toBeNaN();
    expect(parse('1 30m')).toBeNaN();
  });

  it('should return NaN for bad separators', () => {
    expect(parse('1h,,30m')).toBeNaN();
    expect(parse('1h; 30m')).toBeNaN();
    expect(parse('1h 30m ')).toBeNaN();
    expect(parse('1h,')).toBeNaN();
    expect(parse(' 1h 30m')).toBeNaN();
  });

  it('should return NaN for unknown units', () => {
    expect(parse('1h 30x')).toBeNaN();
    expect(parse('1constructor')).toBeNaN();
  });

  it('should return NaN for a sign alone', () => {
    expect(parse('-')).toBeNaN();
  });

  it('should keep the input-length limit', () => {
    const longest = `1h ${'0'.repeat(95)}1m`;
    expect(longest.length).toBe(100);
    expect(parse(longest)).toBe(3660000);
    const tooLong = `1h ${'0'.repeat(96)}1m`;
    expect(tooLong.length).toBe(101);
    expect(() => parse(tooLong)).toThrow();
  });
});

describe('ms(compound string)', () => {
  it('should sum segments', () => {
    expect(ms('1h 30m')).toBe(5400000);
    expect(ms('1h30m')).toBe(5400000);
    expect(ms('2 days, 4 hours')).toBe(187200000);
    expect(ms('-1h 30m')).toBe(-5400000);
  });

  it('should return NaN if invalid, like any invalid string', () => {
    // @ts-expect-error - a repeated unit is rejected at compile time too
    expect(ms('1h 1h')).toBeNaN();
    // @ts-expect-error - ascending units are rejected at compile time too
    expect(ms('30m 1h')).toBeNaN();
    // @ts-expect-error - a later sign is rejected at compile time too
    expect(ms('1h -30m')).toBeNaN();
  });
});
