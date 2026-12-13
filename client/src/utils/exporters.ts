import { jsPDF } from 'jspdf';
import type { AuditRuleEntry, ComplaintDraftResult, Scheme } from '../types';

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportApplicationTXT(
  scheme: Scheme,
  formData: Record<string, string>,
  checkedDocs: string[],
  audit: AuditRuleEntry[]
) {
  const lines = [
    `JANSAHAYAK AI — SCHEME APPLICATION DRAFT (FOR REVIEW & OFFICIAL SUBMISSION)`,
    `========================================================================`,
    `Scheme: ${scheme.name}`,
    `Ministry: ${scheme.ministry}`,
    `Official Portal: ${scheme.officialPortal}`,
    `Last Verified Date: ${scheme.lastVerifiedDate}`,
    `Generated On: ${new Date().toISOString().slice(0, 10)}`,
    ``,
    `--- APPLICANT DRAFT DETAILS ---`,
    ...Object.entries(formData).map(([k, v]) => `${k}: ${v || '[Not provided]'}`),
    ``,
    `--- RULE-BASED ELIGIBILITY CHECK ---`,
    ...(audit.length > 0
      ? audit.map((r) => `[${r.status}] ${r.label} (Provided: ${r.actual ?? 'Missing'})`)
      : ['No eligibility rules evaluated yet.']),
    ``,
    `--- DOCUMENT CHECKLIST ---`,
    ...scheme.documentsRequired.map(
      (d) => `[${checkedDocs.includes(d.name) ? 'X' : ' '}] ${d.name} — ${d.purpose}`
    ),
    ``,
    `DISCLAIMER: This is a citizen-reviewed draft prepared by JanSahayak AI. Please submit through ${scheme.officialPortal} or your nearest CSC / Panchayat office.`,
  ];

  downloadTextFile(`${scheme.id}-application-draft.txt`, lines.join('\n'));
}

export function exportApplicationPDF(
  scheme: Scheme,
  formData: Record<string, string>,
  checkedDocs: string[],
  audit: AuditRuleEntry[]
) {
  const doc = new jsPDF();
  let y = 16;

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text('JanSahayak AI — Application Preparation Draft', 14, 13);
  doc.setFontSize(9.5);
  doc.setTextColor(196, 181, 253);
  doc.text(`${scheme.name} (${scheme.benefitAmount})`, 14, 21);
  doc.text(`Official Portal: ${scheme.officialPortal} | Verified: ${scheme.lastVerifiedDate}`, 14, 26);

  y = 40;
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(11);
  doc.text('1. Applicant Draft Details (Review Before Official Submission)', 14, y);
  y += 7;
  doc.setFontSize(9.5);

  for (const [k, v] of Object.entries(formData)) {
    if (y > 270) {
      doc.addPage();
      y = 18;
    }
    doc.text(`${k}: ${v || '__________________________'}`, 16, y);
    y += 6;
  }

  y += 4;
  doc.setFontSize(11);
  doc.text('2. Document Readiness Checklist', 14, y);
  y += 7;
  doc.setFontSize(9.5);
  for (const d of scheme.documentsRequired) {
    if (y > 270) {
      doc.addPage();
      y = 18;
    }
    const mark = checkedDocs.includes(d.name) ? '[READY]' : '[PENDING]';
    const wrapped = doc.splitTextToSize(`${mark} ${d.name} (${d.purpose})`, 178);
    doc.text(wrapped, 16, y);
    y += wrapped.length * 5.2;
  }

  if (audit.length > 0) {
    y += 4;
    if (y > 250) {
      doc.addPage();
      y = 18;
    }
    doc.setFontSize(11);
    doc.text('3. Transparent Eligibility Rule Audit', 14, y);
    y += 7;
    doc.setFontSize(9);
    for (const r of audit) {
      if (y > 275) {
        doc.addPage();
        y = 18;
      }
      const wrapped = doc.splitTextToSize(`[${r.status}] ${r.label}`, 178);
      doc.text(wrapped, 16, y);
      y += wrapped.length * 5;
    }
  }

  y += 6;
  if (y > 268) {
    doc.addPage();
    y = 18;
  }
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Disclaimer: Draft prepared by JanSahayak AI. Not an official government submission. Submit via ${scheme.officialPortal}.`,
    14,
    y,
    { maxWidth: 180 }
  );

  doc.save(`${scheme.id}-application-draft.pdf`);
}

export function exportComplaintTXT(complaint: ComplaintDraftResult, editedDraftText: string) {
  const lines = [
    `JANSAHAYAK AI — STRUCTURED PUBLIC GRIEVANCE DRAFT`,
    `================================================`,
    `Target Department: ${complaint.department.departmentName}`,
    `Portal: ${complaint.department.officialPortal} | Helpline: ${complaint.department.helpline}`,
    `Citizen Charter SLA: ${complaint.department.slaDays} Days`,
    `Escalation Authority: ${complaint.department.escalationAuthority}`,
    `Readiness Score: ${complaint.readinessScore}/100`,
    ``,
    editedDraftText,
  ];
  downloadTextFile(`complaint-draft-${complaint.category}.txt`, lines.join('\n'));
}

export function exportComplaintPDF(complaint: ComplaintDraftResult, editedDraftText: string) {
  const doc = new jsPDF();
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text('JanSahayak AI — Structured Civic Complaint Draft', 14, 13);
  doc.setFontSize(9.5);
  doc.setTextColor(52, 211, 153);
  doc.text(`Department: ${complaint.department.departmentName}`, 14, 21);
  doc.text(
    `Portal: ${complaint.department.officialPortal} | Helpline: ${complaint.department.helpline} | SLA: ${complaint.department.slaDays} days`,
    14,
    27
  );

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  const lines = doc.splitTextToSize(editedDraftText, 180);
  let y = 42;
  for (const line of lines) {
    if (y > 276) {
      doc.addPage();
      y = 18;
    }
    doc.text(line, 14, y);
    y += 5.5;
  }

  doc.save(`complaint-draft-${complaint.category}.pdf`);
}
