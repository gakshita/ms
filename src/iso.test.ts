import { describe, expect, it } from '@jest/globals';
import { formatISO, parseISO } from './iso';

describe('parseISO(string)', () => {
  it('should parse days and time', () => {
    expect(parseISO('P1DT2H30M')).toBe(95400000);
  });

  it('should parse each supported unit', () => {
    expect(parseISO('P1W')).toBe(604800000);
    expect(parseISO('P1D')).toBe(86400000);
    expect(parseISO('PT1H')).toBe(3600000);
    expect(parseISO('PT1M')).toBe(60000);
    expect(parseISO('PT1S')).toBe(1000);
  });

  it('should parse weeks together with other units', () => {
    expect(parseISO('P1W2DT3H4M5S')).toBe(
      604800000 + 2 * 86400000 + 3 * 3600000 + 4 * 60000 + 5000,
    );
  });

  it('should parse fractional seconds with a dot or a comma', () => {
    expect(parseISO('PT1.5S')).toBe(1500);
    expect(parseISO('PT0,25S')).toBe(250);
    expect(parseISO('PT0.0005S')).toBe(0.5);
  });

  it('should parse a sign', () => {
    expect(parseISO('-P1W')).toBe(-604800000);
    expect(parseISO('-PT1H30M')).toBe(-5400000);
    expect(parseISO('+PT1M')).toBe(60000);
  });

  it('should be case-insensitive', () => {
    expect(parseISO('p1dt2h')).toBe(93600000);
  });

  it('should parse zero', () => {
    expect(parseISO('PT0S')).toBe(0);
    expect(parseISO('P0D')).toBe(0);
  });

  it('should return NaN for malformed durations', () => {
    expect(parseISO('P')).toBeNaN();
    expect(parseISO('-P')).toBeNaN();
    expect(parseISO('PT')).toBeNaN();
    expect(parseISO('P1DT')).toBeNaN();
    expect(parseISO('1D')).toBeNaN();
    expect(parseISO('P1H')).toBeNaN();
    expect(parseISO('PT1D')).toBeNaN();
    expect(parseISO('PT1M1H')).toBeNaN();
    expect(parseISO('P1.5D')).toBeNaN();
    expect(parseISO('PT1.5M')).toBeNaN();
    expect(parseISO('PT1.S')).toBeNaN();
    expect(parseISO('P-1D')).toBeNaN();
    expect(parseISO('P1D ')).toBeNaN();
    expect(parseISO('foo')).toBeNaN();
  });

  it('should reject years with a clear error', () => {
    expect(() => parseISO('P1Y')).toThrow(/years \(PnY\) and months \(PnM\)/);
    expect(() => parseISO('P1Y2DT3H')).toThrow(/calendar-relative/);
  });

  it('should reject months with a clear error', () => {
    expect(() => parseISO('P2M')).toThrow(/calendar-relative/);
    expect(() => parseISO('-P0M1D')).toThrow(/calendar-relative/);
  });

  it('should throw for a non-string or a bad length', () => {
    expect(() => parseISO('')).toThrow();
    expect(() => parseISO(`PT${'1'.repeat(98)}S`)).toThrow();
    // @ts-expect-error - JS users can still pass anything
    expect(() => parseISO(1000)).toThrow();
    expect(parseISO(`PT${'0'.repeat(96)}1S`)).toBe(1000);
  });
});

describe('formatISO(number)', () => {
  it('should format days and time', () => {
    expect(formatISO(95400000)).toBe('P1DT2H30M');
  });

  it('should format each unit', () => {
    expect(formatISO(86400000)).toBe('P1D');
    expect(formatISO(3600000)).toBe('PT1H');
    expect(formatISO(60000)).toBe('PT1M');
    expect(formatISO(1000)).toBe('PT1S');
    expect(formatISO(93784005)).toBe('P1DT2H3M4.005S');
  });

  it('should use days, not weeks', () => {
    expect(formatISO(1209600000)).toBe('P14D');
  });

  it('should format fractional seconds without trailing zeros', () => {
    expect(formatISO(1500)).toBe('PT1.5S');
    expect(formatISO(1250)).toBe('PT1.25S');
    expect(formatISO(1)).toBe('PT0.001S');
    expect(formatISO(60500)).toBe('PT1M0.5S');
  });

  it('should round to whole milliseconds', () => {
    expect(formatISO(1.4)).toBe('PT0.001S');
    expect(formatISO(1.6)).toBe('PT0.002S');
  });

  it('should format a sign', () => {
    expect(formatISO(-5400000)).toBe('-PT1H30M');
    expect(formatISO(-1)).toBe('-PT0.001S');
  });

  it('should format zero, and values that round to zero, without a sign', () => {
    expect(formatISO(0)).toBe('PT0S');
    expect(formatISO(-0)).toBe('PT0S');
    expect(formatISO(-0.4)).toBe('PT0S');
  });

  it('should parse its own output back', () => {
    for (const value of [95400000, -5400000, 93784005, 1, 1209600000, 0]) {
      expect(parseISO(formatISO(value))).toBe(value);
    }
  });

  it('should throw for non-finite numbers', () => {
    expect(() => formatISO(NaN)).toThrow();
    expect(() => formatISO(Infinity)).toThrow();
    // @ts-expect-error - JS users can still pass anything
    expect(() => formatISO('1000')).toThrow();
  });

  it('should throw beyond Number.MAX_SAFE_INTEGER', () => {
    expect(formatISO(Number.MAX_SAFE_INTEGER)).toBe('P104249991DT8H59M0.991S');
    expect(() => formatISO(Number.MAX_SAFE_INTEGER + 2)).toThrow(
      /MAX_SAFE_INTEGER/,
    );
    expect(() => formatISO(-Number.MAX_SAFE_INTEGER - 2)).toThrow();
  });
});
