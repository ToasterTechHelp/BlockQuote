import { jsPDF } from 'jspdf';
import type { PersonaResponse, SessionDetail } from '../types';

type PersonaResponseIndex = Record<string, PersonaResponse | undefined>;

const PAGE_MARGIN = 54;
const LINE_HEIGHT = 16;
const PRIMARY_BLUE = '#143C6A';
const ACCENT_GRAY = '#4B4F58';

export function exportScenarioPdf(
  detail: SessionDetail,
  responseIndex: PersonaResponseIndex,
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });

  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  const contentWidth = width - PAGE_MARGIN * 2;

  const { session, personas, summary } = detail;
  const responses = personas
    .map((persona) => responseIndex[persona.persona_id])
    .filter(Boolean) as PersonaResponse[];

  const totalPersonas = personas.length;
  const moveCount = responses.filter((r) => r.decision === 'move').length;
  const stayCount = responses.filter((r) => r.decision === 'stay').length;

  // Header band
  doc.setFillColor(PRIMARY_BLUE);
  doc.rect(0, 0, width, 72, 'F');
  doc.setTextColor('#FFFFFF');
  doc.setFont('times', 'bold');
  doc.setFontSize(18);
  doc.text('CITY OF JACKSONVILLE - CIVIC HOUSING ANALYSIS UNIT', PAGE_MARGIN, 36);
  doc.setFont('times', 'normal');
  doc.setFontSize(11);

  // reset text color
  doc.setTextColor('#000000');

  let cursorY = 96;

  const ensureSpace = (lines = 1) => {
    const needed = cursorY + lines * LINE_HEIGHT;
    if (needed > height - PAGE_MARGIN) {
      doc.addPage();
      cursorY = PAGE_MARGIN;
    }
  };

  const drawDivider = () => {
    doc.setDrawColor(ACCENT_GRAY);
    doc.setLineWidth(0.6);
    doc.line(PAGE_MARGIN, cursorY, width - PAGE_MARGIN, cursorY);
    cursorY += 12;
  };

  const writeHeading = (text: string) => {
    ensureSpace();
    doc.setFont('times', 'bold');
    doc.setFontSize(16);
    doc.text(text.toUpperCase(), PAGE_MARGIN, cursorY);
    cursorY += LINE_HEIGHT + 4;
  };

  const writeSubHeading = (text: string) => {
    ensureSpace();
    doc.setFont('times', 'bold');
    doc.setFontSize(12);
    doc.text(text.toUpperCase(), PAGE_MARGIN, cursorY);
    cursorY += LINE_HEIGHT;
  };

  const writeParagraph = (text: string) => {
    if (!text) return;
    const lines = doc.splitTextToSize(text, contentWidth);
    doc.setFont('times', 'normal');
    doc.setFontSize(11);
    lines.forEach((line: string) => {
      ensureSpace();
      doc.text(line, PAGE_MARGIN, cursorY);
      cursorY += LINE_HEIGHT;
    });
    cursorY += 6;
  };

  const writeBulletList = (items: string[], fallback: string) => {
    const list = items.length ? items : [fallback];
    doc.setFont('times', 'normal');
    doc.setFontSize(11);
    list.forEach((item: string) => {
      ensureSpace();
      const lines = doc.splitTextToSize(item, contentWidth - 18);
      doc.circle(PAGE_MARGIN + 2, cursorY - 4, 1.4, 'F');
      lines.forEach((line: string, index: number) => {
        doc.text(line, PAGE_MARGIN + 12, cursorY + index * LINE_HEIGHT);
      });
      cursorY += LINE_HEIGHT * lines.length + 4;
    });
    cursorY += 2;
  };

  const writeKeyValueTable = (rows: Array<[string, string | number]>) => {
    const col1Width = contentWidth * 0.42;
    doc.setFont('times', 'bold');
    doc.setFontSize(11);
    rows.forEach(([label, value]) => {
      ensureSpace();
      doc.text(label, PAGE_MARGIN, cursorY);
      doc.setFont('times', 'normal');
      const wrapped = doc.splitTextToSize(String(value), contentWidth - col1Width - 12);
      doc.text(wrapped, PAGE_MARGIN + col1Width, cursorY);
      cursorY += LINE_HEIGHT * wrapped.length;
      doc.setFont('times', 'bold');
    });
    cursorY += 6;
  };

  // Report intro
  writeHeading('Scenario Review Memorandum');
  doc.setFont('times', 'normal');
  doc.setFontSize(11);
  doc.text(`Session ID: ${session.session_id}`, PAGE_MARGIN, cursorY);
  cursorY += LINE_HEIGHT;
  doc.text(`Prepared: ${new Date().toLocaleString()}`, PAGE_MARGIN, cursorY);
  cursorY += LINE_HEIGHT;
  doc.text(`Jurisdiction: ${session.city}`, PAGE_MARGIN, cursorY);
  cursorY += LINE_HEIGHT + 6;
  drawDivider();

  // Snapshot table
  writeSubHeading('Executive Snapshot');
  writeKeyValueTable([
    ['Personas Reviewed', totalPersonas || 'No personas on record'],
    ['Projected Relocation Interest', `${moveCount} move / ${stayCount} stay`],
    ['Plan Summary Availability', summary?.narrative ? 'Narrative submitted' : 'Narrative pending'],
    ['Census Tracts Considered', session.census_tracts?.join(', ') || 'Selection pending'],
  ]);

  // Narrative
  writeSubHeading('Narrative Summary');
  writeParagraph(
    summary?.narrative ??
      'A consolidated narrative has not been generated. Please finalize persona inputs and regenerate the summary.',
  );

  // Findings
  writeSubHeading('Observed Advantages');
  writeBulletList(summary?.positives ?? [], 'No positive findings recorded.');

  writeSubHeading('Observed Constraints');
  writeBulletList(summary?.negatives ?? [], 'No material constraints identified.');

  writeSubHeading('Recommended Actions');
  writeBulletList(
    summary?.recommendations ?? [],
    'No recommendations issued. Consider refreshing scenario responses.',
  );

  drawDivider();

  // Persona synopsis table
  writeSubHeading('Representative Persona Synopsis');
  if (!personas.length) {
    writeParagraph('Persona roster has not been generated for this session.');
  } else {
    doc.setFont('times', 'bold');
    doc.setFontSize(10);
    const tableHeaders = ['Persona', 'Demographics', 'Decision', 'Primary Rationale'];
    const columnWidths = [140, 120, 90, contentWidth - 140 - 120 - 90];
    const startX = PAGE_MARGIN;

    // header background
    ensureSpace();
    doc.setFillColor('#E5E7EB');
    doc.rect(startX, cursorY - 12, contentWidth, 20, 'F');
    let colCursor = startX + 6;
    tableHeaders.forEach((header, index) => {
      doc.text(header, colCursor, cursorY);
      colCursor += columnWidths[index];
    });
    cursorY += LINE_HEIGHT;

    doc.setFont('times', 'normal');
    doc.setFontSize(10);
    personas.forEach((persona) => {
      const response = responseIndex[persona.persona_id];
      const demographics = `${persona.age} yrs, ${persona.gender}, ${persona.race}`;
      const decision = response?.decision === 'move' ? 'Supports relocation' : response?.decision === 'stay' ? 'Prefers status quo' : 'Pending';
      const rationale = response?.rationale
        ? response.rationale.length > 140
          ? `${response.rationale.slice(0, 137)}...`
          : response.rationale
        : 'No rationale captured.';

      const rowLines = [
        doc.splitTextToSize(persona.name, columnWidths[0] - 12),
        doc.splitTextToSize(demographics, columnWidths[1] - 12),
        doc.splitTextToSize(decision, columnWidths[2] - 12),
        doc.splitTextToSize(rationale, columnWidths[3] - 12),
      ];
      const maxLines = Math.max(...rowLines.map((lines) => lines.length));

      ensureSpace(maxLines);
      colCursor = startX + 6;
      rowLines.forEach((lines: string[], columnIndex: number) => {
        lines.forEach((line: string, lineIndex: number) => {
          doc.text(line, colCursor, cursorY + lineIndex * LINE_HEIGHT);
        });
        colCursor += columnWidths[columnIndex];
      });
      cursorY += LINE_HEIGHT * maxLines + 6;
    });
  }

  drawDivider();

  // Closing certification
  writeSubHeading('Certification');
  writeParagraph(
    'This memorandum is compiled from census-derived persona modeling and does not constitute a final determination. Findings are advisory and subject to further validation through community engagement and statutory review.',
  );

  ensureSpace(4);
  doc.setFont('times', 'italic');
  doc.text('Prepared by:', PAGE_MARGIN, cursorY);
  doc.setFont('times', 'normal');
  cursorY += LINE_HEIGHT;
  doc.text('BlockQuote Civic Insight Platform - Housing Programs Liaison', PAGE_MARGIN, cursorY);

  doc.save(`blockquote_scenario_${session.session_id}.pdf`);
}
