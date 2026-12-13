import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllSchemes, searchSchemes, getSchemeById } from '../engine/retrievalEngine.js';
import { evaluateSchemes, evaluateSingleScheme, mergeProfiles } from '../engine/eligibilityEngine.js';
import { routeComplaint } from '../engine/complaintRouter.js';
import { parseFallbackInput, buildGroundedReply } from '../engine/fallbackParser.js';
import { hashPassword, verifyPassword, signToken, verifyToken } from '../services/authService.js';

test('Knowledge base has verified schemes with sources and verification dates', () => {
  const schemes = getAllSchemes();
  assert.ok(schemes.length >= 18, `Expected >= 18 schemes, got ${schemes.length}`);
  for (const s of schemes) {
    assert.ok(s.officialPortal.startsWith('https://'), `${s.id} must have official https portal`);
    assert.ok(s.lastVerifiedDate, `${s.id} must have lastVerifiedDate`);
    assert.ok(Array.isArray(s.documentsRequired) && s.documentsRequired.length >= 2);
    assert.ok(Array.isArray(s.applicationSteps) && s.applicationSteps.length >= 3);
    assert.ok(Array.isArray(s.fieldExplanations));
  }
});

test('Demo Scenario 1: Telugu farmer query in Telangana parses and matches verified schemes', () => {
  const teluguPrompt =
    'నాకు 45 సంవత్సరాలు, నేను తెలంగాణ గ్రామీణ రైతును, 2 ఎకరాల భూమి ఉంది, వార్షిక ఆదాయం 80,000 రూపాయలు. నాకు ఏ ప్రభుత్వ పథకాలు వర్తిస్తాయి?';
  const parsed = parseFallbackInput({ text: teluguPrompt });

  assert.equal(parsed.detectedLanguage, 'te-IN');
  assert.equal(parsed.intent, 'scheme_discovery');
  assert.equal(parsed.extractedProfile.age, 45);
  assert.equal(parsed.extractedProfile.state, 'Telangana');
  assert.equal(parsed.extractedProfile.areaType, 'rural');
  assert.equal(parsed.extractedProfile.occupation, 'farmer');
  assert.equal(parsed.extractedProfile.annualIncomeINR, 80000);
  assert.ok(parsed.extractedProfile.ownsLandHectares > 0.7);

  const evalRes = evaluateSchemes(parsed.extractedProfile);
  const eligibleIds = new Set(evalRes.eligible.map((r) => r.schemeId));
  const ineligibleIds = new Set(evalRes.ineligible.map((r) => r.schemeId));

  assert.ok(eligibleIds.has('pm-kisan'));
  assert.ok(eligibleIds.has('rythu-bharosa-ts'));
  assert.ok(eligibleIds.has('ayushman-bharat'));
  assert.ok(eligibleIds.has('pmay-g'));
  assert.ok(eligibleIds.has('nfsa-ration'));
  assert.ok(eligibleIds.has('mgnrega'));
  assert.ok(ineligibleIds.has('pmay-u'));
  assert.ok(ineligibleIds.has('ignoaps'));

  const reply = buildGroundedReply({
    language: 'te-IN',
    intent: 'scheme_discovery',
    evaluation: evalRes,
  });
  assert.ok(reply.includes('పథకాలకు') || reply.includes('అర్హులు'));
});

test('Demo Scenario 2a: BPL Widow Senior qualifies for IGNOAPS, IGNWPS, Ayushman, Ration & Ujjwala', () => {
  const evalRes = evaluateSchemes({
    age: 66,
    gender: 'female',
    maritalStatus: 'widow',
    isBPL: true,
    state: 'Uttar Pradesh',
  });
  const eligibleIds = new Set(evalRes.eligible.map((r) => r.schemeId));

  assert.ok(eligibleIds.has('ignoaps'));
  assert.ok(eligibleIds.has('ignwps'));
  assert.ok(eligibleIds.has('ayushman-bharat'));
  assert.ok(eligibleIds.has('nfsa-ration'));
  assert.ok(eligibleIds.has('pm-ujjwala'));
});

test('Demo Scenario 2b: Universal Ayushman 70+ rule applies even with higher income & non-BPL', () => {
  const evalRes = evaluateSchemes({
    age: 72,
    annualIncomeINR: 500000,
    isBPL: false,
    state: 'Maharashtra',
  });
  const eligibleIds = new Set(evalRes.eligible.map((r) => r.schemeId));
  const ineligibleIds = new Set(evalRes.ineligible.map((r) => r.schemeId));

  assert.ok(eligibleIds.has('ayushman-bharat'));
  assert.ok(ineligibleIds.has('ignoaps'));
  assert.ok(ineligibleIds.has('nfsa-ration'));
});

test('Demo Scenario 2c: SC Student vs General Student scholarship rules', () => {
  const scStudent = evaluateSchemes({
    age: 20,
    occupation: 'student',
    category: 'SC',
    annualIncomeINR: 180000,
  });
  const scEligible = new Set(scStudent.eligible.map((r) => r.schemeId));
  assert.ok(scEligible.has('nsp-post-matric'));
  assert.ok(scEligible.has('central-sector-scholarship'));

  const genStudent = evaluateSchemes({
    age: 20,
    occupation: 'student',
    category: 'General',
    annualIncomeINR: 180000,
  });
  const genEligible = new Set(genStudent.eligible.map((r) => r.schemeId));
  const genIneligible = new Set(genStudent.ineligible.map((r) => r.schemeId));
  assert.ok(genEligible.has('central-sector-scholarship'));
  assert.ok(genIneligible.has('nsp-post-matric'));
});

test('Demo Scenario 2d: Partial profile returns insufficient_information and next questions', () => {
  const partial = evaluateSchemes({ age: 65 });
  const oldAge = partial.results.find((r) => r.schemeId === 'ignoaps');

  assert.equal(oldAge.status, 'insufficient_information');
  assert.ok(oldAge.missingFields.includes('isBPL') || oldAge.missingFields.includes('annualIncomeINR'));
  assert.ok(partial.recommendedNextQuestions.length >= 1);
  assert.ok(partial.recommendedNextQuestions[0].te && partial.recommendedNextQuestions[0].hi);
});

test('Demo Scenario 3: Multilingual scheme search & document checklist retrieval', () => {
  const teHits = searchSchemes({ q: 'రైతు', state: 'Telangana' });
  assert.ok(teHits.some((h) => h.scheme.id === 'pm-kisan'));
  assert.ok(teHits.some((h) => h.scheme.id === 'rythu-bharosa-ts'));

  const hiHits = searchSchemes({ q: 'किसान', state: 'Uttar Pradesh' });
  assert.ok(hiHits.some((h) => h.scheme.id === 'pm-kisan'));
  assert.ok(!hiHits.some((h) => h.scheme.id === 'rythu-bharosa-ts'));

  const pmKisan = getSchemeById('pm-kisan');
  assert.ok(pmKisan.documentsRequired.length >= 3);
  assert.ok(pmKisan.fieldExplanations.length >= 3);
});

test('Demo Scenario 4: Multilingual complaint routing & readiness scoring', () => {
  const waterComplaint = routeComplaint({
    issueSummary: 'Ward 14 mein 5 din se peene ka paani nahi aa raha hai, pipeline leak hai',
    location: 'Ward 14, Warangal',
    duration: '5 days',
    complainantName: 'Ramesh',
  });
  assert.equal(waterComplaint.category, 'water_supply');
  assert.equal(waterComplaint.readinessScore, 100);
  assert.ok(waterComplaint.formalPetition.includes('Ward 14, Warangal'));
  assert.ok(waterComplaint.submissionNotice.toLowerCase().includes('never fabricates'));

  const teluguComplaint = routeComplaint({
    issueSummary: 'మా గ్రామంలో 4 రోజులుగా కరెంటు లేదు, ట్రాన్స్‌ఫార్మర్ కాలిపోయింది',
    location: 'Nalgonda',
    duration: '4 days',
  });
  assert.equal(teluguComplaint.category, 'electricity');
  assert.equal(teluguComplaint.department.slaDays, 3);
  assert.equal(teluguComplaint.readinessScore, 85);

  const sparseComplaint = routeComplaint({ issueSummary: 'Streetlight broken' });
  assert.equal(sparseComplaint.category, 'roads_sanitation');
  assert.ok(sparseComplaint.readinessScore < 60);
  assert.ok(sparseComplaint.suggestions.length >= 2);
});

test('mergeProfiles preserves existing values without overwriting with null', () => {
  const merged = mergeProfiles(
    { age: 45, state: 'Telangana', occupation: 'farmer' },
    { age: null, annualIncomeINR: 80000, areaType: 'rural' }
  );
  assert.equal(merged.age, 45);
  assert.equal(merged.state, 'Telangana');
  assert.equal(merged.annualIncomeINR, 80000);
  assert.equal(merged.areaType, 'rural');
});

test('AuthService hashes/verifies passwords and signs/verifies session tokens', () => {
  const hash = hashPassword('citizen123');
  assert.ok(verifyPassword('citizen123', hash));
  assert.equal(verifyPassword('wrongpass', hash), false);

  const token = signToken({ id: 'usr-1', email: 'test@example.com', name: 'Test Citizen' });
  const payload = verifyToken(token);
  assert.equal(payload.sub, 'usr-1');
  assert.equal(payload.email, 'test@example.com');
  assert.equal(verifyToken(`${token}tampered`), null);
});
