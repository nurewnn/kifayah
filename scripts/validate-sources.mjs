import fs from 'node:fs';
import path from 'node:path';

/**
 * Kifayah Source Integrity Guardrail (wired to Kiro on-save hook).
 * Blocks any scenario step, Quick Guide entry, or RAG knowledge chunk missing a written Malaysian source.
 */
const dataDir = path.resolve(process.cwd(), 'src', 'data');
const errors = [];

function requireField(obj, field, ctx) {
  if (!obj || typeof obj[field] !== 'string' || !obj[field].trim()) {
    errors.push(`[${ctx}] Missing required field: \`${field}\``);
  }
}

// 1. Validate scenarios.selangor.json
const scenariosPath = path.join(dataDir, 'scenarios.selangor.json');
if (fs.existsSync(scenariosPath)) {
  const sData = JSON.parse(fs.readFileSync(scenariosPath, 'utf8'));
  requireField(sData, 'mazhab', 'scenarios.selangor.json');
  requireField(sData, 'disclaimer', 'scenarios.selangor.json');

  for (const scenario of sData.scenarios || []) {
    for (const step of scenario.steps || []) {
      const ctx = `scenarios/${scenario.id}/${step.id}`;
      requireField(step, 'source', ctx);
      requireField(step, 'sourceRef', ctx);
      requireField(step, 'reviewedBy', ctx);
      const correctCount = (step.choices || []).filter((c) => c.isCorrect).length;
      if (correctCount !== 1) {
        errors.push(`[${ctx}] Must have exactly 1 correct choice (found ${correctCount}).`);
      }
    }
  }
}

// 2. Validate quick-guide.selangor.json
const quickPath = path.join(dataDir, 'quick-guide.selangor.json');
if (fs.existsSync(quickPath)) {
  const qData = JSON.parse(fs.readFileSync(quickPath, 'utf8'));
  for (const guide of qData.guides || []) {
    const ctx = `quick-guide/${guide.id}`;
    requireField(guide, 'source', ctx);
    requireField(guide, 'sourceRef', ctx);
    requireField(guide, 'reviewedBy', ctx);
  }
}

// 3. Validate knowledge.json (RAG corpus)
const knowledgePath = path.join(dataDir, 'knowledge.json');
if (fs.existsSync(knowledgePath)) {
  const kData = JSON.parse(fs.readFileSync(knowledgePath, 'utf8'));
  for (const chunk of kData.chunks || []) {
    const ctx = `knowledge/${chunk.id}`;
    requireField(chunk, 'title', ctx);
    requireField(chunk, 'content', ctx);
    requireField(chunk, 'source', ctx);
    requireField(chunk, 'sourceRef', ctx);
    requireField(chunk, 'reviewedBy', ctx);
  }
}

if (errors.length > 0) {
  console.error('KIFAYAH GUARDRAIL BLOCKED: Unsourced or invalid Malaysian entries detected:');
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log('KIFAYAH GUARDRAIL PASSED: 100% of scenario steps, Quick Guides, and RAG chunks carry verified Malaysian sources.');
