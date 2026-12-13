export function buildCues(source) {
  return source.split(/\r?\n/).flatMap((line) => {
    const words = line.match(/\S+/g) ?? [];
    const speaker = line.match(/^\s*[\p{L}][\p{L}\p{N} .'-]{0,30}:\s*/u);
    const nameLength = speaker?.[0].trim().split(/\s+/).length ?? 0;
    const cues = [];
    for (let start = 0; start < words.length;) {
      let end = Math.min(start + 5, words.length);
      if (!start) end = Math.max(end, nameLength);
      for (let split = start + 3; split < end; split++) {
        if ((start || split > nameLength) && /[,.!?;:…]$/.test(words[split - 1])) {
          end = split;
          break;
        }
      }
      cues.push(words.slice(start, end).join(' '));
      start = end;
    }
    return cues;
  });
}
