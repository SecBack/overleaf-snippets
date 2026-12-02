// Decode a single backslash escape sequence inside a quoted snippet string.
export function decodeEscape(ch: string): string {
  switch (ch) {
    case 'n': return '\n';
    case 't': return '\t';
    case 'r': return '\r';
    case '\\': return '\\';
    case '"': return '"';
    case "'": return "'";
    case '`': return '`';
    // Preserve unknown escapes (e.g., LaTeX `\a` inside unescaped strings) as literal backslash + char.
    default: return '\\' + ch;
  }
}

// Read a single-, double-, or backtick-quoted string literal starting at `start`.
export function readString(input: string, start: number, quote: string): { value: string; next: number } {
  let out = '';
  let i = start + 1;
  while (i < input.length) {
    const ch = input.charAt(i);
    if (ch === quote) return { value: out, next: i + 1 };
    if (ch === '\\') {
      if (i + 1 >= input.length) throw new Error(`Unterminated escape at ${start}`);
      out += decodeEscape(input.charAt(i + 1));
      i += 2;
      continue;
    }
    if ((ch === '\n' || ch === '\r') && quote !== '`') {
      throw new Error(`Unterminated string at ${start}`);
    }
    out += ch;
    i++;
  }
  throw new Error(`Unterminated string at ${start}`);
}

// Read a JavaScript-style `/pattern/flags` regex literal starting at `start`, tracking `[...]` classes.
export function readRegex(input: string, start: number): { pattern: string; flags: string; next: number } {
  let pattern = '';
  let inClass = false;
  let i = start + 1;
  while (i < input.length) {
    const ch = input.charAt(i);
    if (ch === '\n' || ch === '\r') throw new Error(`Unterminated regex at ${start}`);
    if (ch === '\\') {
      if (i + 1 >= input.length) throw new Error(`Unterminated regex escape at ${start}`);
      const next = input.charAt(i + 1);
      // Unescape `\/` to `/` because `new RegExp(pattern)` expects raw `/` without JS literal escaping.
      pattern += next === '/' ? '/' : '\\' + next;
      i += 2;
      continue;
    }
    // Slashes inside `[...]` do not close the regex literal.
    if (ch === '[') inClass = true;
    else if (ch === ']') inClass = false;
    else if (ch === '/' && !inClass) {
      let flags = '';
      let j = i + 1;
      while (j < input.length && /[a-zA-Z]/.test(input.charAt(j))) flags += input.charAt(j++);
      return { pattern, flags, next: j };
    }
    pattern += ch;
    i++;
  }
  throw new Error(`Unterminated regex at ${start}`);
}
