import { describe, expect, it } from 'vitest';
import { csvCell } from '../src/services/csv';

describe('csvCell', () => {
  it('échappe guillemets, virgules et sauts de ligne', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('dit "oui"')).toBe('"dit ""oui"""');
    expect(csvCell('l1\nl2')).toBe('"l1\nl2"');
  });
  it('neutralise les formules', () => {
    for (const s of ['=1+1', '+1', '-1', '@SUM(A1)', '\tx']) expect(csvCell(s).startsWith("'") || csvCell(s).startsWith('"\'')).toBe(true);
  });
  it('gère null et nombres', () => {
    expect(csvCell(null)).toBe('');
    expect(csvCell(0)).toBe('0');
  });
});
