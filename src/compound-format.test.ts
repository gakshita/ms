import { describe, expect, it } from '@jest/globals';
import { format, ms, parse } from './index';

describe('format(number, { compound: true })', () => {
  it('should format several units', () => {
    expect(format(5400000, { compound: true })).toBe('1h 30m');
    expect(ms(5400000, { compound: true })).toBe('1h 30m');
  });

  it('should format several long units', () => {
    expect(format(5400000, { compound: true, long: true })).toBe(
      '1 hour 30 minutes',
    );
    expect(format(90061000, { compound: true, long: true })).toBe(
      '1 day 1 hour',
    );
  });

  it('should keep one leading sign', () => {
    expect(format(-5400000, { compound: true })).toBe('-1h 30m');
    expect(format(-5400000, { compound: true, long: true })).toBe(
      '-1 hour 30 minutes',
    );
  });

  it('should cap the segments at 2 by default and round the last one', () => {
    // 1d 1h 1m 1s 1ms
    expect(format(90061001, { compound: true })).toBe('1d 1h');
    // 1h 29m 40s rounds up to 1h 30m
    expect(format(5380000, { compound: true })).toBe('1h 30m');
  });

  it('should honor maxUnits', () => {
    expect(format(90061001, { compound: true, maxUnits: 1 })).toBe('1d');
    expect(format(90061001, { compound: true, maxUnits: 3 })).toBe('1d 1h 1m');
    expect(format(90061001, { compound: true, maxUnits: 5 })).toBe(
      '1d 1h 1m 1s 1ms',
    );
    expect(format(90061001, { compound: true, maxUnits: 8 })).toBe(
      '1d 1h 1m 1s 1ms',
    );
  });

  it('should skip zero segments', () => {
    expect(format(3600000, { compound: true })).toBe('1h');
    expect(format(3601000, { compound: true, maxUnits: 3 })).toBe('1h 1s');
    expect(format(86400000 + 1000, { compound: true, long: true })).toBe(
      '1 day',
    );
  });

  it('should carry a rounded segment into the next unit', () => {
    // 1h 59m 45s rounds to 1h 60m, which is 2h
    expect(format(7185000, { compound: true })).toBe('2h');
    // 59m 59.6s rounds to 59m 60s, which is 1h
    expect(format(3599600, { compound: true })).toBe('1h');
    expect(format(3599600, { compound: true, maxUnits: 3 })).toBe(
      '59m 59s 600ms',
    );
  });

  it('should use every unit, including years and months', () => {
    expect(format(31557600000 + 2629800000, { compound: true })).toBe('1y 1mo');
    expect(format(1209600000, { compound: true, long: true })).toBe('2 weeks');
  });

  it('should format milliseconds', () => {
    expect(format(1500, { compound: true })).toBe('1s 500ms');
    expect(format(1500, { compound: true, long: true })).toBe(
      '1 second 500 milliseconds',
    );
    expect(format(1, { compound: true, long: true })).toBe('1 millisecond');
    expect(format(0.6, { compound: true })).toBe('1ms');
  });

  it('should format zero, and values that round to zero, without a sign', () => {
    expect(format(0, { compound: true })).toBe('0ms');
    expect(format(0, { compound: true, long: true })).toBe('0 milliseconds');
    expect(format(-0.4, { compound: true })).toBe('0ms');
  });

  it('should parse its own output back', () => {
    for (const value of [5400000, -5400000, 90061001, 1500, 31557600000]) {
      const text = format(value, { compound: true, maxUnits: 8 });
      expect(parse(text)).toBe(value);
      const long = format(value, { compound: true, long: true, maxUnits: 8 });
      expect(parse(long)).toBe(value);
    }
  });

  it('should ignore maxUnits without compound', () => {
    expect(format(5400000, { maxUnits: 3 })).toBe('2h');
    expect(format(5400000, { compound: false })).toBe('2h');
  });

  it('should throw for an invalid maxUnits', () => {
    expect(() => format(1000, { compound: true, maxUnits: 0 })).toThrow(
      /maxUnits/,
    );
    expect(() => format(1000, { compound: true, maxUnits: 1.5 })).toThrow(
      /maxUnits/,
    );
    expect(() => format(1000, { compound: true, maxUnits: NaN })).toThrow(
      /maxUnits/,
    );
  });

  it('should still throw for non-finite numbers', () => {
    expect(() => format(Infinity, { compound: true })).toThrow();
  });
});
