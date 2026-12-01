import { leadingFields, splitLines } from "./md-fields";

export type AccountMd = { title: string | null; fields: Record<string, string>; notes: string };

export function parseAccountMd(text: string): AccountMd {
  const { fields, end, heading } = leadingFields(text);
  const { lines, eol } = splitLines(text);
  return { title: heading, fields, notes: lines.slice(end).join(eol).trim() };
}
