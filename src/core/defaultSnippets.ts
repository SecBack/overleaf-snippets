// Curated default math & text snippets grouped by category.
// Several triggers & patterns are adapted from obsidian-latex-suite (MIT License).
import type { Snippet } from '../shared/types';

type RawTuple = [trigger: string, replacement: string, options: string, description?: string, priority?: number];

interface RawGroup {
  category: string;
  items: RawTuple[];
}

const RAW_GROUPS: RawGroup[] = [
  {
    category: 'Math Openers & Environments',
    items: [
      ['mk', '$$0$', 'tAw', 'Inline math'],
      ['dm', '$$\n$0\n$$', 'tAw', 'Display math'],
      ['ali', '\\begin{align*}\n\t$0\n\\end{align*}', 'tw', 'Align* environment'],
      ['eq', '\\begin{equation}\n\t$0\n\\end{equation}', 'tw', 'Equation environment'],
      ['pmat', '\\begin{pmatrix}\n\t$0\n\\end{pmatrix}', 'mA', 'Parenthesized matrix'],
      ['bmat', '\\begin{bmatrix}\n\t$0\n\\end{bmatrix}', 'mA', 'Bracketed matrix'],
      ['cases', '\\begin{cases}\n\t$0\n\\end{cases}', 'mA', 'Cases environment'],
    ],
  },
  {
    category: 'Fractions & Roots',
    items: [
      ['//', '\\frac{$0}{$1}$2', 'mA', 'Fraction template', 10],
      ['sq', '\\sqrt{$0}$1', 'mA', 'Square root'],
    ],
  },
  {
    category: 'Powers & Subscripts',
    items: [
      ['sr', '^{2}', 'mA', 'Squared'],
      ['cb', '^{3}', 'mA', 'Cubed'],
      ['rd', '^{$0}$1', 'mA', 'Superscript (exponent)'],
      ['td', '^{$0}$1', 'mA', 'Superscript'],
      ['__', '_{$0}$1', 'mA', 'Subscript'],
      ['invs', '^{-1}', 'mA', 'Inverse power'],
      ['([A-Za-z])(\\d)', '[[1]]_{[[2]]}', 'rmA', 'Auto single-digit subscript'],
      ['([A-Za-z])_(\\d\\d)', '[[1]]_{[[2]]}', 'rmA', 'Auto two-digit subscript'],
      ['xnn', 'x_{n}', 'mA', 'x_n'],
      ['ynn', 'y_{n}', 'mA', 'y_n'],
      ['xii', 'x_{i}', 'mA', 'x_i'],
      ['yii', 'y_{i}', 'mA', 'y_i'],
      ['xjj', 'x_{j}', 'mA', 'x_j'],
      ['yjj', 'y_{j}', 'mA', 'y_j'],
    ],
  },
  {
    category: 'Greek Letters',
    items: [
      ['@a', '\\alpha', 'mA', 'alpha'], ['@b', '\\beta', 'mA', 'beta'],
      ['@g', '\\gamma', 'mA', 'gamma'], ['@G', '\\Gamma', 'mA', 'Gamma'],
      ['@d', '\\delta', 'mA', 'delta'], ['@D', '\\Delta', 'mA', 'Delta'],
      ['@e', '\\epsilon', 'mA', 'epsilon'], [':e', '\\varepsilon', 'mA', 'varepsilon'],
      ['@z', '\\zeta', 'mA', 'zeta'], ['@t', '\\theta', 'mA', 'theta'],
      ['@T', '\\Theta', 'mA', 'Theta'], ['@k', '\\kappa', 'mA', 'kappa'],
      ['@l', '\\lambda', 'mA', 'lambda'], ['@L', '\\Lambda', 'mA', 'Lambda'],
      ['@m', '\\mu', 'mA', 'mu'], ['@n', '\\nu', 'mA', 'nu'],
      ['@p', '\\pi', 'mA', 'pi'], ['@r', '\\rho', 'mA', 'rho'],
      ['@s', '\\sigma', 'mA', 'sigma'], ['@S', '\\Sigma', 'mA', 'Sigma'],
      ['@f', '\\phi', 'mA', 'phi'], [':f', '\\varphi', 'mA', 'varphi'],
      ['@c', '\\chi', 'mA', 'chi'], ['@y', '\\psi', 'mA', 'psi'],
      ['@o', '\\omega', 'mA', 'omega'], ['@O', '\\Omega', 'mA', 'Omega'],
    ],
  },
  {
    category: 'Operators & Relations',
    items: [
      ['oo', '\\infty', 'mA', 'Infinity'], ['!=', '\\neq', 'mA', 'Not equal'],
      ['<=', '\\leq', 'mA', 'Less or equal'], ['>=', '\\geq', 'mA', 'Greater or equal'],
      ['~=', '\\approx', 'mA', 'Approximately'], ['->', '\\to', 'mA', 'Right arrow'],
      ['=>', '\\implies', 'mA', 'Implies'], ['<=>', '\\iff', 'mA', 'If and only if', 5],
      ['+-', '\\pm', 'mA', 'Plus-minus'], ['xx', '\\times', 'mA', 'Times'],
      ['**', '\\cdot', 'mA', 'Dot product'], ['...', '\\dots', 'mA', 'Ellipsis'],
    ],
  },
  {
    category: 'Calculus & Functions',
    items: [
      ['sum', '\\sum_{$0}^{$1}$2', 'mA', 'Summation'],
      ['prod', '\\prod_{$0}^{$1}$2', 'mA', 'Product'],
      ['lim', '\\lim_{$0 \\to $1}$2', 'mA', 'Limit'],
      ['int', '\\int $0 \\, d$1', 'm', 'Indefinite integral'],
      ['dint', '\\int_{$0}^{$1} $2 \\, d$3', 'mA', 'Definite integral', 5],
      ['part', '\\frac{\\partial $0}{\\partial $1}$2', 'mA', 'Partial derivative'],
      ['ddx', '\\frac{d$0}{dx}$1', 'mA', 'Derivative d/dx'],
      ['grad', '\\nabla', 'mA', 'Nabla / gradient'],
      ['(sin|cos|tan|cot|sec|csc|arcsin|arccos|arctan|sinh|cosh|tanh|ln|log|exp|det|max|min|sup|inf)', '\\[[1]]', 'rmAw', 'Auto-backslash standard functions'],
    ],
  },
  {
    category: 'Delimiters',
    items: [
      ['lr(', '\\left( $0 \\right)$1', 'mA', 'Left/right parens'],
      ['lr[', '\\left[ $0 \\right]$1', 'mA', 'Left/right brackets'],
      ['lr{', '\\left\\{ $0 \\right\\}$1', 'mA', 'Left/right braces'],
      ['lr|', '\\left| $0 \\right|$1', 'mA', 'Left/right bars'],
      ['lra', '\\langle $0 \\rangle$1', 'mA', 'Angle brackets'],
      ['set', '\\{ $0 \\}$1', 'mA', 'Set braces'],
    ],
  },
  {
    category: 'Accents',
    items: [
      ['([a-zA-Z])hat', '\\hat{[[1]]}', 'rmA', 'Hat accent'],
      ['([a-zA-Z])bar', '\\bar{[[1]]}', 'rmA', 'Bar accent'],
      ['([a-zA-Z])vec', '\\vec{[[1]]}', 'rmA', 'Vector arrow'],
      ['([a-zA-Z])dot', '\\dot{[[1]]}', 'rmA', 'Dot accent'],
      ['([a-zA-Z])tilde', '\\tilde{[[1]]}', 'rmA', 'Tilde accent'],
    ],
  },
  {
    category: 'Fonts & Sets',
    items: [
      ['RR', '\\mathbb{R}', 'mA', 'Real numbers'], ['NN', '\\mathbb{N}', 'mA', 'Natural numbers'],
      ['ZZ', '\\mathbb{Z}', 'mA', 'Integers'], ['QQ', '\\mathbb{Q}', 'mA', 'Rationals'],
      ['CC', '\\mathbb{C}', 'mA', 'Complex numbers'],
      ['mcal', '\\mathcal{$0}$1', 'mA', 'Calligraphic font'],
      ['bf', '\\mathbf{$0}$1', 'mAw', 'Math bold'],
      ['mbf', '\\mathbf{$0}$1', 'mA', 'Math bold'],
      ['mrm', '\\mathrm{$0}$1', 'mA', 'Math roman'],
      ['tt', '\\text{$0}$1', 'mA', 'Text inside math'],
    ],
  },
];

export const DEFAULT_CATEGORIES: string[] = RAW_GROUPS.map((g) => g.category);

// Flatten grouped snippet tuples into normalized Snippet objects with stable sequential IDs.
function buildDefaultSnippets(): Snippet[] {
  let nextId = 1;
  return RAW_GROUPS.flatMap((group) =>
    group.items.map(([trigger, replacement, options, description, priority]) => ({
      id: `default-${nextId++}`,
      trigger,
      replacement,
      options,
      enabled: true,
      category: group.category,
      ...(description ? { description } : {}),
      ...(priority !== undefined ? { priority } : {}),
    })),
  );
}

export const DEFAULT_SNIPPETS: Snippet[] = buildDefaultSnippets();
