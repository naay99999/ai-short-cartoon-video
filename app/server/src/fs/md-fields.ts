const FIELD = /^([A-Z][A-Za-z ]*):\s*(.*)$/;
const HEADING = /^#\s+(.+)$/;
export const CONTINUATION = /^[ \t]+\S/;

export type Leading = { fields: Record<string, string>; end: number; heading: string | null };

export function splitLines(text: string): { lines: string[]; eol: string } {
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  return { lines: text.split(eol), eol };
}

/** The `Key: value` lines at the top of a markdown file (after one optional `# heading` and blank lines). Never throws. */
export function leadingFields(text: string): Leading {
  const { lines } = splitLines(text);
  const fields: Record<string, string> = {};
  let heading: string | null = null;
  let i = 0;
  const skipBlank = () => {
    while (i < lines.length && lines[i]!.trim() === "") i++;
  };
  skipBlank();
  const h = lines[i]?.match(HEADING);
  if (h) {
    heading = h[1]!.trim();
    i++;
    skipBlank();
  }
  let end = 0;
  let last: string | null = null;
  for (; i < lines.length; i++) {
    const line = lines[i]!;
    const m = line.match(FIELD);
    if (m) {
      last = m[1]!.trim();
      fields[last] = m[2]!.trim();
    } else if (last !== null && CONTINUATION.test(line)) {
      // an indented line continues the field above (long values wrapped by hand)
      fields[last] = `${fields[last]} ${line.trim()}`.trim();
    } else break;
    end = i + 1;
  }
  return { fields, end, heading };
}
