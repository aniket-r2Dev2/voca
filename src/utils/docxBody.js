import { getImportSectionHeading } from './importSections';

const WORD_NAMESPACES = [
  'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  'http://purl.oclc.org/ooxml/wordprocessingml/main'
];
const TYPES = 'http://schemas.openxmlformats.org/package/2006/content-types';

function readXml(xml) {
  if (/<!DOCTYPE/i.test(xml) || xml.split('<', 50001).length > 50000) {
    throw new Error('This document is too complex. Paste the resume text instead.');
  }
  const document = new DOMParser().parseFromString(xml, 'application/xml');
  if (document.getElementsByTagName('parsererror').length) throw new Error('Invalid Word XML. Save a new DOCX copy or paste the text.');
  return document;
}

function readWordText(root, ns, orderedTables) {
  const pieces = [];
  // Skip deleted revisions and alternate renderings of drawings rather than
  // mixing obsolete or duplicate text into the reviewed resume.
  const walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_ELEMENT, {
    acceptNode(node) {
      if (orderedTables?.has(node.parentNode)
          || (node.namespaceURI === ns && ['del', 'moveFrom', 'drawing', 'pict'].includes(node.localName))
          || node.localName === 'AlternateContent') return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });
  let node;
  while ((node = walker.nextNode())) {
    if (node.namespaceURI !== ns) continue;
    switch (node.localName) {
      case 'tbl':
        if (orderedTables?.has(node)) pieces.push('\n', orderedTables.get(node));
        break;
      // A new table cell is a distinct text block, not a continuation of the previous cell.
      case 'tc': pieces.push('\n'); break;
      case 'p': case 'br': case 'cr': pieces.push('\n'); break;
      case 'tab': pieces.push('\t'); break;
      case 't':
        if (node.childElementCount) throw new Error('Invalid Word text. Save a new DOCX copy or paste the text.');
        pieces.push(node.textContent);
        break;
      default: break;
    }
  }
  return pieces.join('');
}

function wordChildren(parent, ns, name) {
  return Array.from(parent.children).filter(node => node.namespaceURI === ns && node.localName === name);
}

function readColumnTable(table, ns) {
  const [grid] = wordChildren(table, ns, 'tblGrid');
  const rows = wordChildren(table, ns, 'tr');
  // Only reorder regular, top-level two-column grids with distinct section headings.
  // Wrapped rows, omitted cells, merges and nested tables keep document order.
  if (!grid || wordChildren(grid, ns, 'gridCol').length !== 2 || rows.length < 2 ||
      table.children.length !== rows.length + 1 + wordChildren(table, ns, 'tblPr').length ||
      table.getElementsByTagNameNS(ns, 'bidiVisual').length) return null;

  const columns = [[], []];
  for (const row of rows) {
    const cells = wordChildren(row, ns, 'tc');
    if (cells.length !== 2 || row.children.length !== cells.length + wordChildren(row, ns, 'trPr').length ||
        ['gridBefore', 'gridAfter', 'tblHeader'].some(name => row.getElementsByTagNameNS(ns, name).length)) return null;
    if (cells.some(cell => ['tbl', 'gridSpan', 'hMerge', 'vMerge'].some(name => cell.getElementsByTagNameNS(ns, name).length))) return null;
    cells.forEach((cell, index) => columns[index].push(readWordText(cell, ns).trim()));
  }
  const headings = columns.map(column => getImportSectionHeading(column[0].split('\n', 1)[0]));
  if (headings.some(heading => !heading) || headings[0] === headings[1]) return null;
  const columnText = columns.map(column => column.filter(Boolean).join('\n'));
  if (columnText.some(text => !text.split('\n').slice(1).some(line => line.trim() && !getImportSectionHeading(line)))) return null;
  return columnText.join('\n');
}

export function extractDocxBody(typesXml, bodyXml) {
  const types = readXml(typesXml);
  const supported = Array.from(types.getElementsByTagNameNS(TYPES, 'Override')).some(entry =>
    entry.getAttribute('PartName') === '/word/document.xml' &&
    entry.getAttribute('ContentType') === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml');
  if (!supported) throw new Error('Choose a standard .docx Word document or paste your resume.');

  const document = readXml(bodyXml);
  const root = document.documentElement;
  const ns = root.namespaceURI;
  const [body] = wordChildren(root, ns, 'body');
  if (!WORD_NAMESPACES.includes(ns) || root.localName !== 'document' || !body) throw new Error('The file has no readable Word document body.');

  const orderedTables = new Map();
  for (const table of wordChildren(body, ns, 'tbl')) {
    const text = readColumnTable(table, ns);
    if (text !== null) orderedTables.set(table, text);
  }
  const source = readWordText(body, ns, orderedTables).trim();
  if (!source) throw new Error('No editable body text was found. Paste the resume text from another copy.');
  if (new Blob([source]).size > 1024 * 1024) throw new Error('The resume text exceeds 1 MiB. Paste a shorter version.');
  return source;
}
