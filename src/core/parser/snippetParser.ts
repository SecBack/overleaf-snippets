import type { Snippet } from '../../shared/types';
import { tokenizeSnippets, type Token } from './snippetLexer';

export { formatSnippetsAsLaTeXSuite } from './snippetFormatter';

export interface ParseResult {
  snippets: Snippet[];
  errors: string[];
}

interface ParsedValue {
  kind: 'string' | 'regex' | 'number' | 'boolean' | 'null';
  value: string | number | boolean | null;
}

class TokenCursor {
  index = 0;
  constructor(private readonly tokens: Token[]) {}

  // Return the current token without advancing the cursor.
  peek(): Token | undefined { return this.tokens[this.index]; }

  // Return the current token and advance the cursor by one.
  next(): Token | undefined { return this.tokens[this.index++]; }
}

// Parse a primitive literal value and reject unsupported JS expressions like function replacements.
function parseValue(cursor: TokenCursor): ParsedValue {
  const tok = cursor.next();
  if (!tok) throw new Error('Unexpected end of input');
  if (tok.type === 'string') return { kind: 'string', value: tok.value };
  if (tok.type === 'regex') return { kind: 'regex', value: tok.pattern };
  if (tok.type === 'number') return { kind: 'number', value: tok.value };
  if (tok.type === 'boolean') return { kind: 'boolean', value: tok.value };
  if (tok.type === 'null') return { kind: 'null', value: null };
  if (tok.type === 'ident') {
    throw new Error(`Unsupported JavaScript expression '${tok.value}' at position ${tok.pos} (function replacements are not allowed)`);
  }
  throw new Error(`Expected value at position ${tok.pos}`);
}

// Parse one `{ trigger, replacement, options, ... }` object into a validated Snippet.
function parseSnippetObject(cursor: TokenCursor, index: number): Snippet {
  const open = cursor.next();
  if (!open || open.type !== 'lbrace') throw new Error(`Expected '{' for snippet #${index + 1}`);
  const fields: Record<string, ParsedValue> = {};

  while (cursor.peek() && cursor.peek()!.type !== 'rbrace') {
    const keyTok = cursor.next()!;
    if (keyTok.type !== 'ident' && keyTok.type !== 'string') {
      throw new Error(`Expected property name at position ${keyTok.pos}`);
    }
    const colon = cursor.next();
    if (!colon || colon.type !== 'colon') throw new Error(`Expected ':' after '${keyTok.value}'`);
    fields[keyTok.value] = parseValue(cursor);
    if (cursor.peek()?.type === 'comma') cursor.next();
  }

  const close = cursor.next();
  if (!close || close.type !== 'rbrace') throw new Error(`Unclosed '{' in snippet #${index + 1}`);

  const trig = fields.trigger;
  const repl = fields.replacement;
  if (!trig || typeof trig.value !== 'string') throw new Error(`Snippet #${index + 1} missing string/regex 'trigger'`);
  if (!repl || typeof repl.value !== 'string') throw new Error(`Snippet #${index + 1} missing string 'replacement'`);

  let options = typeof fields.options?.value === 'string' ? fields.options.value : '';
  // Ensure regex literal triggers automatically carry the `r` flag even if omitted in `options`.
  if (trig.kind === 'regex' && !options.includes('r')) options = 'r' + options;

  if (options.includes('r')) {
    try {
      new RegExp(trig.value);
    } catch (err) {
      throw new Error(`Snippet #${index + 1} invalid regex '${trig.value}': ${(err as Error).message}`);
    }
  }

  return {
    id: typeof fields.id?.value === 'string' && fields.id.value ? fields.id.value : `snip-${index + 1}`,
    trigger: trig.value,
    replacement: repl.value,
    options,
    enabled: typeof fields.enabled?.value === 'boolean' ? fields.enabled.value : true,
    ...(typeof fields.category?.value === 'string' && fields.category.value ? { category: fields.category.value } : {}),
    ...(typeof fields.priority?.value === 'number' ? { priority: fields.priority.value } : {}),
    ...(typeof fields.description?.value === 'string' ? { description: fields.description.value } : {}),
  };
}

// Parse JSON or Obsidian LaTeX Suite array text into Snippets and human-readable validation errors.
export function parseSnippets(input: string): ParseResult {
  const trimmed = input.trim();
  if (!trimmed) return { snippets: [], errors: [] };

  let tokens: Token[];
  try {
    tokens = tokenizeSnippets(trimmed);
  } catch (err) {
    return { snippets: [], errors: [(err as Error).message] };
  }

  const cursor = new TokenCursor(tokens);
  const first = cursor.peek();
  if (!first) return { snippets: [], errors: [] };
  if (first.type !== 'lbracket') {
    return { snippets: [], errors: ['Expected an array starting with "["'] };
  }
  cursor.next();

  const snippets: Snippet[] = [];
  const errors: string[] = [];

  while (cursor.peek() && cursor.peek()!.type !== 'rbracket') {
    try {
      snippets.push(parseSnippetObject(cursor, snippets.length));
    } catch (err) {
      errors.push((err as Error).message);
      break;
    }
    if (cursor.peek()?.type === 'comma') cursor.next();
  }

  if (errors.length === 0) {
    const end = cursor.next();
    if (!end || end.type !== 'rbracket') errors.push('Expected closing "]"');
  }

  return { snippets, errors };
}
