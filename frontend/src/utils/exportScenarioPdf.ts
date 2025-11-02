import { jsPDF } from 'jspdf';
import type { Persona, PersonaResponse, SessionDetail } from '../types';

type PersonaResponseIndex = Record<string, PersonaResponse | undefined>;

const PAGE_MARGIN = 48;
const LINE_HEIGHT = 18;

export function exportScenarioPdf(
  detail: SessionDetail,
  responseIndex: PersonaResponseIndex,
): void {
  const doc = new jsPDF({
    unit: 'pt',
    format: 'letter',
  });

  const { session, personas, summary } = detail;
  const reportTitle = `Scenario Report - ${session.city}`;
  const generatedOn = new Date().toLocaleString();
  const contentWidth = doc.internal.pageSize.getWidth() - PAGE_MARGIN * 2;
  const pageHeight = doc.internal.pageSize.getHeight();

  const responses = personas
    .map((persona) => responseIndex[persona.persona_id])
    .filter(Boolean) as PersonaResponse[];

  const totalPersonas = personas.length;
  const moveCount = responses.filter((r) => r.decision === 'move').length;
  const stayCount = responses.filter((r) => r.decision === 'stay').length;

  let cursorY = PAGE_MARGIN;

  const ensureSpace = (lines = 1) => {
    if (cursorY + lines * LINE_HEIGHT > pageHeight - PAGE_MARGIN) {
      doc.addPage();
      cursorY = PAGE_MARGIN;
    }
  };

  const writeHeading = (text: string, size = 18) => {
    ensureSpace();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(size);
    doc.text(text, PAGE_MARGIN, cursorY);
    cursorY += LINE_HEIGHT;
  };

  const writeSubheading = (text: string) => {
    ensureSpace();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(text, PAGE_MARGIN, cursorY);
    cursorY += LINE_HEIGHT;
  };

  const writeParagraph = (text: string) => {
    if (!text) return;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    const wrapped = doc.splitTextToSize(text, contentWidth);
    wrapped.forEach((line: string) => {
      ensureSpace();
      doc.text(line, PAGE_MARGIN, cursorY);
      cursorY += LINE_HEIGHT;
    });
    cursorY += 4;
  };

  const writeList = (items: string[], emptyFallback: string) => {
    if (!items.length) {
      writeParagraph(emptyFallback);
      return;
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    items.forEach((item: string) => {
      const wrapped = doc.splitTextToSize(`- ${item}`, contentWidth);
      wrapped.forEach((line: string) => {
        ensureSpace();
        doc.text(line, PAGE_MARGIN, cursorY);
        cursorY += LINE_HEIGHT;
      });
    });
    cursorY += 4;
  };

  const summarizePersona = (persona: Persona, response?: PersonaResponse) => {
    const decisionLabel = response?.decision === 'move' ? 'Move' : 'Stay';
    const rationale = response?.rationale
      ? response.rationale.length > 160
        ? `${response.rationale.slice(0, 157)}...`
        : response.rationale
      : 'No recorded rationale.';

    const summaryLine = `${persona.name} (${decisionLabel}) - ${persona.age} yrs - ${persona.race} - ${persona.gender}`;
    return [summaryLine, `Reasoning: ${rationale}`];
  };

  writeHeading('BlockQuote Scenario Report');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.text(reportTitle, PAGE_MARGIN, cursorY);
  cursorY += LINE_HEIGHT;
  doc.text(`Session ID: ${session.session_id}`, PAGE_MARGIN, cursorY);
  cursorY += LINE_HEIGHT;
  doc.text(`Generated: ${generatedOn}`, PAGE_MARGIN, cursorY);
  cursorY += LINE_HEIGHT + 6;

  writeSubheading('Snapshot');
  writeParagraph(
    `Personas: ${totalPersonas} - Move: ${moveCount} - Stay: ${stayCount} - City: ${session.city}`,
  );

  writeSubheading('Scenario Narrative');
  writeParagraph(summary?.narrative || 'No narrative available for this scenario.');

  writeSubheading('What resonated');
  writeList(summary?.positives ?? [], 'No positive highlights were captured.');

  writeSubheading('What needs attention');
  writeList(summary?.negatives ?? [], 'No friction points were recorded.');

  writeSubheading('Suggested follow-ups');
  writeList(
    summary?.recommendations ?? [],
    'No recommended follow-up actions were generated.',
  );

  writeSubheading('Persona highlights');
  if (!personas.length) {
    writeParagraph('No personas were generated for this scenario.');
  } else {
    const featured = personas.slice(0, 5);
    featured.forEach((persona) => {
      const personaResponse = responseIndex[persona.persona_id];
      summarizePersona(persona, personaResponse).forEach((line: string) => {
        writeParagraph(line);
      });
      cursorY += 4;
    });
  }

  doc.save(`blockquote_scenario_${session.session_id}.pdf`);
}
