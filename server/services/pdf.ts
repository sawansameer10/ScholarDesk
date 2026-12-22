import PDFDocument from 'pdfkit';

export interface PdfMaterialInput {
  title: string;
  description: string;
  subjectName: string;
  subjectCode: string;
  branch: string;
  semester: number;
  unit: number;
  resourceType: string;
  uploadedByName: string;
  contentText: string;
}

/**
 * Normalize Unicode symbols that PDFKit's built-in Helvetica (WinAnsi)
 * cannot render directly so equations and notes always stay readable.
 */
function sanitizeForPdf(text: string): string {
  return text
    .replace(/\u2014/g, ' - ')
    .replace(/\u2013/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, '...')
    .replace(/\u2192/g, '->')
    .replace(/\u21D2/g, '=>')
    .replace(/\u2194/g, '<->')
    .replace(/\u2264/g, '<=')
    .replace(/\u2265/g, '>=')
    .replace(/\u2260/g, '!=')
    .replace(/\u2208/g, ' in ')
    .replace(/\u2209/g, ' not in ')
    .replace(/\u2202/g, 'd')
    .replace(/\u2207/g, 'grad ')
    .replace(/\u222B/g, 'integral ')
    .replace(/\u222C/g, 'double integral ')
    .replace(/\u222E/g, 'contour integral ')
    .replace(/\u03B5/g, 'eps')
    .replace(/\u03BB/g, 'lambda')
    .replace(/\u03A9/g, 'Omega')
    .replace(/\u0398/g, 'Theta')
    .replace(/\u03C3/g, 'sigma')
    .replace(/\u03C0/g, 'pi')
    .replace(/\u00B7/g, '*')
    .replace(/\u00D7/g, 'x')
    .replace(/\u00B2/g, '^2')
    .replace(/\u00B3/g, '^3')
    .replace(/\u207B/g, '-')
    .replace(/\u00B9/g, '^1')
    .replace(/\u2022/g, '-')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA1-\xFF]/g, '');
}

function stripInlineMarkdown(text: string): string {
  return sanitizeForPdf(
    text
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1 ($2)')
  );
}

export function buildPdfFilename(title: string, subjectCode: string, resourceType: string): string {
  const raw = title.trim() || `${subjectCode}_${resourceType}`;
  const clean = raw
    .replace(/[^a-zA-Z0-9\s_-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 72);
  return `${clean || 'Study_Material'}.pdf`;
}

export function generateMaterialPdfBuffer(material: PdfMaterialInput): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 54, bottom: 58, left: 50, right: 50 },
      bufferPages: true,
      info: {
        Title: sanitizeForPdf(material.title),
        Author: sanitizeForPdf(material.uploadedByName || 'ScholarDesk'),
        Subject: sanitizeForPdf(`${material.subjectCode} - ${material.subjectName}`),
        Creator: 'ScholarDesk Academic Study Portal',
      },
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width - doc.page.margins.left - doc.page.margins.right;
    const leftX = doc.page.margins.left;

    // Top accent bar
    doc.rect(0, 0, doc.page.width, 6).fill('#4F46E5');

    // Brand label
    doc
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .fillColor('#4F46E5')
      .text('SCHOLARDESK  |  ACADEMIC STUDY PORTAL', leftX, 34);

    // Title
    doc
      .moveDown(0.6)
      .font('Helvetica-Bold')
      .fontSize(19)
      .fillColor('#0F172A')
      .text(sanitizeForPdf(material.title), leftX, doc.y, { width: pageWidth, lineGap: 3 });

    // Metadata box
    doc.moveDown(0.5);
    const metaY = doc.y;
    const metaLine1 = sanitizeForPdf(
      `Course: ${material.subjectCode} - ${material.subjectName}   |   Branch: ${
        material.branch === 'FIRSTYEAR' ? 'First Year' : material.branch
      }`
    );
    const metaLine2 = sanitizeForPdf(
      `Semester: ${material.semester}   |   Unit: ${
        material.unit === 0 ? 'All Units' : `Unit ${material.unit}`
      }   |   Type: ${material.resourceType}   |   Source: ${material.uploadedByName}`
    );

    doc.roundedRect(leftX, metaY, pageWidth, 44, 6).fillAndStroke('#F8FAFC', '#E2E8F0');
    doc
      .font('Helvetica-Bold')
      .fontSize(9)
      .fillColor('#334155')
      .text(metaLine1, leftX + 12, metaY + 10, { width: pageWidth - 24 });
    doc
      .font('Helvetica')
      .fontSize(8.5)
      .fillColor('#64748B')
      .text(metaLine2, leftX + 12, metaY + 25, { width: pageWidth - 24 });

    doc.y = metaY + 58;

    // Description
    if (material.description?.trim()) {
      doc
        .font('Helvetica-Oblique')
        .fontSize(10)
        .fillColor('#475569')
        .text(sanitizeForPdf(material.description.trim()), leftX, doc.y, {
          width: pageWidth,
          lineGap: 3,
        });
      doc.moveDown(0.6);
    }

    // Divider line
    doc
      .moveTo(leftX, doc.y)
      .lineTo(leftX + pageWidth, doc.y)
      .strokeColor('#E2E8F0')
      .lineWidth(1)
      .stroke();
    doc.moveDown(0.8);

    // Render Markdown content cleanly
    const lines = material.contentText.replace(/\r\n/g, '\n').split('\n');
    let i = 0;

    const ensureSpace = (minSpace = 36) => {
      if (doc.y + minSpace > doc.page.height - doc.page.margins.bottom) {
        doc.addPage();
      }
    };

    while (i < lines.length) {
      const rawLine = lines[i];
      const trimmed = rawLine.trim();

      if (!trimmed) {
        doc.moveDown(0.35);
        i++;
        continue;
      }

      // Horizontal rule
      if (/^---+$/.test(trimmed)) {
        ensureSpace(20);
        doc
          .moveDown(0.3)
          .moveTo(leftX, doc.y)
          .lineTo(leftX + pageWidth, doc.y)
          .strokeColor('#E2E8F0')
          .lineWidth(0.8)
          .stroke();
        doc.moveDown(0.5);
        i++;
        continue;
      }

      // Markdown table block
      if (trimmed.startsWith('|') && i + 1 < lines.length && /^\|[\s:|-]+\|/.test(lines[i + 1].trim())) {
        const parseRow = (row: string) =>
          row
            .trim()
            .replace(/^\|/, '')
            .replace(/\|$/, '')
            .split('|')
            .map((cell) => stripInlineMarkdown(cell.trim()));

        const headers = parseRow(trimmed);
        i += 2; // Skip header + separator row
        const bodyRows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          bodyRows.push(parseRow(lines[i]));
          i++;
        }

        const colCount = Math.max(1, headers.length);
        const colWidth = pageWidth / colCount;
        const rowHeight = 22;
        ensureSpace((bodyRows.length + 2) * rowHeight);

        let tableY = doc.y;
        doc.rect(leftX, tableY, pageWidth, rowHeight).fillAndStroke('#EEF2FF', '#CBD5E1');
        doc.font('Helvetica-Bold').fontSize(9).fillColor('#1E293B');
        headers.forEach((h, cIdx) => {
          doc.text(h, leftX + cIdx * colWidth + 8, tableY + 6, {
            width: colWidth - 16,
            lineBreak: false,
            ellipsis: true,
          });
        });
        tableY += rowHeight;

        bodyRows.forEach((row, rIdx) => {
          if (tableY + rowHeight > doc.page.height - doc.page.margins.bottom) {
            doc.addPage();
            tableY = doc.y;
          }
          doc
            .rect(leftX, tableY, pageWidth, rowHeight)
            .fillAndStroke(rIdx % 2 === 1 ? '#F8FAFC' : '#FFFFFF', '#E2E8F0');
          doc.font('Helvetica').fontSize(9).fillColor('#334155');
          row.forEach((cell, cIdx) => {
            doc.text(cell, leftX + cIdx * colWidth + 8, tableY + 6, {
              width: colWidth - 16,
              lineBreak: false,
              ellipsis: true,
            });
          });
          tableY += rowHeight;
        });

        doc.y = tableY + 10;
        continue;
      }

      // Headings
      if (trimmed.startsWith('### ')) {
        ensureSpace(32);
        doc
          .moveDown(0.35)
          .font('Helvetica-Bold')
          .fontSize(11.5)
          .fillColor('#1E293B')
          .text(stripInlineMarkdown(trimmed.slice(4)), leftX, doc.y, { width: pageWidth });
        doc.moveDown(0.2);
        i++;
        continue;
      }
      if (trimmed.startsWith('## ')) {
        ensureSpace(38);
        doc
          .moveDown(0.45)
          .font('Helvetica-Bold')
          .fontSize(13)
          .fillColor('#312E81')
          .text(stripInlineMarkdown(trimmed.slice(3)), leftX, doc.y, { width: pageWidth });
        doc.moveDown(0.25);
        i++;
        continue;
      }
      if (trimmed.startsWith('# ')) {
        ensureSpace(42);
        doc
          .moveDown(0.3)
          .font('Helvetica-Bold')
          .fontSize(14.5)
          .fillColor('#0F172A')
          .text(stripInlineMarkdown(trimmed.slice(2)), leftX, doc.y, { width: pageWidth });
        doc.moveDown(0.3);
        i++;
        continue;
      }

      // Bullet item
      if (/^[-*]\s+/.test(trimmed)) {
        ensureSpace(24);
        const text = stripInlineMarkdown(trimmed.replace(/^[-*]\s+/, ''));
        doc
          .font('Helvetica')
          .fontSize(10)
          .fillColor('#334155')
          .text(`-  ${text}`, leftX + 10, doc.y, {
            width: pageWidth - 10,
            lineGap: 3,
          });
        doc.moveDown(0.15);
        i++;
        continue;
      }

      // Numbered list item
      if (/^\d+\.\s+/.test(trimmed)) {
        ensureSpace(24);
        const text = stripInlineMarkdown(trimmed);
        doc
          .font('Helvetica')
          .fontSize(10)
          .fillColor('#334155')
          .text(text, leftX + 6, doc.y, {
            width: pageWidth - 6,
            lineGap: 3,
          });
        doc.moveDown(0.2);
        i++;
        continue;
      }

      // Regular paragraph
      ensureSpace(22);
      doc
        .font('Helvetica')
        .fontSize(10)
        .fillColor('#334155')
        .text(stripInlineMarkdown(trimmed), leftX, doc.y, {
          width: pageWidth,
          lineGap: 3.5,
        });
      doc.moveDown(0.2);
      i++;
    }

    // Add page numbers footer across all buffered pages
    const pageRange = doc.bufferedPageRange();
    for (let p = pageRange.start; p < pageRange.start + pageRange.count; p++) {
      doc.switchToPage(p);
      const footerY = doc.page.height - 34;
      doc
        .font('Helvetica')
        .fontSize(8)
        .fillColor('#94A3B8')
        .text(
          `ScholarDesk - ${sanitizeForPdf(material.subjectCode)} (${sanitizeForPdf(
            material.resourceType
          )})`,
          leftX,
          footerY,
          { width: pageWidth * 0.7, lineBreak: false }
        );
      doc.text(`Page ${p + 1} of ${pageRange.count}`, leftX + pageWidth * 0.7, footerY, {
        width: pageWidth * 0.3,
        align: 'right',
        lineBreak: false,
      });
    }

    doc.end();
  });
}
