import { describe, expect, test } from 'bun:test';
import { createDefaultProfile } from './profileStore';
import { generateFiscalReportPdfBytes } from './pdfReport';

describe('Client-side PDF 1.4 Dossier Generator', () => {
  test('Generates a valid binary %PDF-1.4 document containing profile, succession, aides & optimization sections', () => {
    const p = createDefaultProfile();
    p.label = 'Dossier Famille Martin 2026';
    const bytes = generateFiscalReportPdfBytes({ profile: p, vault: null, lang: 'fr' });
    const text = new TextDecoder('latin1').decode(bytes);

    expect(bytes.byteLength).toBeGreaterThan(2000);
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.includes('%%EOF')).toBe(true);
    expect(text.includes('xref')).toBe(true);
    expect(text.includes('Dossier Famille Martin 2026')).toBe(true);
    expect(text.includes('Droits de Succession 2026')).toBe(true);
    expect(text.includes('Optimisations fiscales')).toBe(true);
  });
});
