import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { GymSettings, Member, MembershipRecord, PaymentRecord } from '../types/gym';
import { formatDisplayDate } from './format';

function pdfMoney(amount: number, symbol: string): string {
  const safeSymbol = symbol === '₹' ? 'Rs. ' : `${symbol} `;
  const num = Number.isFinite(amount) ? amount : 0;
  return `${safeSymbol}${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
}

export function exportPaymentReceiptPDF(payment: PaymentRecord, settings: GymSettings): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a5' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header band
  doc.setFillColor(11, 11, 13);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setFillColor(255, 82, 27);
  doc.rect(0, 84, pageWidth, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(settings.gymName.toUpperCase(), 28, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(200, 200, 210);
  doc.text(settings.address, 28, 54, { maxWidth: pageWidth - 150 });
  doc.text(`${settings.phone}  |  ${settings.email}`, 28, 70);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(255, 82, 27);
  doc.text('PAYMENT RECEIPT', pageWidth - 28, 38, { align: 'right' });
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text(payment.receiptNo, pageWidth - 28, 54, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(formatDisplayDate(payment.paymentDate), pageWidth - 28, 70, { align: 'right' });

  // Member summary
  let y = 118;
  doc.setTextColor(20, 20, 24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Received From', 28, y);
  doc.text('Payment Details', pageWidth / 2 + 12, y);

  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(55, 55, 65);
  doc.text(payment.memberName, 28, y);
  doc.text(`Method: ${payment.method}`, pageWidth / 2 + 12, y);

  y += 14;
  doc.text(`Member ID: ${payment.memberCode}`, 28, y);
  doc.text(`Status: ${payment.status.toUpperCase()}`, pageWidth / 2 + 12, y);

  if (payment.transactionId) {
    y += 14;
    doc.text(`Txn Ref: ${payment.transactionId}`, pageWidth / 2 + 12, y);
  }

  // Table
  autoTable(doc, {
    startY: y + 24,
    margin: { left: 28, right: 28 },
    headStyles: { fillColor: [25, 25, 30], textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 9.5, textColor: [30, 30, 36] },
    head: [['Description', 'Plan Fee', 'Paid Now', 'Balance Due']],
    body: [
      [
        `${payment.planName} Membership`,
        pdfMoney(payment.totalAmount, settings.currencySymbol),
        pdfMoney(payment.amountPaid, settings.currencySymbol),
        pdfMoney(payment.pendingAfter, settings.currencySymbol),
      ],
    ],
  });

  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 280;

  // Highlight paid box
  doc.setFillColor(246, 246, 248);
  doc.roundedRect(28, finalY + 18, pageWidth - 56, 42, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(25, 25, 30);
  doc.text('Amount Paid', 42, finalY + 43);
  doc.setFontSize(13);
  doc.setTextColor(224, 62, 13);
  doc.text(pdfMoney(payment.amountPaid, settings.currencySymbol), pageWidth - 42, finalY + 43, {
    align: 'right',
  });

  // Verification / notes
  let noteY = finalY + 86;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(95, 95, 108);
  if (payment.notes) {
    doc.text(`Notes: ${payment.notes}`, 28, noteY, { maxWidth: pageWidth - 56 });
    noteY += 18;
  }
  doc.text(`Recorded by: ${payment.recordedBy}`, 28, noteY);
  if (settings.gstNumber) {
    doc.text(`GSTIN: ${settings.gstNumber}`, pageWidth - 28, noteY, { align: 'right' });
  }

  noteY += 28;
  doc.setDrawColor(210, 210, 220);
  doc.line(28, noteY, pageWidth - 28, noteY);
  doc.setFontSize(8);
  doc.setTextColor(120, 120, 132);
  doc.text(settings.receiptFooter || 'Thank you for training with REEMA GYM.', pageWidth / 2, noteY + 16, {
    align: 'center',
    maxWidth: pageWidth - 56,
  });

  doc.save(`${payment.receiptNo}-${payment.memberCode}.pdf`);
}

export function exportMemberProfilePDF(
  member: Member,
  history: MembershipRecord[],
  settings: GymSettings
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(11, 11, 13);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setFillColor(255, 82, 27);
  doc.rect(0, 84, pageWidth, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(settings.gymName.toUpperCase(), 36, 40);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(200, 200, 212);
  doc.text('Member Profile Sheet', 36, 60);

  doc.setTextColor(255, 82, 27);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(member.memberCode, pageWidth - 36, 40, { align: 'right' });
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`Status: ${member.status.toUpperCase()}`, pageWidth - 36, 60, { align: 'right' });

  autoTable(doc, {
    startY: 114,
    margin: { left: 36, right: 36 },
    headStyles: { fillColor: [24, 24, 30], textColor: [255, 255, 255] },
    head: [['Field', 'Value', 'Field', 'Value']],
    body: [
      ['Full Name', member.fullName, 'Gender', member.gender],
      ['Phone', member.phone, 'Date of Birth', formatDisplayDate(member.dateOfBirth)],
      ['Email', member.email, 'Joining Date', formatDisplayDate(member.joiningDate)],
      ['Plan', member.planName, 'Expiry Date', formatDisplayDate(member.membershipExpiryDate)],
      ['Start Date', formatDisplayDate(member.membershipStartDate), 'Emergency Contact', member.emergencyContact],
      [
        'Paid Amount',
        pdfMoney(member.paidAmount, settings.currencySymbol),
        'Pending Balance',
        pdfMoney(member.pendingAmount, settings.currencySymbol),
      ],
      ['Address', member.address, 'Medical Notes', member.medicalNotes || 'None reported'],
    ],
  });

  const histY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 320;
  doc.setTextColor(20, 20, 24);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Membership History', 36, histY + 32);

  autoTable(doc, {
    startY: histY + 44,
    margin: { left: 36, right: 36 },
    headStyles: { fillColor: [255, 82, 27], textColor: [255, 255, 255] },
    head: [['Type', 'Plan', 'Start Date', 'Expiry Date', 'Fee', 'Paid']],
    body:
      history.length > 0
        ? history.map((h) => [
            h.type.toUpperCase(),
            h.planName,
            formatDisplayDate(h.startDate),
            formatDisplayDate(h.expiryDate),
            pdfMoney(h.amount, settings.currencySymbol),
            pdfMoney(h.paidAmount, settings.currencySymbol),
          ])
        : [['—', 'No history records found', '—', '—', '—', '—']],
  });

  doc.save(`member-${member.memberCode}.pdf`);
}

export function exportReportPDF(
  title: string,
  subtitle: string,
  columns: string[],
  rows: (string | number)[][],
  settings: GymSettings,
  summaryLine?: string
): void {
  const doc = new jsPDF({ orientation: columns.length > 6 ? 'landscape' : 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(11, 11, 13);
  doc.rect(0, 0, pageWidth, 74, 'F');
  doc.setFillColor(255, 82, 27);
  doc.rect(0, 70, pageWidth, 4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(`${settings.gymName.toUpperCase()} — ${title}`, 32, 34);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(200, 200, 210);
  doc.text(subtitle, 32, 52);

  if (summaryLine) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(30, 30, 38);
    doc.text(summaryLine, 32, 98);
  }

  autoTable(doc, {
    startY: summaryLine ? 112 : 94,
    margin: { left: 32, right: 32 },
    headStyles: { fillColor: [24, 24, 30], textColor: [255, 255, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 30, 36] },
    alternateRowStyles: { fillColor: [247, 247, 249] },
    head: [columns],
    body: rows.length > 0 ? rows : [columns.map((_, i) => (i === 0 ? 'No matching records' : '—'))],
  });

  const safeName = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`${safeName}-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function exportReportExcel(
  sheetName: string,
  columns: string[],
  rows: (string | number)[][],
  fileNameBase: string
): void {
  const worksheet = XLSX.utils.aoa_to_sheet([columns, ...rows]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName.slice(0, 30));
  const safeName = fileNameBase.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  XLSX.writeFile(workbook, `${safeName}-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function downloadJSONFile(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
