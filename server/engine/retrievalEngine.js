import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCHEMES = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../data/schemes.json'), 'utf8'));

const MULTILINGUAL_SYNONYMS = {
  farmer: ['farmer', 'kisan', 'agriculture', 'crop', 'land', 'rythu', 'రైతు', 'వ్యవసాయం', 'భూమి', 'किसान', 'खेती'],
  student: ['student', 'scholarship', 'college', 'education', 'school', 'విద్యార్థి', 'స్కాలర్షిప్', 'చదువు', 'छात्र', 'छात्रवृत्ति'],
  pension: ['pension', 'elderly', 'senior', 'old age', 'widow', 'disability', 'పెన్షన్', 'వృద్ధాప్య', 'వితంతువు', 'पेंशन', 'वृद्धावस्था', 'विधवा'],
  health: ['health', 'hospital', 'medical', 'ayushman', 'insurance', 'ఆరోగ్యం', 'ఆసుపత్రి', 'బీమా', 'स्वास्थ्य', 'अस्पताल'],
  housing: ['house', 'housing', 'awas', 'home', 'ఇల్లు', 'आवास', 'मकान', 'घर'],
  ration: ['ration', 'food', 'rice', 'wheat', 'grain', 'రేషన్', 'బియ్యం', 'ఆహారం', 'राशन', 'अनाज'],
  women: ['woman', 'women', 'girl', 'daughter', 'pregnant', 'gas', 'lpg', 'మహిళ', 'ఆడపిల్ల', 'గర్భిణీ', 'महिला', 'बेटी', 'गर्भवती'],
  livelihood: ['loan', 'business', 'vendor', 'artisan', 'work', 'wage', 'employment', 'రుణం', 'వ్యాపారం', 'ఉపాధి', 'लोन', 'व्यापार', 'रोजगार'],
};

export function getAllSchemes() {
  return SCHEMES;
}

export function getSchemeById(id) {
  return SCHEMES.find((s) => s.id === id) || null;
}

function expandQueryTokens(rawQuery = '') {
  const normalized = rawQuery.toLowerCase().trim();
  if (!normalized) return [];
  const rawTokens = normalized.split(/[\s,.;!?/()]+/).filter(Boolean);
  const expanded = new Set(rawTokens);

  for (const [concept, aliases] of Object.entries(MULTILINGUAL_SYNONYMS)) {
    for (const alias of aliases) {
      if (normalized.includes(alias.toLowerCase())) {
        expanded.add(concept);
        for (const a of aliases) expanded.add(a.toLowerCase());
        break;
      }
    }
  }
  return Array.from(expanded);
}

export function searchSchemes({ q = '', state = '', category = '', occupation = '', age = null, maxIncome = null } = {}) {
  const tokens = expandQueryTokens(q);
  const stateLower = (state || '').trim().toLowerCase();
  const catLower = (category || '').trim().toLowerCase();
  const occLower = (occupation || '').trim().toLowerCase();

  const scored = SCHEMES.filter((scheme) => {
    if (stateLower && stateLower !== 'all') {
      if (scheme.stateScope !== 'ALL' && scheme.stateScope.toLowerCase() !== stateLower) {
        return false;
      }
    }
    if (catLower && catLower !== 'all') {
      if (scheme.category.toLowerCase() !== catLower) return false;
    }
    return true;
  }).map((scheme) => {
    let score = 1;
    const matchedTerms = [];
    const searchable = [
      scheme.name,
      scheme.shortName,
      scheme.localNames?.te || '',
      scheme.localNames?.hi || '',
      scheme.category,
      scheme.ministry,
      scheme.benefitSummary,
      ...(scheme.keywords || []),
    ]
      .join(' ')
      .toLowerCase();

    for (const token of tokens) {
      if (searchable.includes(token)) {
        score += 4;
        matchedTerms.push(token);
      }
    }

    if (stateLower && scheme.stateScope.toLowerCase() === stateLower) {
      score += 5;
      matchedTerms.push(scheme.stateScope);
    }

    if (occLower) {
      const hasOccRule = scheme.rules.some((r) => {
        if (r.field !== 'occupation') return false;
        if (r.operator === 'eq') return r.value === occLower;
        if (r.operator === 'in' && Array.isArray(r.value)) return r.value.includes(occLower);
        return false;
      });
      if (hasOccRule) score += 6;
    }

    if (typeof age === 'number' && !Number.isNaN(age)) {
      const ageFail = scheme.rules.some((r) => {
        if (r.field !== 'age' || r.orGroup) return false;
        if (r.operator === 'gte') return age < r.value;
        if (r.operator === 'lte') return age > r.value;
        return false;
      });
      if (ageFail) score -= 5;
    }

    if (typeof maxIncome === 'number' && !Number.isNaN(maxIncome)) {
      const incPass = scheme.rules.some((r) => r.field === 'annualIncomeINR' && r.operator === 'lte' && maxIncome <= r.value);
      if (incPass) score += 3;
    }

    return {
      scheme,
      score,
      matchedTerms: Array.from(new Set(matchedTerms)).slice(0, 6),
    };
  });

  return scored
    .filter((item) => tokens.length === 0 || item.score > 1)
    .sort((a, b) => b.score - a.score);
}

export function buildGroundedContext(query = '', profile = {}) {
  const hits = searchSchemes({
    q: query,
    state: profile.state || '',
    occupation: profile.occupation || '',
    age: typeof profile.age === 'number' ? profile.age : null,
    maxIncome: typeof profile.annualIncomeINR === 'number' ? profile.annualIncomeINR : null,
  });

  const top = (hits.length > 0 ? hits : SCHEMES.map((s) => ({ scheme: s, score: 1 }))).slice(0, 8);
  return top.map(({ scheme }) => ({
    id: scheme.id,
    name: scheme.name,
    stateScope: scheme.stateScope,
    benefitAmount: scheme.benefitAmount,
    officialPortal: scheme.officialPortal,
    lastVerifiedDate: scheme.lastVerifiedDate,
  }));
}
