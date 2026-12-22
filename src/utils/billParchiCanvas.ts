import { UserProfile } from '../types';
import { formatDDMMYYYY, getTodayDateStr } from './dailySchedule';

export interface BillParchiRow {
  customerName: string;
  serialNumber: string;
  description: string;
  suitCount: number;
  ratePerSuit: number;
  rowTotal: number;
  advance: number;
  balance: number;
}

export interface BillParchiData {
  appBrand: string;
  shopName: string;
  shopAddress: string;
  tailorContact: string;
  billNumber: string;
  billDate: string;
  billToName: string;
  billToPhone: string;
  notes: string;
  rows: BillParchiRow[];
  totalSuits: number;
  grandTotal: number;
  totalAdvance: number;
  netBalance: number;
}

export function buildBillParchiData(
  profile: UserProfile,
  billNumber: string,
  billDate: string,
  billToName: string,
  billToPhone: string,
  notes: string,
  rawRows: {
    customerName: string;
    serialNumber: string;
    description: string;
    suitCount: number;
    ratePerSuit: number;
    advance: number;
  }[],
): BillParchiData {
  const resolvedShopName =
    profile.shopSubName?.trim() ||
    (profile.shopName && profile.shopName !== 'Expert Tailor NoteBook'
      ? profile.shopName.trim()
      : '');
  const resolvedShopAddress = profile.shopAddress?.trim() || '';
  const tailorLine = [profile.displayName, profile.phone].filter(Boolean).join(': ');

  const rows: BillParchiRow[] = rawRows
    .filter(
      (r) =>
        r.customerName.trim() ||
        r.description.trim() ||
        r.ratePerSuit > 0 ||
        r.advance > 0,
    )
    .map((r, idx) => {
      const suitCount = Math.max(0, Math.floor(Number(r.suitCount) || 0));
      const ratePerSuit = Math.max(0, Number(r.ratePerSuit) || 0);
      const rowTotal = suitCount * ratePerSuit;
      const advance = Math.max(0, Number(r.advance) || 0);
      const balance = Math.max(0, rowTotal - advance);
      return {
        customerName: r.customerName.trim() || `کسٹمر ${idx + 1}`,
        serialNumber: r.serialNumber.trim(),
        description: r.description.trim(),
        suitCount,
        ratePerSuit,
        rowTotal,
        advance,
        balance,
      };
    });

  const safeRows =
    rows.length > 0
      ? rows
      : [
          {
            customerName: 'کسٹمر 1',
            serialNumber: '',
            description: '',
            suitCount: 0,
            ratePerSuit: 0,
            rowTotal: 0,
            advance: 0,
            balance: 0,
          },
        ];

  const totalSuits = safeRows.reduce((s, r) => s + r.suitCount, 0);
  const grandTotal = safeRows.reduce((s, r) => s + r.rowTotal, 0);
  const totalAdvance = safeRows.reduce((s, r) => s + r.advance, 0);
  const netBalance = Math.max(0, grandTotal - totalAdvance);

  return {
    appBrand: 'Expert Tailor NoteBook',
    shopName: resolvedShopName,
    shopAddress: resolvedShopAddress,
    tailorContact: tailorLine,
    billNumber: billNumber.trim() || 'BILL-01',
    billDate: formatDDMMYYYY(billDate.trim() || getTodayDateStr()),
    billToName: billToName.trim(),
    billToPhone: billToPhone.trim(),
    notes: notes.trim(),
    rows: safeRows,
    totalSuits,
    grandTotal,
    totalAdvance,
    netBalance,
  };
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [''];
}

export async function renderBillParchiPngBlob(data: BillParchiData): Promise<Blob> {
  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // continue with available fonts
    }
  }

  const width = 900;
  const pad = 28;
  const innerW = width - pad * 2;
  const hasBillTo = Boolean(data.billToName || data.billToPhone);
  const rowH = 84;
  const headerBlockH = hasBillTo ? 324 : 278;
  const tableHeaderH = 48;
  const tableBodyH = data.rows.length * rowH;

  const mCanvas = document.createElement('canvas');
  const mCtx = mCanvas.getContext('2d')!;
  mCtx.font = '18px "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif';
  const noteLines = data.notes
    ? wrapTextLines(mCtx, `نوٹ: ${data.notes}`, innerW - 70)
    : [];
  const notesBoxH = noteLines.length > 0 ? noteLines.length * 28 + 26 : 0;

  const totalsBoxH = 110;
  const footerH = 64;
  const minCardHeight = 1300 - pad * 2;
  const contentHeight =
    headerBlockH + tableHeaderH + tableBodyH + notesBoxH + totalsBoxH + footerH + 36;
  const cardHeight = Math.max(minCardHeight, contentHeight);
  const totalHeight = pad * 2 + cardHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d')!;

  const strokeRounded = (x: number, y: number, w: number, h: number, r: number, lw = 2) => {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.stroke();
  };

  const fillRounded = (
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    color: string,
  ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  };

  // White background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, totalHeight);

  const fX = pad;
  const fY = pad;
  strokeRounded(fX, fY, innerW, cardHeight, 20, 2.5);

  // ================= SAME HEADER AS MEASUREMENT PARCHI =================
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(data.appBrand, fX + 18, fY + 26);
  ctx.restore();

  let headY = fY + 58;
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';

  if (data.shopName) {
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 32px "Noto Nastaliq Urdu", "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(data.shopName, width / 2, headY);
    headY += 32;
  }

  if (data.shopAddress) {
    ctx.fillStyle = '#1E293B';
    ctx.font = '600 18px "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(data.shopAddress, width / 2, headY);
    headY += 26;
  }

  if (data.tailorContact) {
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 18px "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif';
    ctx.fillText(data.tailorContact, width / 2, headY);
    headY += 18;
  }

  const ruleY = Math.max(fY + 106, headY);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fX + 18, ruleY);
  ctx.lineTo(fX + innerW - 18, ruleY);
  ctx.moveTo(fX + 18, ruleY + 5);
  ctx.lineTo(fX + innerW - 18, ruleY + 5);
  ctx.stroke();

  fillRounded(width / 2 - 80, ruleY + 13, 160, 28, 8, '#0F172A');
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 16px "Noto Sans Arabic", sans-serif';
  ctx.fillText('ٹیلرز ✓', width / 2, ruleY + 33);

  // ================= STYLISH BILL SECTION BELOW HEADER =================
  const billMetaY = ruleY + 62;
  fillRounded(fX + 18, billMetaY, innerW - 36, 46, 12, '#F1F5F9');
  strokeRounded(fX + 18, billMetaY, innerW - 36, 46, 12, 1.5);

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 18px "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`بل نمبر: ${data.billNumber}`, fX + innerW - 34, billMetaY + 29);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#2E3A78';
  ctx.font = '700 19px "Noto Sans Arabic", sans-serif';
  ctx.fillText('مشترکہ سلائی بل', width / 2, billMetaY + 29);

  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'left';
  ctx.font = '700 17px "JetBrains Mono", "Noto Sans Arabic", monospace';
  ctx.fillText(data.billDate, fX + 34, billMetaY + 29);

  // Bill To Name & Mobile Bar (when filled)
  let tableY = billMetaY + 62;
  if (hasBillTo) {
    const billToY = billMetaY + 56;
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 18px "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`بنام: ${data.billToName || '-'}`, fX + innerW - 28, billToY + 24);
    ctx.textAlign = 'left';
    ctx.font = '700 17px "JetBrains Mono", "Noto Sans Arabic", monospace';
    ctx.fillText(
      `موبائل: ${data.billToPhone || '-'}`,
      fX + 28,
      billToY + 24,
    );
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(fX + 22, billToY + 38);
    ctx.lineTo(fX + innerW - 22, billToY + 38);
    ctx.stroke();
    tableY = billToY + 50;
  }

  // Table Container
  const tableX = fX + 18;
  const tableW = innerW - 36;

  // RTL Columns from Right to Left:
  // [نمبر: 54] [کسٹمر و تفصیل: 334] [سوٹ: 86] [فی سوٹ: 150] [کل رقم: 184] = 808px
  const wNum = 54;
  const wCust = 334;
  const wSuit = 86;
  const wRate = 150;
  const wTotal = tableW - (wNum + wCust + wSuit + wRate);

  const xTotal = tableX;
  const xRate = xTotal + wTotal;
  const xSuit = xRate + wRate;
  const xCust = xSuit + wSuit;
  const xNum = xCust + wCust;

  // Table Header Bar
  fillRounded(tableX, tableY, tableW, tableHeaderH, 12, '#0F172A');
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 17px "Noto Sans Arabic", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('#', xNum + wNum / 2, tableY + 30);
  ctx.fillText('کسٹمر / تفصیل', xCust + wCust / 2, tableY + 30);
  ctx.fillText('سوٹ', xSuit + wSuit / 2, tableY + 30);
  ctx.fillText('فی سوٹ', xRate + wRate / 2, tableY + 30);
  ctx.fillText('کل رقم', xTotal + wTotal / 2, tableY + 30);

  // Table Body Outer Border
  const bodyY = tableY + tableHeaderH + 4;
  strokeRounded(tableX, bodyY, tableW, tableBodyH, 12, 1.8);

  data.rows.forEach((row, idx) => {
    const ry = bodyY + idx * rowH;
    if (idx % 2 === 1) {
      ctx.save();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(tableX + 2, ry + 1, tableW - 4, rowH - 2);
      ctx.restore();
    }
    if (idx > 0) {
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(tableX + 10, ry);
      ctx.lineTo(tableX + tableW - 10, ry);
      ctx.stroke();
    }

    // Index
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.font = '700 18px "JetBrains Mono", monospace';
    ctx.fillText(String(idx + 1), xNum + wNum / 2, ry + 48);

    // Customer Name & Description/Phone
    ctx.textAlign = 'right';
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 19px "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif';
    const nameText = row.serialNumber
      ? `${row.customerName} (#${row.serialNumber})`
      : row.customerName;
    ctx.fillText(nameText.slice(0, 28), xCust + wCust - 12, ry + 34);

    ctx.fillStyle = '#475569';
    ctx.font = '500 15px "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif';
    if (row.description) {
      ctx.fillText(row.description.slice(0, 36), xCust + wCust - 12, ry + 62);
    }

    // Suit count
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(String(row.suitCount), xSuit + wSuit / 2, ry + 48);

    // Per-suit rate
    ctx.fillStyle = '#334155';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(row.ratePerSuit.toLocaleString(), xRate + wRate / 2, ry + 48);

    // Auto Row Total + Advance note if paid
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 21px "JetBrains Mono", monospace';
    ctx.fillText(row.rowTotal.toLocaleString(), xTotal + wTotal / 2, ry + 42);
    if (row.advance > 0) {
      ctx.fillStyle = '#047857';
      ctx.font = '600 13px "Noto Sans Arabic", sans-serif';
      ctx.fillText(
        `ایڈوانس: ${row.advance.toLocaleString()}`,
        xTotal + wTotal / 2,
        ry + 66,
      );
    }
  });

  // Vertical column dividers
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1.2;
  for (const xLine of [xRate, xSuit, xCust, xNum]) {
    ctx.beginPath();
    ctx.moveTo(xLine, bodyY + 4);
    ctx.lineTo(xLine, bodyY + tableBodyH - 4);
    ctx.stroke();
  }

  let curY = bodyY + tableBodyH + 16;

  // Optional Notes Box
  if (noteLines.length > 0) {
    fillRounded(tableX, curY, tableW, notesBoxH - 8, 10, '#F8FAFC');
    strokeRounded(tableX, curY, tableW, notesBoxH - 8, 10, 1.2);
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'right';
    ctx.font = '600 17px "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif';
    let ny = curY + 28;
    for (const ln of noteLines) {
      ctx.fillText(ln, tableX + tableW - 14, ny);
      ny += 28;
    }
    curY += notesBoxH;
  }

  // Stylish Grand Summary Box (anchored neatly at bottom of 4.5x6.5 card)
  const statH = 92;
  const footMargin = 62;
  curY = Math.max(curY, fY + cardHeight - statH - footMargin - 14);
  const sumW = tableW;
  const boxGap = 12;
  const statW = (sumW - boxGap * 3) / 4;
  const stats = [
    { label: 'کل بقایا (میزان)', val: `PKR ${data.netBalance.toLocaleString()}`, dark: true },
    { label: 'کل ایڈوانس', val: data.totalAdvance.toLocaleString(), dark: false },
    { label: 'کل بل', val: data.grandTotal.toLocaleString(), dark: false },
    { label: 'کل سوٹ', val: String(data.totalSuits), dark: false },
  ];

  stats.forEach((st, idx) => {
    const sx = tableX + idx * (statW + boxGap);
    if (st.dark) {
      fillRounded(sx, curY, statW, statH, 12, '#0F172A');
      ctx.fillStyle = '#CBD5E1';
      ctx.textAlign = 'center';
      ctx.font = '600 15px "Noto Sans Arabic", sans-serif';
      ctx.fillText(st.label, sx + statW / 2, curY + 32);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText(st.val, sx + statW / 2, curY + 68);
    } else {
      fillRounded(sx, curY, statW, statH, 12, '#F8FAFC');
      strokeRounded(sx, curY, statW, statH, 12, 1.5);
      ctx.fillStyle = '#475569';
      ctx.textAlign = 'center';
      ctx.font = '600 15px "Noto Sans Arabic", sans-serif';
      ctx.fillText(st.label, sx + statW / 2, curY + 32);
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 22px "JetBrains Mono", monospace';
      ctx.fillText(st.val, sx + statW / 2, curY + 68);
    }
  });

  // Footer Signature & Thank You Line
  const footY = fY + cardHeight - 28;
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'left';
  ctx.font = '600 17px "Noto Sans Arabic", sans-serif';
  ctx.fillText('دستخط: ___________________', tableX, footY);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#334155';
  ctx.font = '600 16px "Noto Sans Arabic", sans-serif';
  ctx.fillText(
    'شکریہ! کپڑے وصول کرتے وقت بل ہمراہ لانا ضروری ہے۔',
    tableX + tableW,
    footY,
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to generate Bill Parchi PNG image.'));
    }, 'image/png');
  });
}

function buildWhatsAppDigits(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) return cleaned.slice(1);
  if (cleaned.startsWith('00')) return cleaned.slice(2);
  return cleaned;
}

export async function downloadBillParchiPng(data: BillParchiData): Promise<void> {
  const blob = await renderBillParchiPngBlob(data);
  const safeNum = data.billNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Bill-${safeNum}.png`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function sendBillParchiViaWhatsApp(
  data: BillParchiData,
): Promise<'shared_native' | 'downloaded_and_opened'> {
  const blob = await renderBillParchiPngBlob(data);
  const safeNum = data.billNumber.replace(/[^a-zA-Z0-9_-]/g, '_');
  const file = new File([blob], `Bill-${safeNum}.png`, { type: 'image/png' });

  if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: `${data.shopName || data.appBrand} — ${data.billNumber}`,
        text: `${data.billNumber} | کل بل: ${data.grandTotal} | بقایا: ${data.netBalance}`,
      });
      return 'shared_native';
    } catch {
      // fallback to download + WhatsApp link
    }
  }

  const url = URL.createObjectURL(blob);
  const dlLink = document.createElement('a');
  dlLink.href = url;
  dlLink.download = `Bill-${safeNum}.png`;
  dlLink.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  if (navigator.clipboard && 'ClipboardItem' in window) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    } catch {
      // ignore
    }
  }

  const digits = buildWhatsAppDigits(data.billToPhone);
  const billToLine = data.billToName ? `بنام: ${data.billToName}\n` : '';
  const customerListText = data.rows
    .map(
      (r, i) =>
        `${i + 1}. ${r.customerName}: ${r.suitCount} × ${r.ratePerSuit} = ${r.rowTotal}`,
    )
    .join('\n');
  const summaryText = encodeURIComponent(
    `*${data.shopName || data.appBrand}*\nBill #${data.billNumber} (${data.billDate})\n${billToLine}${customerListText}\nکل بل: ${data.grandTotal} | ایڈوانس: ${data.totalAdvance} | بقایا: ${data.netBalance}`,
  );
  const waHref = digits
    ? `https://wa.me/${digits}?text=${summaryText}`
    : `https://wa.me/?text=${summaryText}`;

  const waLink = document.createElement('a');
  waLink.href = waHref;
  waLink.target = '_blank';
  waLink.rel = 'noopener noreferrer';
  waLink.click();

  return 'downloaded_and_opened';
}
