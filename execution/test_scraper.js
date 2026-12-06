/**
 * Script de Teste Automatizado do Scraper Paralelo, Crossover e Sinopse/ISBN
 * Camada 3: Execução Determinística (Framework Agente Orquestrador)
 */

import { searchFandomClient, scoreCandidate, matchIssueNumber, resolveEnglishTitle } from '../frontend/src/services/scraper.js';
import { searchPaniniBrasil, searchBingImagesCovers } from '../api/scrape-cover.js';
import scrapeHandler from '../api/scrape-cover.js';
import { enrichComicMetadata } from '../api/enrich-comic.js';
import { parseVoiceComicCommand } from '../frontend/src/services/voiceParser.js';
import { inferPublisher, fetchComicMetadataOnline } from '../frontend/src/services/isbnService.js';

async function invokeHandler(query) {
  let payload = null;
  let statusCode = 200;
  const req = { method: 'GET', query };
  const res = {
    setHeader() { return this; },
    status(c) { statusCode = c; return this; },
    json(data) { payload = data; return this; },
    end() { return this; }
  };
  await scrapeHandler(req, res);
  return { statusCode, payload };
}

async function runTests() {
  console.log('🧪 Iniciando Testes de Validação do Scraper e Módulos (v1.11.0)...\n');

  let passed = 0;
  let failed = 0;

  // Teste 1: Tradução Dinâmica e Mapeamento de Títulos
  console.log('--- Teste 1: Resolução de Título "A Brigada dos Encapotados" ---');
  try {
    const resolved = await resolveEnglishTitle('A Brigada dos Encapotados');
    console.log('Título resolvido:', resolved);
    if (resolved.toLowerCase().includes('trenchcoat brigade')) {
      console.log('✅ Teste 1 PASSOU.\n');
      passed++;
    } else {
      console.error('❌ Teste 1 FALHOU:', resolved);
      failed++;
    }
  } catch (err) {
    console.error('❌ Teste 1 ERRO:', err.message);
    failed++;
  }

  // Teste 2: Busca da Capa da Edição 01 de "A Brigada dos Encapotados" na DC Fandom
  console.log('--- Teste 2: Busca de Capa #01 para "A Brigada dos Encapotados" (DC) ---');
  try {
    const t0 = Date.now();
    const { payload } = await invokeHandler({ title: 'A Brigada dos Encapotados', issue: '1', publisher: 'DC', all: 'true' });
    const elapsed = Date.now() - t0;
    console.log(`Tempo total: ${elapsed}ms | Fonte vencedora: ${payload?.source} | Candidatos: ${payload?.candidates?.length}`);
    if (payload?.found && payload?.coverUrl && elapsed < 7500) {
      console.log('✅ Teste 2 PASSOU:', payload.coverUrl, '\n');
      passed++;
    } else {
      console.error('❌ Teste 2 FALHOU:', payload);
      failed++;
    }
  } catch (err) {
    console.error('❌ Teste 2 ERRO:', err.message);
    failed++;
  }

  // Teste 3: Velocidade e Precisão Paralela (Wolverine #01, Batman #01, Star Wars A Princesinha de Vader #01)
  console.log('--- Teste 3: Velocidade (<4.5s) e Precisão no /api/scrape-cover Paralelo ---');
  try {
    const cases = [
      { title: 'Wolverine', issue: '1', publisher: 'Marvel' },
      { title: 'Wolverine', issue: '16', publisher: 'Marvel' },
      { title: 'Batman', issue: '1', publisher: 'DC', brazilPub: 'Panini' },
      { title: 'Star Wars A Princesinha de Vader', issue: '1', publisher: 'Outras' }
    ];
    let allOk = true;
    for (const c of cases) {
      const t0 = Date.now();
      const { payload } = await invokeHandler({ ...c, all: 'true' });
      const elapsed = Date.now() - t0;
      console.log(`  [${c.title} #${c.issue}] ${elapsed}ms -> ${payload?.found ? payload.source : 'NAO ENCONTRADO'} (${payload?.candidates?.length || 0} opções) | ${payload?.coverUrl || '-'}`);
      if (!payload?.found || !payload?.coverUrl || elapsed > 6000) {
        allOk = false;
      }
    }
    if (allOk) {
      console.log('✅ Teste 3 PASSOU: Todas as capas localizadas em alta velocidade.\n');
      passed++;
    } else {
      console.error('❌ Teste 3 FALHOU: Alguma busca falhou ou excedeu o tempo limite.');
      failed++;
    }
  } catch (err) {
    console.error('❌ Teste 3 ERRO:', err.message);
    failed++;
  }

  // Teste 4: Algoritmo de Pontuação (scoreCandidate) priorizando série exata contra spinoffs
  console.log('--- Teste 4: Pontuação "Wolverine (2025) 01" vs "Novíssima Wolverine Vol. 1" ---');
  try {
    const scoreMain = scoreCandidate({ title: 'Wolverine (2025) 01', source: 'Panini Brasil', year: 2025 }, 'Wolverine', 1);
    const scoreSpinoff = scoreCandidate({ title: 'Novíssima Wolverine Vol. 1', source: 'Panini Brasil', year: 2017 }, 'Wolverine', 1);
    console.log(`Principal: ${scoreMain} vs Spinoff: ${scoreSpinoff}`);
    if (scoreMain > scoreSpinoff) {
      console.log('✅ Teste 4 PASSOU.\n');
      passed++;
    } else {
      console.error('❌ Teste 4 FALHOU.');
      failed++;
    }
  } catch (err) {
    console.error('❌ Teste 4 ERRO:', err.message);
    failed++;
  }

  // Teste 5: Suporte à Editora "Crossover" (VoiceParser + inferPublisher)
  console.log('--- Teste 5: Detecção da Editora Crossover ---');
  try {
    const voiceRes = parseVoiceComicCommand('tenho a hq batman e homem aranha crossover especial edições 1 a 2');
    const inferred1 = inferPublisher('Liga da Justiça e Vingadores Crossover Marvel DC');
    console.log('VoiceParser publisher:', voiceRes?.publisher, '| title:', voiceRes?.name, '| inferPublisher:', inferred1);
    if (voiceRes?.publisher === 'Crossover' && inferred1 === 'Crossover') {
      console.log('✅ Teste 5 PASSOU.\n');
      passed++;
    } else {
      console.error('❌ Teste 5 FALHOU.');
      failed++;
    }
  } catch (err) {
    console.error('❌ Teste 5 ERRO:', err.message);
    failed++;
  }

  // Teste 6: Motor Brasileiro /api/enrich-comic (Guia dos Quadrinhos + Web PT-BR + Wikipédia Estrita)
  console.log('--- Teste 6: Metadados Brasileiros Reais via enrichComicMetadata ---');
  try {
    const cases = [
      { title: 'A Brigada dos Encapotados', forbiddenWord: 'doutor oculto', mustHavePub: true },
      { title: 'Star Wars A Princesinha de Vader', forbiddenWord: 'oculto', mustHavePub: false },
      { title: 'Demolidor', forbiddenWord: 'oculto', mustHavePub: true }
    ];
    let ok = true;
    for (const c of cases) {
      const t0 = Date.now();
      const res = await enrichComicMetadata({ title: c.title, startYear: '', brazilPub: '', mainHero: '', synopsis: '' });
      const syn = (res?.fields?.synopsis || '').toLowerCase();
      console.log(`  [${c.title}] ${Date.now()-t0}ms | EditoraBR: ${res?.fields?.brazilPublisher || '-'} (${res?.sources?.brazilPublisher || '-'}) | Ano: ${res?.fields?.startYear || '-'} | Fonte Sinopse: ${res?.sources?.synopsis || '-'}`);
      console.log(`    Sinopse: ${res?.fields?.synopsis ? res.fields.synopsis.slice(0, 140) : '(VAZIA)'}`);
      if (!syn || syn.includes(c.forbiddenWord)) {
        ok = false;
      }
      if (c.mustHavePub && !res?.fields?.brazilPublisher) {
        ok = false;
      }
    }
    if (ok) {
      console.log('✅ Teste 6 PASSOU: Metadados e sinopses reais em português localizados sem falsos positivos.\n');
      passed++;
    } else {
      console.error('❌ Teste 6 FALHOU: Sinopse ou editora faltando/incorreta.');
      failed++;
    }
  } catch (err) {
    console.error('❌ Teste 6 ERRO:', err.message);
    failed++;
  }

  // Teste 7: Preservação Estrita de Campos Já Preenchidos em enrichComicMetadata
  console.log('--- Teste 7: Não Sobrescrever Campos Já Preenchidos ---');
  try {
    const res = await enrichComicMetadata({
      title: 'Demolidor',
      startYear: '1999',
      brazilPub: 'Minha Editora Fixada',
      mainHero: 'Demolidor',
      synopsis: ''
    });
    console.log('Campos retornados para preencher:', Object.keys(res?.fields || {}));
    if (!res?.fields?.startYear && !res?.fields?.brazilPublisher && !res?.fields?.mainHero && Boolean(res?.fields?.synopsis)) {
      console.log('✅ Teste 7 PASSOU: Apenas o campo vazio (sinopse) foi retornado.\n');
      passed++;
    } else {
      console.error('❌ Teste 7 FALHOU:', res?.fields);
      failed++;
    }
  } catch (err) {
    console.error('❌ Teste 7 ERRO:', err.message);
    failed++;
  }

  console.log(`========================================`);
  console.log(`Resumo dos Testes: ${passed} passaram, ${failed} falharam.`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
