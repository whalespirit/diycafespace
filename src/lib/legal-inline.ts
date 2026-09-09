export type InlinePart = { kind: 'text'; value: string } | { kind: 'code'; value: string } | { kind: 'link'; value: string; href: string };

const internalLinks: Record<string, string> = { '/privacy-policy/': '/privacy-policy/', '/terms/': '/terms/' };

export function parseLegalInline(source: string): InlinePart[] {
  const parts: InlinePart[] = [];
  const token = /`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/g;
  let cursor = 0;
  for (const match of source.matchAll(token)) {
    if (match.index! > cursor) parts.push({ kind: 'text', value: source.slice(cursor, match.index) });
    const value = match[1] ?? match[2];
    const href = match[3] ?? internalLinks[value];
    parts.push(href && /^(?:\/|https?:\/\/)/.test(href) ? { kind: 'link', value, href } : match[1] ? { kind: 'code', value } : { kind: 'text', value });
    cursor = match.index! + match[0].length;
  }
  if (cursor < source.length) parts.push({ kind: 'text', value: source.slice(cursor) });
  return parts;
}
