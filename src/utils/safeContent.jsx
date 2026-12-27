import { Fragment } from 'react';

// Render the tiny **bold** subset used by assistant messages without parsing
// or injecting HTML. React escapes every text segment, including server and
// user supplied content.
export function SafeBoldText({ text, strongClassName, strongStyle }) {
  const parts = String(text ?? '').split(/(\*\*.+?\*\*)/gs);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={index} className={strongClassName} style={strongStyle}>
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

const HEADING = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/;
const RULE = /^\s*([-*_])(\s*\1){2,}\s*$/;
const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBERED = /^\s*(\d+)[.)]\s+(.*)$/;
const FENCE = /^\s*```/;
const TABLE_DIVIDER = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

const tableCells = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim());

function parseBlocks(text) {
  const lines = String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  let open = null; // the paragraph or list still accepting lines

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    let match;
    if (!line.trim()) {
      open = null;
    } else if (FENCE.test(line)) {
      const code = [];
      for (i += 1; i < lines.length && !FENCE.test(lines[i]); i += 1) code.push(lines[i]);
      blocks.push({ type: 'code', text: code.join('\n') });
      open = null;
    } else if (line.includes('|') && TABLE_DIVIDER.test(lines[i + 1] ?? '') && lines[i + 1].includes('|')) {
      const table = { type: 'table', head: tableCells(line), rows: [] };
      for (i += 2; i < lines.length && lines[i].includes('|'); i += 1) table.rows.push(tableCells(lines[i]));
      i -= 1;
      blocks.push(table);
      open = null;
    } else if ((match = line.match(HEADING))) {
      blocks.push({ type: 'heading', text: match[1] });
      open = null;
    } else if (RULE.test(line)) {
      blocks.push({ type: 'rule' });
      open = null;
    } else if ((match = line.match(BULLET))) {
      if (open?.type !== 'ul') blocks.push(open = { type: 'ul', items: [] });
      open.items.push(match[1]);
    } else if ((match = line.match(NUMBERED))) {
      if (open?.type !== 'ol') blocks.push(open = { type: 'ol', start: Number(match[1]), items: [] });
      open.items.push(match[2]);
    } else if (open?.items && /^\s+/.test(line)) {
      open.items[open.items.length - 1] += `\n${line.trim()}`;
    } else if (open?.type === 'p') {
      open.text += `\n${line}`;
    } else {
      blocks.push(open = { type: 'p', text: line });
    }
  }
  return blocks;
}

function Inline({ text, strongStyle }) {
  return String(text).split(/(`[^`\n]+`)/g).map((part, index) => (
    part.length > 2 && part.startsWith('`') && part.endsWith('`')
      ? <code key={index}>{part.slice(1, -1)}</code>
      : <SafeBoldText key={index} text={part} strongStyle={strongStyle} />
  ));
}

// The Markdown subset assistant replies use (headings, lists, tables, bold,
// code), built from React elements only, so reply text is always escaped.
export function SafeMarkdown({ text, strongStyle }) {
  const inline = (value) => <Inline text={value} strongStyle={strongStyle} />;
  return parseBlocks(text).map((block, index) => {
    if (block.type === 'heading') return <h3 key={index}>{inline(block.text)}</h3>;
    if (block.type === 'rule') return <hr key={index} />;
    if (block.type === 'code') return <pre key={index} dir="ltr"><code>{block.text}</code></pre>;
    if (block.type === 'ul' || block.type === 'ol') {
      const List = block.type;
      return (
        <List key={index} start={block.start}>
          {block.items.map((item, n) => <li key={n}>{inline(item)}</li>)}
        </List>
      );
    }
    if (block.type === 'table') {
      return (
        <div key={index} className="md-table">
          <table>
            <thead><tr>{block.head.map((cell, n) => <th key={n}>{inline(cell)}</th>)}</tr></thead>
            <tbody>
              {block.rows.map((row, r) => <tr key={r}>{row.map((cell, n) => <td key={n}>{inline(cell)}</td>)}</tr>)}
            </tbody>
          </table>
        </div>
      );
    }
    return <p key={index}>{inline(block.text)}</p>;
  });
}
