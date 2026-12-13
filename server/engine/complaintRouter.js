import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEPARTMENTS = JSON.parse(
  fs.readFileSync(path.resolve(__dirname, '../data/departments.json'), 'utf8')
);

export function getAllDepartments() {
  return DEPARTMENTS;
}

export function routeComplaint(input = {}) {
  const {
    issueSummary = '',
    location = '',
    duration = '',
    complainantName = '',
    category = '',
    urgency = 'normal',
    language = 'en-IN',
  } = input;

  const textLower = `${issueSummary} ${location}`.toLowerCase();

  let matchedDept = null;
  if (category) {
    matchedDept = DEPARTMENTS.find((d) => d.category === category) || null;
  }

  let bestScore = 0;
  if (!matchedDept) {
    for (const dept of DEPARTMENTS) {
      let score = 0;
      for (const kw of dept.keywords) {
        if (textLower.includes(kw.toLowerCase())) {
          score += kw.length > 5 ? 3 : 2;
        }
      }
      if (score > bestScore) {
        bestScore = score;
        matchedDept = dept;
      }
    }
  }

  if (!matchedDept) {
    matchedDept = DEPARTMENTS.find((d) => d.category === 'general_cpgrams') || DEPARTMENTS[0];
  }

  const hasIssue = issueSummary.trim().length >= 8;
  const hasLocation = location.trim().length >= 3;
  const hasDuration = duration.trim().length >= 2;
  const hasName = complainantName.trim().length >= 2;
  const hasDept = Boolean(matchedDept);

  const checklist = [
    { key: 'issue', label: 'Clear issue description', met: hasIssue, points: 25 },
    { key: 'location', label: 'Specific ward / village / district', met: hasLocation, points: 25 },
    { key: 'duration', label: 'Duration or incident timeframe', met: hasDuration, points: 20 },
    { key: 'name', label: 'Complainant name for acknowledgment', met: hasName, points: 15 },
    { key: 'department', label: 'Responsible department matched', met: hasDept, points: 15 },
  ];

  const readinessScore = checklist.reduce((sum, item) => sum + (item.met ? item.points : 0), 0);

  const suggestions = [];
  if (!hasIssue) suggestions.push('Describe the exact public-service issue clearly.');
  if (!hasLocation) suggestions.push('Add your Ward No., Village, Mandal, or District.');
  if (!hasDuration) suggestions.push('Mention since when the issue has persisted (e.g., 5 days / 2 weeks).');
  if (!hasName) suggestions.push('Add your name so officials can address the grievance.');

  const subject = `${matchedDept.title} — ${location.trim() || 'Civic Grievance'}`;
  const todayStr = new Date().toISOString().slice(0, 10);

  const formalPetition = [
    `Date: ${todayStr}`,
    `To,`,
    `The ${matchedDept.nodalOfficer}`,
    `${matchedDept.departmentName}`,
    ``,
    `Subject: Urgent Grievance Regarding ${matchedDept.title}${location ? ` at ${location.trim()}` : ''}`,
    ``,
    `Respected Sir/Madam,`,
    ``,
    `I, ${complainantName.trim() || '[Citizen Name]'}, resident of ${location.trim() || '[Ward / Village / District]'}, wish to bring the following public-service grievance to your immediate attention:`,
    ``,
    `1. Issue Details: ${issueSummary.trim() || '[Describe the issue clearly]'}`,
    `2. Affected Location: ${location.trim() || '[Specify exact street, ward, or village]'}`,
    `3. Duration / Urgency: Persisting for ${duration.trim() || '[Specify duration]'} (Priority: ${urgency.toUpperCase()})`,
    ``,
    `Kindly inspect and resolve this grievance within the standard citizen-charter SLA of ${matchedDept.slaDays} days. If unresolved, this representation may be escalated to ${matchedDept.escalationAuthority}.`,
    ``,
    `Thanking you,`,
    `${complainantName.trim() || '[Citizen Name]'}`,
    `Location: ${location.trim() || '[Address / Ward]'}`,
    ``,
    `---`,
    `Prepared with JanSahayak AI (${language}). Please review and submit directly via ${matchedDept.officialPortal} or Helpline ${matchedDept.helpline}. This draft has NOT been automatically submitted.`,
  ].join('\n');

  return {
    category: matchedDept.category,
    department: matchedDept,
    subject,
    issueSummary: issueSummary.trim(),
    location: location.trim(),
    duration: duration.trim(),
    complainantName: complainantName.trim(),
    urgency,
    readinessScore,
    checklist,
    suggestions,
    formalPetition,
    submissionNotice:
      'Review and confirm before submitting on the official government portal. JanSahayak AI prepares verified drafts and never fabricates official submissions.',
  };
}
