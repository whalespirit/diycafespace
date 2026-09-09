import { describe, expect, it } from 'vitest';
import { parseLegalInline } from '../../src/lib/legal-inline';

describe('legal inline projection', () => {
  it('projects canonical backtick paths as same-origin links instead of literal backticks', () => {
    expect(parseLegalInline('Read `/privacy-policy/` and `/terms/`.')).toEqual([
      { kind: 'text', value: 'Read ' },
      { kind: 'link', value: '/privacy-policy/', href: '/privacy-policy/' },
      { kind: 'text', value: ' and ' },
      { kind: 'link', value: '/terms/', href: '/terms/' },
      { kind: 'text', value: '.' },
    ]);
  });

  it('keeps non-link code as text-safe code tokens', () => {
    expect(parseLegalInline('Use `a < b`.')).toEqual([
      { kind: 'text', value: 'Use ' }, { kind: 'code', value: 'a < b' }, { kind: 'text', value: '.' },
    ]);
  });
});
