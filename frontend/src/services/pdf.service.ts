// src/services/pdf.service.ts
// Генерация PDF-отчёта прямо в браузере через jspdf
// jspdf поддерживает UTF-8 через встроенные шрифты + autoTable

import jsPDF from 'jspdf';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import autoTable from 'jspdf-autotable';

// ─── Цвета (RGB) ─────────────────────────────────────────────────────────────
const C = {
  bg:       [30,  30,  46]  as [number,number,number],
  surface:  [24,  24,  37]  as [number,number,number],
  border:   [69,  71,  90]  as [number,number,number],
  text:     [205, 214, 244] as [number,number,number],
  sub:      [166, 173, 200] as [number,number,number],
  green:    [76,  175, 80]  as [number,number,number],
  red:      [244, 67,  54]  as [number,number,number],
  gray:     [158, 158, 158] as [number,number,number],
  blue:     [137, 180, 250] as [number,number,number],
  accent:   [203, 166, 247] as [number,number,number],
};

export interface PdfSummary {
  totalReviews:  number;
  totalProducts: number;
  averageRating: number;
  distribution: { positive: number; negative: number; neutral: number; total: number };
  topProducts?: Array<{ name: string; marketplace: string; reviewCount: number; averageRating: number; positivePct: number }>;
}

export interface PdfAspect {
  label_ru: string;
  label: 'positive' | 'negative' | 'neutral';
  mentions: number;
}

export interface PdfReview {
  author: string;
  rating: number;
  text: string;
  date: string;
  sentiment_label: string;
  product_name?: string;
}

export interface PdfReportData {
  summary:  PdfSummary;
  aspects?: PdfAspect[];
  reviews?: PdfReview[];
  productName?: string;  // если отчёт по конкретному продукту
}

// ─── Вспомогательные функции ──────────────────────────────────────────────────

function sentimentRu(label: string): string {
  return label === 'positive' ? 'Позитивный'
       : label === 'negative' ? 'Негативный'
       : 'Нейтральный';
}

function ratingStars(r: number): string {
  const n = Math.round(r);
  return '★'.repeat(Math.min(n, 5)) + '☆'.repeat(Math.max(0, 5 - n));
}

// ─── Горизонтальная полоса прогресса ──────────────────────────────────────────
function drawBar(
  doc: jsPDF,
  x: number, y: number, w: number, h: number,
  pct: number, color: [number,number,number]
) {
  // фон
  doc.setFillColor(...C.border);
  doc.roundedRect(x, y, w, h, 2, 2, 'F');
  // заполнение
  if (pct > 0) {
    doc.setFillColor(...color);
    doc.roundedRect(x, y, Math.max(w * pct / 100, 4), h, 2, 2, 'F');
  }
}

// ─── Основная функция ─────────────────────────────────────────────────────────
export function generatePdfReport(data: PdfReportData): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = 210, H = 297;
  const margin = 16;
  const contentW = W - margin * 2;
  let y = 0;

  // ── Фон страницы ──────────────────────────────────────────────────────────
  doc.setFillColor(...C.bg);
  doc.rect(0, 0, W, H, 'F');

  // ── Шапка ─────────────────────────────────────────────────────────────────
  doc.setFillColor(...C.surface);
  doc.rect(0, 0, W, 28, 'F');

  doc.setTextColor(...C.accent);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('Sentiment Analysis', margin, 12);

  doc.setTextColor(...C.sub);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  const subtitle = data.productName
    ? `Otchet po produktu: ${data.productName}`
    : 'Svodnyj otchet po vsem otzy\u0432am';
  doc.text(subtitle, margin, 19);
  doc.text(`Sformirovan: ${new Date().toLocaleDateString('ru-RU')}`, W - margin, 19, { align: 'right' });

  y = 36;

  // ── Заголовок раздела ─────────────────────────────────────────────────────
  const sectionTitle = (title: string) => {
    doc.setFillColor(...C.surface);
    doc.roundedRect(margin, y, contentW, 8, 2, 2, 'F');
    doc.setTextColor(...C.blue);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(title, margin + 4, y + 5.5);
    y += 12;
  };

  // ── Карточки сводки ───────────────────────────────────────────────────────
  sectionTitle('Obshchaya statistika');

  const cards = [
    { label: 'Otzyvov',         value: String(data.summary.totalReviews) },
    { label: 'Produktov',       value: String(data.summary.totalProducts) },
    { label: 'Srednij rejting', value: String(data.summary.averageRating) },
    { label: 'Pozitivnykh',     value: String(data.summary.distribution.positive) },
    { label: 'Negativnykh',     value: String(data.summary.distribution.negative) },
  ];

  const cardW = (contentW - 8 * 4) / 5;
  cards.forEach((c, i) => {
    const cx = margin + i * (cardW + 8);
    doc.setFillColor(...C.surface);
    doc.roundedRect(cx, y, cardW, 20, 3, 3, 'F');
    doc.setTextColor(...C.blue);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(c.value, cx + cardW / 2, y + 10, { align: 'center' });
    doc.setTextColor(...C.sub);
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.text(c.label, cx + cardW / 2, y + 16, { align: 'center' });
  });
  y += 28;

  // ── Распределение тональностей ────────────────────────────────────────────
  sectionTitle('Raspredelenie tonalnostej');

  const dist = data.summary.distribution;
  const total = dist.total || 1;
  const sentRows = [
    { label: 'Pozitivnye', count: dist.positive, color: C.green  },
    { label: 'Negativnye', count: dist.negative, color: C.red    },
    { label: 'Nejtralnye', count: dist.neutral,  color: C.gray   },
  ];

  sentRows.forEach(row => {
    const pct = Math.round((row.count / total) * 100);
    doc.setTextColor(...C.text);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`${row.label}`, margin + 2, y + 4);
    doc.text(`${row.count} (${pct}%)`, margin + 50, y + 4);
    drawBar(doc, margin + 80, y, contentW - 82, 6, pct, row.color);
    y += 10;
  });
  y += 4;

  // ── Аспектный анализ ──────────────────────────────────────────────────────
  if (data.aspects && data.aspects.length > 0) {
    sectionTitle('Aspektnyj analiz');

    const aspColW = (contentW - 8 * (data.aspects.length - 1)) / data.aspects.length;
    data.aspects.forEach((asp, i) => {
      const ax = margin + i * (aspColW + 8);
      const color = asp.label === 'positive' ? C.green : asp.label === 'negative' ? C.red : C.gray;
      const icon  = asp.label === 'positive' ? '+' : asp.label === 'negative' ? '-' : '~';

      doc.setFillColor(...C.surface);
      doc.roundedRect(ax, y, aspColW, 22, 3, 3, 'F');

      doc.setTextColor(...C.sub);
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.text(asp.label_ru, ax + aspColW / 2, y + 6, { align: 'center' });

      doc.setTextColor(...color);
      doc.setFontSize(13);
      doc.setFont('helvetica', 'bold');
      doc.text(icon, ax + aspColW / 2, y + 13, { align: 'center' });

      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      const sentLabel = asp.label === 'positive' ? 'Poz' : asp.label === 'negative' ? 'Neg' : 'Ntr';
      doc.text(`${sentLabel} · ${asp.mentions} upom.`, ax + aspColW / 2, y + 19, { align: 'center' });
    });
    y += 30;
  }

  // ── Топ продуктов ─────────────────────────────────────────────────────────
  if (data.summary.topProducts && data.summary.topProducts.length > 0) {
    sectionTitle('Top produktov');

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Produkt', 'Marketplace', 'Otzyvy', 'Rejting', 'Poz. %']],
      body: data.summary.topProducts.map(p => [
        p.name.length > 40 ? p.name.slice(0, 37) + '...' : p.name,
        p.marketplace,
        String(p.reviewCount),
        ratingStars(p.averageRating),
        `${p.positivePct}%`,
      ]),
      styles:     { fillColor: C.bg, textColor: C.text as any, fontSize: 8, lineColor: C.border as any },
      headStyles: { fillColor: C.surface as any, textColor: C.blue as any, fontStyle: 'bold', fontSize: 8 },
      alternateRowStyles: { fillColor: C.surface as any },
      columnStyles: {
        0: { cellWidth: 70 },
        2: { halign: 'center' },
        3: { halign: 'center', textColor: [249, 226, 175] as any },
        4: { halign: 'center', textColor: C.green as any },
      },
    });

    y = (doc as any).lastAutoTable.finalY + 8;
  }

  // ── Таблица отзывов ───────────────────────────────────────────────────────
  if (data.reviews && data.reviews.length > 0) {
    // Новая страница если мало места
    if (y > 220) { doc.addPage(); doc.setFillColor(...C.bg); doc.rect(0, 0, W, H, 'F'); y = 16; }

    sectionTitle('Primery otzyvov');

    const reviewRows = data.reviews.slice(0, 30).map(r => [
      r.author || 'Аноним',
      String(r.rating),
      (r.text || '').slice(0, 80) + ((r.text || '').length > 80 ? '...' : ''),
      sentimentRu(r.sentiment_label).slice(0, 3),
      r.date ? new Date(r.date).toLocaleDateString('ru-RU') : '',
    ]);

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin },
      head: [['Avtor', 'Rej.', 'Tekst otzyva', 'Ton.', 'Data']],
      body: reviewRows,
      styles:     { fillColor: C.bg, textColor: C.text as any, fontSize: 7.5, lineColor: C.border as any },
      headStyles: { fillColor: C.surface as any, textColor: C.blue as any, fontStyle: 'bold', fontSize: 7.5 },
      alternateRowStyles: { fillColor: C.surface as any },
      columnStyles: {
        0: { cellWidth: 28 },
        1: { cellWidth: 10, halign: 'center' },
        2: { cellWidth: 110 },
        3: { cellWidth: 14, halign: 'center' },
        4: { cellWidth: 20, halign: 'center' },
      },
    });
  }

  // ── Нумерация страниц ─────────────────────────────────────────────────────
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFillColor(...C.surface);
    doc.rect(0, H - 10, W, 10, 'F');
    doc.setTextColor(...C.sub);
    doc.setFontSize(7);
    doc.text(`Sentiment Analysis — otchet sgenerirovan ${new Date().toLocaleString('ru-RU')}`, margin, H - 4);
    doc.text(`${i} / ${pageCount}`, W - margin, H - 4, { align: 'right' });
  }

  // ── Сохранение ────────────────────────────────────────────────────────────
  const filename = `sentiment_report_${Date.now()}.pdf`;
  doc.save(filename);
}
