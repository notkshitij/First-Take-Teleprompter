/**
 * Parses raw script text into structured blocks (speaker headings and paragraphs)
 * with alternating speaker color classes.
 */
export function parseScript(source) {
  if (!source) return [];
  const blocks = [];
  const speakers = new Map();
  let color = '';
  let lines = [];

  const flushParagraph = () => {
    if (!lines.length) return;
    blocks.push({
      type: 'paragraph',
      text: lines.join('\n'),
      className: color,
    });
    lines = [];
  };

  for (const line of source.split(/\r?\n/)) {
    const nameMatch = line.match(/^\s*([\p{L}][\p{L}\p{N} .'-]{0,30}):\s*$/u);
    if (nameMatch) {
      flushParagraph();
      const key = nameMatch[1].toLowerCase();
      if (!speakers.has(key)) {
        speakers.set(key, `speaker-${(speakers.size % 2) + 1}`);
      }
      color = speakers.get(key);
      blocks.push({
        type: 'heading',
        text: nameMatch[1],
        className: color,
      });
    } else if (line.trim()) {
      lines.push(line);
    } else {
      flushParagraph();
    }
  }
  flushParagraph();
  return blocks;
}
