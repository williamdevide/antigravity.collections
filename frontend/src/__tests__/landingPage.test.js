import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { calculateCollectorSavings } from '../components/landing/SavingsCalculator.jsx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const MEDIA_DIR = path.resolve(__dirname, '../../public/media');

const REQUIRED_MEDIA_ASSETS = [
  'demo-hq-collections.mp4',
  'demo-poster.jpg',
  'og-cover.jpg',
  'hero-editorial.webp',
  'persona-banca.webp',
  'persona-manga.webp',
  'persona-graphic-novel.webp',
  'screen-lista.webp',
  'screen-grade.webp',
  'screen-financas.webp',
  'screen-compartilhar.webp',
  'screen-mobile.webp'
];

describe('Landing Page v2.4.0 — SavingsCalculator & Media Assets', () => {
  it('calcula valores padrão de calculateCollectorSavings coerentes com R$ 119,00/ano', () => {
    const result = calculateCollectorSavings();

    expect(result.proAnnualCost).toBeCloseTo(119.0, 2);
    expect(result.proDailyCost).toBeCloseTo(119.0 / 365, 4);
    expect(result.monthlySpend).toBeCloseTo(6 * 24.9, 2);
    expect(result.annualSpend).toBeCloseTo(6 * 24.9 * 12, 2);
    expect(result.annualWaste).toBeCloseTo(3 * 24.9, 2);
    expect(result.netAnnualSavings).toBeCloseTo(3 * 24.9 - 119.0, 2);
    expect(result.paysForItself).toBe(false);
    expect(result.breakEvenDuplicates).toBe(Math.ceil(119.0 / 24.9));
  });

  it('identifica payback positivo quando o desperdício anual atinge ou supera R$ 119,00', () => {
    const result = calculateCollectorSavings({
      monthlyIssues: 8,
      avgPriceBRL: 30,
      duplicatePerYear: 4
    });

    expect(result.annualWaste).toBeCloseTo(120, 2);
    expect(result.netAnnualSavings).toBeCloseTo(1, 2);
    expect(result.paysForItself).toBe(true);
    expect(result.breakEvenDuplicates).toBe(4);
  });

  it('lida corretamente com zero edições repetidas sem NaN ou valores inconsistentes', () => {
    const result = calculateCollectorSavings({
      monthlyIssues: 4,
      avgPriceBRL: 20,
      duplicatePerYear: 0
    });

    expect(result.annualWaste).toBe(0);
    expect(result.netAnnualSavings).toBeCloseTo(-119.0, 2);
    expect(result.paysForItself).toBe(false);
    expect(result.breakEvenDuplicates).toBe(6);
  });

  it('sanitiza limites extremos e entradas inválidas', () => {
    const lowClamped = calculateCollectorSavings({
      monthlyIssues: 0,
      avgPriceBRL: 0,
      duplicatePerYear: 0
    });
    expect(lowClamped.monthlySpend).toBeCloseTo(1 * 5, 2);
    expect(lowClamped.annualSpend).toBeCloseTo(1 * 5 * 12, 2);
    expect(lowClamped.annualWaste).toBe(0);
    expect(lowClamped.breakEvenDuplicates).toBe(Math.ceil(119.0 / 5));

    const negativeFallback = calculateCollectorSavings({
      monthlyIssues: -10,
      avgPriceBRL: -20,
      duplicatePerYear: -5
    });
    expect(negativeFallback.monthlyIssues).toBe(6);
    expect(negativeFallback.avgPriceBRL).toBeCloseTo(24.9, 2);
    expect(negativeFallback.duplicatePerYear).toBe(3);

    const high = calculateCollectorSavings({
      monthlyIssues: 999,
      avgPriceBRL: 5000,
      duplicatePerYear: 100
    });
    expect(high.monthlySpend).toBeCloseTo(40 * 150, 2);
    expect(high.annualSpend).toBeCloseTo(40 * 150 * 12, 2);
    expect(high.annualWaste).toBeCloseTo(20 * 150, 2);
    expect(high.paysForItself).toBe(true);
    expect(high.breakEvenDuplicates).toBe(1);

    const invalid = calculateCollectorSavings({
      monthlyIssues: Number.NaN,
      avgPriceBRL: Number.POSITIVE_INFINITY,
      duplicatePerYear: 'abc'
    });
    expect(Number.isFinite(invalid.monthlySpend)).toBe(true);
    expect(Number.isFinite(invalid.annualSpend)).toBe(true);
    expect(Number.isFinite(invalid.annualWaste)).toBe(true);
    expect(Number.isFinite(invalid.netAnnualSavings)).toBe(true);
    expect(Number.isFinite(invalid.proDailyCost)).toBe(true);
  });

  it('garante existência real e tamanho > 5 KB para todos os ativos de frontend/public/media/', () => {
    for (const filename of REQUIRED_MEDIA_ASSETS) {
      const fullPath = path.join(MEDIA_DIR, filename);
      expect(fs.existsSync(fullPath), `Ativo ausente: ${filename}`).toBe(true);
      const stat = fs.statSync(fullPath);
      expect(stat.size, `Ativo muito pequeno (${stat.size} bytes): ${filename}`).toBeGreaterThan(5 * 1024);
    }
  });
});
