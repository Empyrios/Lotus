import { describe, expect, it } from 'vitest';
import { validateAllContent } from '../src/data/validator';

describe('Content Library Integrity', () => {
  it('passes all cross-reference validations with zero errors', () => {
    const report = validateAllContent();
    if (!report.ok) {
      console.error('Content validation errors:', report.errors);
    }
    expect(report.errors).toEqual([]);
    expect(report.ok).toBe(true);
    expect(report.counts.paths).toBe(16);
    expect(report.counts.realms).toBe(10);
    expect(report.counts.items).toBeGreaterThanOrEqual(100);
    expect(report.counts.techniques).toBeGreaterThanOrEqual(50);
    expect(report.counts.encounters).toBeGreaterThanOrEqual(20);
    expect(report.counts.enemies).toBeGreaterThanOrEqual(25);
    expect(report.counts.factions).toBeGreaterThanOrEqual(8);
    expect(report.counts.recipes).toBeGreaterThanOrEqual(28);
  });
});
