import { TRANSLATIONS } from '../i18n';
import {
  COAT_MEASUREMENT_KEYS,
  COAT_STYLE_GROUPS,
  Customer,
  GarmentCategory,
  LADIES_MEASUREMENT_KEYS,
  LADIES_STYLE_GROUPS,
  MEASUREMENT_KEYS,
  MeasurementUnit,
  Measurements,
  Order,
  PANT_SHIRT_MEASUREMENT_KEYS,
  PANT_SHIRT_STYLE_GROUPS,
  UserProfile,
} from '../types';

export interface ParchiOverrides {
  suitCount?: number;
  totalAmount?: number;
  advancePaid?: number;
  deliveryDate?: string;
  garmentType?: string;
  notes?: string;
}

export interface ParchiData {
  appBrand: string;
  shopName: string;
  shopAddress: string;
  tailorContact: string;
  serial: string;
  receivedDate: string;
  deliveryDate: string;
  customerName: string;
  customerPhone: string;
  unit: MeasurementUnit;
  suitCount: number;
  totalAmount: number;
  advancePaid: number;
  balanceDue: number;
  garmentType: string;
  extraInfo: string;
  orderNotes: string;
  measurements: { label: string; value: string }[];
  stitchingOptions: { label: string; value: string }[];
}

export function getMeasureValue(
  m: Measurements,
  key: Exclude<keyof Measurements, 'shirt'>,
): string {
  const rec = m as unknown as Record<string, string>;
  if (rec[key]?.trim()) return rec[key].trim();
  if (key === 'qameezLength' && rec.qameez?.trim()) return rec.qameez.trim();
  if (key === 'fitting' && rec.waist?.trim()) return rec.waist.trim();
  if (key === 'ghera' && rec.ghara?.trim()) return rec.ghara.trim();
  if (key === 'pancha' && rec.simplePuncha?.trim()) return rec.simplePuncha.trim();
  if (key === 'cuffHeight' && rec.cuffLength?.trim()) return rec.cuffLength.trim();
  return '';
}

function defaultGarmentLabel(cat: GarmentCategory): string {
  if (cat === 'pant_shirt') return 'پینٹ شرٹ';
  if (cat === 'coat') return 'کوٹ';
  if (cat === 'ladies') return 'لیڈیز';
  return 'شلوار قمیض';
}

export function buildParchiData(
  profile: UserProfile,
  customer: Customer,
  order: Order | null,
  overrides?: ParchiOverrides,
): ParchiData {
  const ur = TRANSLATIONS.ur;
  const serial = customer.serialNumber || String(customer.customerNumber);
  const category: GarmentCategory = customer.garmentCategory || 'gents';

  const receivedDate = order?.createdAt?.toDate
    ? order.createdAt.toDate().toLocaleDateString('en-GB').replace(/\//g, '-')
    : customer.createdAt?.toDate
      ? customer.createdAt.toDate().toLocaleDateString('en-GB').replace(/\//g, '-')
      : new Date().toLocaleDateString('en-GB').replace(/\//g, '-');

  const suitCount = Math.max(
    1,
    overrides?.suitCount ?? order?.suitCount ?? 1,
  );
  const totalAmount = Math.max(
    0,
    overrides?.totalAmount ?? order?.totalAmount ?? 0,
  );
  const advancePaid = Math.max(
    0,
    Math.min(totalAmount, overrides?.advancePaid ?? order?.advancePaid ?? 0),
  );
  const balanceDue = Math.max(0, totalAmount - advancePaid);

  const measurements: { label: string; value: string }[] = [];
  if (category === 'gents') {
    for (const key of MEASUREMENT_KEYS) {
      const val = getMeasureValue(customer.measurements, key);
      if (val) {
        measurements.push({
          label: ur.measurements[key],
          value: val,
        });
      }
    }
  } else {
    const keys =
      category === 'pant_shirt'
        ? PANT_SHIRT_MEASUREMENT_KEYS
        : category === 'coat'
          ? COAT_MEASUREMENT_KEYS
          : LADIES_MEASUREMENT_KEYS;
    const extraM = customer.extraMeasurements || {};
    for (const key of keys) {
      const val = (extraM[key] || '').trim();
      if (val) {
        measurements.push({
          label: ur.extraMeasurements[key],
          value: val,
        });
      }
    }
  }

  const stitchingOptions: { label: string; value: string }[] = [];
  if (category === 'gents') {
    const optTrans = ur.options as Record<string, string>;
    const rawOpts: [string, string][] = [
      [ur.customers.typeOfGala, customer.styleOptions.typeOfGala],
      [ur.customers.typeOfGhara, customer.styleOptions.typeOfGhara],
      [ur.customers.typeOfShalwar, customer.styleOptions.typeOfShalwar],
      [ur.customers.button, customer.styleOptions.buttonType],
      [ur.customers.sidePockets, customer.styleOptions.sidePockets],
      [ur.customers.frontPocket, customer.styleOptions.frontPocket],
      [ur.customers.shalwarPocket, customer.styleOptions.shalwarPocket],
      [ur.customers.typeOfStitch, customer.styleOptions.typeOfStitch],
      [ur.customers.typeOfPancha, customer.styleOptions.typeOfPancha],
    ];
    for (const [label, rawVal] of rawOpts) {
      if (rawVal && rawVal.trim()) {
        stitchingOptions.push({
          label,
          value: optTrans[rawVal] || rawVal,
        });
      }
    }
  } else {
    const groups =
      category === 'pant_shirt'
        ? PANT_SHIRT_STYLE_GROUPS
        : category === 'coat'
          ? COAT_STYLE_GROUPS
          : LADIES_STYLE_GROUPS;
    const extraO = customer.extraStyleOptions || {};
    for (const group of groups) {
      const rawVal = (extraO[group.key] || '').trim();
      if (rawVal) {
        stitchingOptions.push({
          label: ur.extraStyleLabels[group.key],
          value: ur.extraStyleOptions[rawVal] || rawVal,
        });
      }
    }
  }

  const tailorLine = [profile.displayName, profile.phone].filter(Boolean).join(': ');
  const resolvedShopName =
    profile.shopSubName?.trim() ||
    (profile.shopName && profile.shopName !== 'Expert Tailor NoteBook'
      ? profile.shopName.trim()
      : '');
  const resolvedShopAddress = profile.shopAddress?.trim() || '';

  return {
    appBrand: 'Expert Tailor NoteBook',
    shopName: resolvedShopName,
    shopAddress: resolvedShopAddress,
    tailorContact: tailorLine,
    serial,
    receivedDate,
    deliveryDate: overrides?.deliveryDate ?? order?.deliveryDate ?? '',
    customerName: customer.name,
    customerPhone: customer.phone || '',
    unit: profile.unit,
    suitCount,
    totalAmount,
    advancePaid,
    balanceDue,
    garmentType: overrides?.garmentType ?? order?.garmentType ?? defaultGarmentLabel(category),
    extraInfo: customer.extraInfo || '',
    orderNotes: overrides?.notes ?? order?.notes ?? '',
    measurements,
    stitchingOptions,
  };
}

export const PARCHI_INSTRUCTIONS = [
  '۱۔ اپنے سوٹ ایک ماہ کے اندر لے جائیں، بعد میں گم ہونے کی صورت میں دکاندار ذمہ دار نہ ہوگا۔',
  '۲۔ سوٹ خراب ہونے یا گم ہونے کی صورت میں آدھی قیمت ادا کی جائے گی۔',
  '۳۔ سوٹ کو سلائی / دھلائی کرنے پر اگر رنگ خراب ہو جائے تو وہ ہماری ذمہ داری نہ ہوگی۔',
  '۴۔ اپنا سوٹ پہلے خود تسلی سے چیک کر لیں کہ کپڑے میں کہیں کوئی سوراخ یا جھری/کٹ وغیرہ تو نہیں ہے، بعد میں سوٹ کے اندر کوئی سوراخ یا جھری آنے کی صورت میں ہماری ذمہ داری نہ ہوگی۔',
];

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

export async function renderParchiPngBlob(data: ParchiData): Promise<Blob> {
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

  // Pre-measure back side wrapped lines
  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d')!;
  mCtx.font = '20px "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif';

  const wrappedInstructions = PARCHI_INSTRUCTIONS.map((line) =>
    wrapTextLines(mCtx, line, innerW - 70),
  );
  const totalInstructionLines = wrappedInstructions.reduce((acc, arr) => acc + arr.length, 0);

  const detailLinesRaw: string[] = [
    `سوٹ / آئٹم: ${data.garmentType || '-'}`,
    data.extraInfo ? `اضافی ہدایات: ${data.extraInfo}` : '',
    data.orderNotes ? `سلائی نوٹس: ${data.orderNotes}` : '',
  ].filter(Boolean);

  const wrappedDetailLines = detailLinesRaw.flatMap((line) =>
    wrapTextLines(mCtx, line, innerW - 76),
  );

  const frontHeight = 1320;
  const gapBetweenSides = 40;
  const backHeaderH = 92;
  const instructionsH = totalInstructionLines * 34 + 34;
  const detailBoxH = Math.max(140, 58 + wrappedDetailLines.length * 32 + 24);
  const backFooterH = 54;
  const backHeight = Math.max(760, backHeaderH + instructionsH + detailBoxH + backFooterH + 28);
  const totalHeight = pad + frontHeight + gapBetweenSides + backHeight + pad;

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

  // ================= FRONT SIDE =================
  const fX = pad;
  const fY = pad;
  strokeRounded(fX, fY, innerW, frontHeight, 20, 2.5);

  // Top Corner App Brand (small, left side)
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#475569';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(data.appBrand, fX + 18, fY + 26);
  ctx.restore();

  // Shop Header Stack: Shop Name -> Shop Address -> Tailor Name & Mobile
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

  // Double Rule
  const ruleY = Math.max(fY + 106, headY);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(fX + 18, ruleY);
  ctx.lineTo(fX + innerW - 18, ruleY);
  ctx.moveTo(fX + 18, ruleY + 5);
  ctx.lineTo(fX + innerW - 18, ruleY + 5);
  ctx.stroke();

  // Tailors Pill Badge
  fillRounded(width / 2 - 80, ruleY + 13, 160, 28, 8, '#0F172A');
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 16px "Noto Sans Arabic", sans-serif';
  ctx.fillText('ٹیلرز ✓', width / 2, ruleY + 33);

  // Metadata Row 1: Serial & Received Date
  const metaY1 = ruleY + 68;
  ctx.fillStyle = '#0F172A';
  ctx.font = '600 19px "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`نمبر:  #${data.serial}`, fX + innerW - 20, metaY1);
  ctx.textAlign = 'left';
  ctx.fillText(`تاریخ آمد:  ${data.receivedDate}`, fX + 20, metaY1);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(fX + 18, metaY1 + 10);
  ctx.lineTo(fX + innerW - 18, metaY1 + 10);
  ctx.stroke();

  // Metadata Row 2: Customer Name & Delivery Date
  const metaY2 = metaY1 + 38;
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'right';
  ctx.fillText(`نام کسٹمر:  ${data.customerName}`.slice(0, 42), fX + innerW - 20, metaY2);
  ctx.textAlign = 'left';
  ctx.fillText(
    `تاریخ واپسی:  ${data.deliveryDate || '-'}`,
    fX + 20,
    metaY2,
  );

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(fX + 18, metaY2 + 10);
  ctx.lineTo(fX + innerW - 18, metaY2 + 10);
  ctx.stroke();

  // Metadata Row 3: Customer Mobile Number on its own line
  const metaY3 = metaY2 + 38;
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'right';
  ctx.fillText(`موبائل نمبر:  ${data.customerPhone || '-'}`, fX + innerW - 20, metaY3);

  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(fX + 18, metaY3 + 12);
  ctx.lineTo(fX + innerW - 18, metaY3 + 12);
  ctx.stroke();

  // 4-Column Front Table (RTL from Right to Left):
  // [تعداد: 68] [سائز: 368] [ڈیزائن / تفصیلات: 256] [روپے: 86] + gaps
  const colY = metaY3 + 22;
  const colHeaderH = 38;
  const colBodyY = colY + colHeaderH + 8;
  const footY = fY + frontHeight - 112;
  const colBodyH = Math.max(720, footY - 20 - colBodyY);

  const colTadadW = 68;
  const colSizeW = 368;
  const colDesignW = 256;
  const colRupeesW = 86;
  const colGap = 10;

  const xRupees = fX + 18;
  const xDesign = xRupees + colRupeesW + colGap;
  const xSize = xDesign + colDesignW + colGap;
  const xTadad = xSize + colSizeW + colGap;

  const drawCol = (x: number, w: number, title: string) => {
    fillRounded(x, colY, w, colHeaderH, 10, '#F1F5F9');
    strokeRounded(x, colY, w, colHeaderH, 10, 1.8);
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.font = '700 17px "Noto Sans Arabic", sans-serif';
    ctx.fillText(title, x + w / 2, colY + 25);
    strokeRounded(x, colBodyY, w, colBodyH, 12, 1.8);
  };

  drawCol(xTadad, colTadadW, 'تعداد');
  drawCol(xSize, colSizeW, `سائز (${data.unit})`);
  drawCol(xDesign, colDesignW, 'ڈیزائن / تفصیلات');
  drawCol(xRupees, colRupeesW, 'روپے');

  // Column 1: Suit Count (تعداد)
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'center';
  ctx.font = '700 40px "JetBrains Mono", monospace';
  ctx.fillText(String(data.suitCount), xTadad + colTadadW / 2, colBodyY + 84);

  // Column 2: Filled Measurements (سائز)
  const mCount = Math.max(1, data.measurements.length);
  const mRowH = Math.min(68, Math.floor((colBodyH - 28) / mCount));
  const mBoxH = Math.min(42, mRowH - 12);
  data.measurements.forEach((m, idx) => {
    const ry = colBodyY + 16 + idx * mRowH;
    // Label on right (generous width so no Urdu word clips)
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'right';
    ctx.font = '600 18px "Noto Sans Arabic", sans-serif';
    ctx.fillText(m.label, xSize + colSizeW - 14, ry + Math.round(mBoxH * 0.65));

    // Value box on left
    const boxW = 118;
    const boxX = xSize + 12;
    strokeRounded(boxX, ry, boxW, mBoxH, 8, 1.5);
    ctx.textAlign = 'center';
    ctx.font = '700 20px "JetBrains Mono", monospace';
    ctx.fillText(m.value, boxX + boxW / 2, ry + Math.round(mBoxH * 0.68));
  });

  // Column 3: Filled Stitching Options (ڈیزائن / تفصیلات)
  const dCount = Math.max(1, data.stitchingOptions.length);
  const dRowH = Math.min(88, Math.floor((colBodyH - 26) / dCount));
  data.stitchingOptions.forEach((opt, idx) => {
    const ry = colBodyY + 16 + idx * dRowH;
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'center';
    ctx.font = '600 16px "Noto Sans Arabic", sans-serif';
    ctx.fillText(opt.label, xDesign + colDesignW / 2, ry + 18);

    const pillW = colDesignW - 24;
    const pillH = Math.min(40, Math.max(30, dRowH - 38));
    const pillX = xDesign + 12;
    strokeRounded(pillX, ry + 26, pillW, pillH, 8, 1.5);
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 17px "Noto Sans Arabic", sans-serif';
    ctx.fillText(opt.value, xDesign + colDesignW / 2, ry + 26 + Math.round(pillH * 0.68));
  });

  // Column 4: Payment Summary (روپے)
  const payItems = [
    { label: 'کل سلائی', val: data.totalAmount.toLocaleString() },
    { label: 'ایڈوانس', val: data.advancePaid.toLocaleString() },
    { label: 'بقایا', val: data.balanceDue.toLocaleString() },
  ];
  payItems.forEach((p, idx) => {
    const py = colBodyY + 34 + idx * 105;
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.font = '600 17px "Noto Sans Arabic", sans-serif';
    ctx.fillText(p.label, xRupees + colRupeesW / 2, py);
    ctx.fillStyle = '#0F172A';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(p.val, xRupees + colRupeesW / 2, py + 32);
  });

  // Front Footer: Balance Pill + Signature (left) & Time Table (right)

  // Left: میزان + PKR Box + Signature
  fillRounded(xRupees + 180, footY, 120, 34, 8, '#0F172A');
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '700 18px "Noto Sans Arabic", sans-serif';
  ctx.fillText('میزان', xRupees + 240, footY + 23);

  strokeRounded(xRupees, footY, 155, 34, 8, 1.8);
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(`PKR ${data.balanceDue.toLocaleString()}`, xRupees + 77, footY + 23);

  ctx.textAlign = 'left';
  ctx.font = '600 17px "Noto Sans Arabic", sans-serif';
  ctx.fillText('دستخط: _______________________', xRupees, footY + 76);

  // Right: ٹائم ٹیبل circle + 3 timing pills
  const ttX = fX + innerW - 54;
  const ttY = footY + 40;
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.arc(ttX, ttY, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '700 15px "Noto Sans Arabic", sans-serif';
  ctx.fillText('ٹائم', ttX, ttY - 4);
  ctx.fillText('ٹیبل', ttX, ttY + 16);

  const timings = [
    { season: 'اپریل تا ستمبر', hours: 'صبح 7 تا شام 8 بجے' },
    { season: 'اکتوبر تا مارچ', hours: 'صبح 8 تا شام 7 بجے' },
    { season: 'نماز جمعۃ المبارک', hours: 'صبح 8 تا دوپہر 1 بجے' },
  ];
  timings.forEach((tm, idx) => {
    const ty = footY + idx * 30;
    const pillX = ttX - 196;
    fillRounded(pillX, ty, 150, 24, 6, '#0F172A');
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = '600 14px "Noto Sans Arabic", sans-serif';
    ctx.fillText(tm.season, pillX + 75, ty + 17);

    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'right';
    ctx.font = '500 15px "Noto Sans Arabic", sans-serif';
    ctx.fillText(tm.hours, pillX - 10, ty + 17);
  });

  // ================= DASHED CUT SEPARATOR =================
  const cutY = fY + frontHeight + gapBetweenSides / 2;
  ctx.save();
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.moveTo(pad, cutY);
  ctx.lineTo(width - pad, cutY);
  ctx.stroke();
  ctx.restore();

  // ================= BACK SIDE =================
  const bY = fY + frontHeight + gapBetweenSides;
  strokeRounded(fX, bY, innerW, backHeight, 20, 2.5);

  // Back Header Pill
  fillRounded(fX + 18, bY + 18, innerW - 36, 44, 10, '#0F172A');
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '700 22px "Noto Sans Arabic", sans-serif';
  ctx.fillText('ہدایات برائے کسٹمرز (بیک سائیڈ)', width / 2, bY + 47);

  // Instructions
  let curY = bY + 94;
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'right';
  ctx.font = '500 20px "Noto Sans Arabic", sans-serif';
  for (const lines of wrappedInstructions) {
    for (const line of lines) {
      ctx.fillText(line, fX + innerW - 28, curY);
      curY += 34;
    }
  }

  // Back Side تفصیل Box (Right underneath instructions!)
  const detY = curY + 14;
  strokeRounded(fX + 22, detY, innerW - 44, detailBoxH, 12, 2);
  fillRounded(fX + innerW - 142, detY - 14, 104, 28, 6, '#0F172A');
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = '700 17px "Noto Sans Arabic", sans-serif';
  ctx.fillText('تفصیل', fX + innerW - 90, detY + 6);

  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'right';
  ctx.font = '600 19px "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif';
  let detLineY = detY + 42;
  for (const line of wrappedDetailLines) {
    ctx.fillText(line, fX + innerW - 38, detLineY);
    detLineY += 32;
  }

  // Back Footer Note
  const noteY = bY + backHeight - 24;
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(fX + 22, noteY - 26);
  ctx.lineTo(fX + innerW - 22, noteY - 26);
  ctx.stroke();

  ctx.fillStyle = '#334155';
  ctx.textAlign = 'center';
  ctx.font = '600 18px "Noto Sans Arabic", sans-serif';
  ctx.fillText('نوٹ: کپڑے وصول کرتے وقت پرچی ہمراہ لانا ضروری ہے۔', width / 2, noteY);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to generate Parchi PNG image.'));
    }, 'image/png');
  });
}

function buildWhatsAppDigits(rawPhone: string): string {
  const cleaned = rawPhone.replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+')) return cleaned.slice(1);
  if (cleaned.startsWith('00')) return cleaned.slice(2);
  return cleaned;
}

export async function downloadParchiPng(data: ParchiData): Promise<void> {
  const blob = await renderParchiPngBlob(data);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Parchi-${data.serial.replace(/[^a-zA-Z0-9_-]/g, '_')}.png`;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function sendParchiPngViaWhatsApp(
  data: ParchiData,
): Promise<'shared_native' | 'downloaded_and_opened'> {
  const blob = await renderParchiPngBlob(data);
  const safeSerial = data.serial.replace(/[^a-zA-Z0-9_-]/g, '_');
  const file = new File([blob], `Parchi-${safeSerial}.png`, { type: 'image/png' });

  // 1. Mobile / Web Share API with PNG file attachment directly to WhatsApp
  if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: `${data.shopName || data.appBrand} — Parchi #${data.serial}`,
        text: `${data.customerName} (#${data.serial})`,
      });
      return 'shared_native';
    } catch {
      // User dismissed or fallback needed
    }
  }

  // 2. Fallback for desktop/iframe: download PNG, try copying PNG to clipboard, and open WhatsApp link
  const url = URL.createObjectURL(blob);
  const dlLink = document.createElement('a');
  dlLink.href = url;
  dlLink.download = `Parchi-${safeSerial}.png`;
  dlLink.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);

  if (navigator.clipboard && 'ClipboardItem' in window) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    } catch {
      // clipboard image write may require focus/permission; ignore
    }
  }

  const digits = buildWhatsAppDigits(data.customerPhone);
  const summaryText = encodeURIComponent(
    `*${data.shopName || data.appBrand}*\nParchi #${data.serial} — ${data.customerName}\nکل سلائی: ${data.totalAmount} | ایڈوانس: ${data.advancePaid} | بقایا: ${data.balanceDue}`,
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
