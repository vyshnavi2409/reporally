import { getAllSchemes } from './retrievalEngine.js';

const QUESTION_BANK = {
  annualIncomeINR: {
    field: 'annualIncomeINR',
    en: 'What is your approximate annual family income (in Rupees)?',
    hi: 'आपके परिवार की सालाना आय लगभग कितनी है?',
    te: 'మీ కుటుంబ వార్షిక ఆదాయం (రూపాయలలో) సుమారుగా ఎంత?',
    quickOptions: [
      { label: '₹80,000', patch: { annualIncomeINR: 80000 } },
      { label: '₹1,50,000', patch: { annualIncomeINR: 150000 } },
      { label: '₹3,00,000', patch: { annualIncomeINR: 300000 } },
    ],
  },
  isBPL: {
    field: 'isBPL',
    en: 'Do you hold a BPL / White / Antyodaya Ration Card?',
    hi: 'क्या आपके पास बीपीएल (BPL) या अंत्योदय राशन कार्ड है?',
    te: 'మీ వద్ద BPL / తెల్ల రేషన్ కార్డు ఉందా?',
    quickOptions: [
      { label: 'Yes (BPL)', patch: { isBPL: true } },
      { label: 'No', patch: { isBPL: false } },
    ],
  },
  areaType: {
    field: 'areaType',
    en: 'Do you live in a Rural village or an Urban town/city?',
    hi: 'क्या आप ग्रामीण (गाँव) क्षेत्र में रहते हैं या शहरी क्षेत्र में?',
    te: 'మీరు గ్రామీణ ప్రాంతంలో ఉంటారా లేక పట్టణ ప్రాంతంలో ఉంటారా?',
    quickOptions: [
      { label: 'Rural (Village)', patch: { areaType: 'rural' } },
      { label: 'Urban (City)', patch: { areaType: 'urban' } },
    ],
  },
  state: {
    field: 'state',
    en: 'Which State do you live in?',
    hi: 'आप किस राज्य में रहते हैं?',
    te: 'మీరు ఏ రాష్ట్రంలో నివసిస్తున్నారు?',
    quickOptions: [
      { label: 'Telangana', patch: { state: 'Telangana' } },
      { label: 'Andhra Pradesh', patch: { state: 'Andhra Pradesh' } },
      { label: 'Uttar Pradesh', patch: { state: 'Uttar Pradesh' } },
    ],
  },
  occupation: {
    field: 'occupation',
    en: 'What is your primary occupation?',
    hi: 'आपका मुख्य व्यवसाय क्या है?',
    te: 'మీ ప్రధాన వృత్తి ఏమిటి?',
    quickOptions: [
      { label: 'Farmer', patch: { occupation: 'farmer' } },
      { label: 'Student', patch: { occupation: 'student' } },
      { label: 'Daily Wage', patch: { occupation: 'daily_wage' } },
      { label: 'Self-Employed / Vendor', patch: { occupation: 'self_employed' } },
    ],
  },
  age: {
    field: 'age',
    en: 'What is your age in years?',
    hi: 'आपकी उम्र कितने वर्ष है?',
    te: 'మీ వయస్సు ఎంత?',
    quickOptions: [
      { label: '22 yrs', patch: { age: 22 } },
      { label: '45 yrs', patch: { age: 45 } },
      { label: '66 yrs', patch: { age: 66 } },
    ],
  },
  gender: {
    field: 'gender',
    en: 'What is your gender?',
    hi: 'आपका लिंग क्या है?',
    te: 'మీ లింగం ఏమిటి?',
    quickOptions: [
      { label: 'Female', patch: { gender: 'female' } },
      { label: 'Male', patch: { gender: 'male' } },
    ],
  },
  ownsLandHectares: {
    field: 'ownsLandHectares',
    en: 'Do you own agricultural land (how many acres/hectares)?',
    hi: 'क्या आपके नाम पर खेती की जमीन है?',
    te: 'మీ పేరు మీద వ్యవసాయ భూమి ఉందా?',
    quickOptions: [
      { label: '2 Acres (0.81 ha)', patch: { ownsLandHectares: 0.81 } },
      { label: 'No Land', patch: { ownsLandHectares: 0 } },
    ],
  },
  category: {
    field: 'category',
    en: 'Which social category applies to you (for scholarships)?',
    hi: 'आप किस श्रेणी (SC/ST/OBC/EWS/General) में आते हैं?',
    te: 'మీ సామాజిక వర్గం ఏమిటి?',
    quickOptions: [
      { label: 'SC', patch: { category: 'SC' } },
      { label: 'ST', patch: { category: 'ST' } },
      { label: 'OBC', patch: { category: 'OBC' } },
      { label: 'EWS', patch: { category: 'EWS' } },
      { label: 'General', patch: { category: 'General' } },
    ],
  },
};

function isMissing(val) {
  return val === undefined || val === null || val === '';
}

function evaluateRuleClause(rule, profile) {
  const actual = profile[rule.field];
  if (isMissing(actual)) {
    return 'MISSING';
  }

  switch (rule.operator) {
    case 'eq':
      return String(actual).toLowerCase() === String(rule.value).toLowerCase() ? 'PASS' : 'FAIL';
    case 'in':
      return Array.isArray(rule.value) &&
        rule.value.map((v) => String(v).toLowerCase()).includes(String(actual).toLowerCase())
        ? 'PASS'
        : 'FAIL';
    case 'gte':
      return Number(actual) >= Number(rule.value) ? 'PASS' : 'FAIL';
    case 'lte':
      return Number(actual) <= Number(rule.value) ? 'PASS' : 'FAIL';
    case 'gt':
      return Number(actual) > Number(rule.value) ? 'PASS' : 'FAIL';
    case 'lt':
      return Number(actual) < Number(rule.value) ? 'PASS' : 'FAIL';
    case 'boolTrue':
      return actual === true ? 'PASS' : 'FAIL';
    default:
      return 'MISSING';
  }
}

export function evaluateSingleScheme(scheme, profile = {}) {
  const audit = [];
  const standaloneStatuses = [];
  const orGroups = new Map();
  const missingFieldsSet = new Set();

  for (const rule of scheme.rules || []) {
    const status = evaluateRuleClause(rule, profile);
    const entry = {
      id: rule.id,
      label: rule.label,
      field: rule.field,
      operator: rule.operator,
      expected: rule.value,
      actual: isMissing(profile[rule.field]) ? null : profile[rule.field],
      status,
      orGroup: rule.orGroup || null,
    };
    audit.push(entry);

    if (rule.orGroup) {
      if (!orGroups.has(rule.orGroup)) orGroups.set(rule.orGroup, []);
      orGroups.get(rule.orGroup).push(entry);
    } else {
      standaloneStatuses.push(status);
      if (status === 'MISSING') missingFieldsSet.add(rule.field);
    }
  }

  const groupStatuses = [];
  for (const [, entries] of orGroups.entries()) {
    if (entries.some((e) => e.status === 'PASS')) {
      groupStatuses.push('PASS');
    } else if (entries.some((e) => e.status === 'MISSING')) {
      groupStatuses.push('MISSING');
      for (const e of entries) {
        if (e.status === 'MISSING') missingFieldsSet.add(e.field);
      }
    } else {
      groupStatuses.push('FAIL');
    }
  }

  const unitStatuses = [...standaloneStatuses, ...groupStatuses];
  const totalUnits = unitStatuses.length;
  const passedUnits = unitStatuses.filter((s) => s === 'PASS').length;
  const failedUnits = unitStatuses.filter((s) => s === 'FAIL').length;

  let status = 'insufficient_information';
  if (failedUnits > 0) {
    status = 'potentially_ineligible';
  } else if (passedUnits === totalUnits) {
    status = 'potentially_eligible';
  }

  const confidence =
    status === 'potentially_eligible'
      ? 100
      : status === 'potentially_ineligible'
        ? 0
        : totalUnits > 0
          ? Math.round((passedUnits / totalUnits) * 100)
          : 0;

  return {
    schemeId: scheme.id,
    scheme,
    status,
    matchedRulesCount: passedUnits,
    totalRulesCount: totalUnits,
    confidence,
    audit,
    missingFields: Array.from(missingFieldsSet),
  };
}

export function evaluateSchemes(profile = {}) {
  const schemes = getAllSchemes();
  const results = schemes.map((scheme) => evaluateSingleScheme(scheme, profile));

  const order = {
    potentially_eligible: 0,
    insufficient_information: 1,
    potentially_ineligible: 2,
  };

  results.sort((a, b) => {
    if (order[a.status] !== order[b.status]) return order[a.status] - order[b.status];
    return b.confidence - a.confidence;
  });

  const eligible = results.filter((r) => r.status === 'potentially_eligible');
  const insufficient = results.filter((r) => r.status === 'insufficient_information');
  const ineligible = results.filter((r) => r.status === 'potentially_ineligible');

  const fieldImpact = new Map();
  for (const item of insufficient) {
    for (const field of item.missingFields) {
      fieldImpact.set(field, (fieldImpact.get(field) || 0) + 1);
    }
  }

  const recommendedNextQuestions = Array.from(fieldImpact.entries())
    .sort((a, b) => b[1] - a[1])
    .filter(([field]) => Boolean(QUESTION_BANK[field]))
    .slice(0, 3)
    .map(([field, unlocksCount]) => ({
      ...QUESTION_BANK[field],
      unlocksSchemesCount: unlocksCount,
    }));

  return {
    summary: {
      totalSchemes: schemes.length,
      eligibleCount: eligible.length,
      insufficientCount: insufficient.length,
      ineligibleCount: ineligible.length,
      verifiedDate: '2026-03-01',
    },
    eligible,
    insufficient,
    ineligible,
    results,
    recommendedNextQuestions,
  };
}

export function mergeProfiles(existing = {}, extracted = {}) {
  const merged = { ...(existing || {}) };
  if (!extracted || typeof extracted !== 'object') return merged;

  for (const [key, val] of Object.entries(extracted)) {
    if (val !== undefined && val !== null && val !== '') {
      merged[key] = val;
    }
  }
  return merged;
}
