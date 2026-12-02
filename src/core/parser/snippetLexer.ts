import { readRegex, readString } from './snippetLexerReaders';

export type Token =
  | { type: 'lbracket' | 'rbracket' | 'lbrace' | 'rbrace' | 'colon' | 'comma'; pos: number }
  | { type: 'string'; value: string; pos: number }
  | { type: 'regex'; pattern: string; flags: string; pos: number }
  | { type: 'number'; value: number; pos: number }
  | { type: 'boolean'; value: boolean; pos: number }
  | { type: 'null'; pos: number }
  | { type: 'ident'; value: string; pos: number };

const PUNCT: Record<string, Token['type']> = {
  '[': 'lbracket',
  ']': 'rbracket',
  '{': 'lbrace',
  '}': 'rbrace',
  ':': 'colon',
  ',': 'comma',
};

// Tokenize JSON or Obsidian LaTeX Suite snippet text without `eval()` or `new Function()`.
export function tokenizeSnippets(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input.charAt(i);
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '/' && input[i + 1] === '/') {
      const nl = input.indexOf('\n', i + 2);
      i = nl === -1 ? input.length : nl + 1;
      continue;
    }
    if (ch === '/' && input[i + 1] === '*') {
      const end = input.indexOf('*/', i + 2);
      if (end === -1) throw new Error(`Unterminated block comment at ${i}`);
      i = end + 2;
      continue;
    }
    const punctType = PUNCT[ch];
    if (punctType) {
      tokens.push({ type: punctType as 'lbracket', pos: i++ });
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      const str = readString(input, i, ch);
      tokens.push({ type: 'string', value: str.value, pos: i });
      i = str.next;
      continue;
    }
    const prevType = tokens[tokens.length - 1]?.type;
    // Treat `/` as a regex literal only in value positions (`:` / `[` / `,`) to avoid confusion elsewhere.
    if (ch === '/' && (prevType === 'colon' || prevType === 'lbracket' || prevType === 'comma')) {
      const rx = readRegex(input, i);
      tokens.push({ type: 'regex', pattern: rx.pattern, flags: rx.flags, pos: i });
      i = rx.next;
      continue;
    }
    if (/[-\d]/.test(ch)) {
      const match = /^-?\d+(?:\.\d+)?/.exec(input.slice(i));
      if (!match) throw new Error(`Unexpected '${ch}' at ${i}`);
      tokens.push({ type: 'number', value: Number(match[0]), pos: i });
      i += match[0].length;
      continue;
    }
    if (/[a-zA-Z_$]/.test(ch)) {
      let end = i + 1;
      while (end < input.length && /[a-zA-Z0-9_$]/.test(input.charAt(end))) end++;
      const word = input.slice(i, end);
      if (word === 'true' || word === 'false') tokens.push({ type: 'boolean', value: word === 'true', pos: i });
      else if (word === 'null') tokens.push({ type: 'null', pos: i });
      else tokens.push({ type: 'ident', value: word, pos: i });
      i = end;
      continue;
    }
    throw new Error(`Unexpected character '${ch}' at position ${i}`);
  }
  return tokens;
}
