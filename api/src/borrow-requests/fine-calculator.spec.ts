import { describe, expect, it } from 'vitest';
import { calculateFine } from './fine-calculator.js';

const day = 24 * 60 * 60 * 1000;
const due = new Date('2026-01-15T12:00:00.000Z');

describe('calculateFine', () => {
  it('charges nothing when returned on time', () => {
    expect(calculateFine(due, due)).toBe(0);
  });

  it('charges 30 for three late days', () => {
    expect(calculateFine(due, new Date(due.getTime() + 3 * day))).toBe(30);
  });

  it('charges nothing when returned early', () => {
    expect(calculateFine(due, new Date(due.getTime() - day))).toBe(0);
  });

  it('rounds a partial late day up to one full day', () => {
    expect(calculateFine(due, new Date(due.getTime() + 60 * 60 * 1000))).toBe(10);
  });

  it('accepts a custom daily rate', () => {
    expect(calculateFine(due, new Date(due.getTime() + 2 * day), 5)).toBe(10);
  });
});
