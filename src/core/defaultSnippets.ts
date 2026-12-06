// Curated default math & text snippets grouped by category.
// Several triggers & patterns are adapted from obsidian-latex-suite (MIT License).
import type { Snippet } from '../shared/types';

type RawTuple = [trigger: string, replacement: string, options: string, description?: string, priority?: number];

interface RawGroup {
  category: string;
  items: RawTuple[];
}

// Match a LaTeX symbol (`\mu`, `\alpha`, `\nabla`) or single letter before postfix accents, skipping `\widehat`/`\cdot`/`\vdots` etc.
const ACCENT_TARGET = '\\\\(?!wide|over|under|bigo|dd)[a-zA-Z]{2,}|[a-zA-Z]';

const RAW_GROUPS: RawGroup[] = [
  {
    category: 'Math Openers & Environments',
    items: [
      ['mk', '$$0$', 'tAw', 'Inline math'],
      ['ml', '$$$0$$', 'tAw', 'Large math block (display)'],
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
      ['(?<=[a-zA-Z0-9})\\]\'|])_', '_{$0}$1', 'rmA', 'Subscript braces'],
      ['invs', '^{-1}', 'mA', 'Inverse power'],
      ['([A-Za-z])(\\d)', '[[1]]_{[[2]]}', 'rmA', 'Auto single-digit subscript'],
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
      ['alpha', '\\alpha', 'mAw', 'alpha'], ['beta', '\\beta', 'mAw', 'beta'], ['gamma', '\\gamma', 'mAw', 'gamma'],
      ['Gamma', '\\Gamma', 'mAw', 'Gamma'], ['delta', '\\delta', 'mAw', 'delta'], ['Delta', '\\Delta', 'mAw', 'Delta'],
      ['epsilon', '\\epsilon', 'mAw', 'epsilon'], ['varepsilon', '\\varepsilon', 'mAw', 'varepsilon'], ['zeta', '\\zeta', 'mAw', 'zeta'],
      ['eta', '\\eta', 'mAw', 'eta'], ['theta', '\\theta', 'mAw', 'theta'], ['Theta', '\\Theta', 'mAw', 'Theta'],
      ['vartheta', '\\vartheta', 'mAw', 'vartheta'], ['iota', '\\iota', 'mAw', 'iota'], ['kappa', '\\kappa', 'mAw', 'kappa'],
      ['lambda', '\\lambda', 'mAw', 'lambda'], ['Lambda', '\\Lambda', 'mAw', 'Lambda'], ['mu', '\\mu', 'mAw', 'mu'],
      ['nu', '\\nu', 'mAw', 'nu'], ['xi', '\\xi', 'mAw', 'xi'], ['Xi', '\\Xi', 'mAw', 'Xi'],
      ['pi', '\\pi', 'mAw', 'pi'], ['Pi', '\\Pi', 'mAw', 'Pi'], ['varpi', '\\varpi', 'mAw', 'varpi'],
      ['rho', '\\rho', 'mAw', 'rho'], ['varrho', '\\varrho', 'mAw', 'varrho'], ['sigma', '\\sigma', 'mAw', 'sigma'],
      ['Sigma', '\\Sigma', 'mAw', 'Sigma'], ['varsigma', '\\varsigma', 'mAw', 'varsigma'], ['tau', '\\tau', 'mAw', 'tau'],
      ['upsilon', '\\upsilon', 'mAw', 'upsilon'], ['Upsilon', '\\Upsilon', 'mAw', 'Upsilon'], ['phi', '\\phi', 'mAw', 'phi'],
      ['Phi', '\\Phi', 'mAw', 'Phi'], ['varphi', '\\varphi', 'mAw', 'varphi'], ['chi', '\\chi', 'mAw', 'chi'],
      ['psi', '\\psi', 'mAw', 'psi'], ['Psi', '\\Psi', 'mAw', 'Psi'], ['omega', '\\omega', 'mAw', 'omega'],
      ['Omega', '\\Omega', 'mAw', 'Omega'],
    ],
  },
  {
    category: 'Operators & Relations',
    items: [
      ['oo', '\\infty', 'mA', 'Infinity'], ['!=', '\\neq', 'mA', 'Not equal'],
      ['<=', '\\leq', 'mA', 'Less or equal'], ['>=', '\\geq', 'mA', 'Greater or equal'],
      ['leq', '\\leq', 'mAw', 'Less or equal'], ['geq', '\\geq', 'mAw', 'Greater or equal'],
      ['in', '\\in', 'mAw', 'Element of'],
      ['~=', '\\approx', 'mA', 'Approximately'], ['->', '\\to', 'mA', 'Right arrow'],
      ['=>', '\\implies', 'mA', 'Implies'], ['<=>', '\\iff', 'mA', 'If and only if', 5],
      ['+-', '\\pm', 'mA', 'Plus-minus'], ['xx', '\\times', 'mA', 'Times'],
      ['times', '\\times', 'mAw', 'Times'], ['**', '\\cdot', 'mA', 'Dot product'],
      ['cdot', '\\cdot', 'mAw', 'Dot product', 5], ['...', '\\dots', 'mA', 'Ellipsis'],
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
      ['average', '\\left\\langle $0 \\right\\rangle$1', 'mAw', 'Average / expectation brackets'],
      ['set', '\\{ $0 \\}$1', 'mA', 'Set braces'],
    ],
  },
  {
    category: 'Accents',
    items: [
      [`(${ACCENT_TARGET})hat`, '\\hat{[[1]]}', 'rmAw', 'Hat accent (postfix)'],
      [`(${ACCENT_TARGET})bar`, '\\bar{[[1]]}', 'rmAw', 'Bar accent (postfix)'],
      [`(${ACCENT_TARGET})vec`, '\\vec{[[1]]}', 'rmAw', 'Vector arrow (postfix)'],
      [`(${ACCENT_TARGET})dot`, '\\dot{[[1]]}', 'rmAw', 'Dot accent (postfix)'],
      [`(${ACCENT_TARGET})tilde`, '\\tilde{[[1]]}', 'rmAw', 'Tilde accent (postfix)'],
      ['hat', '\\hat{$0}$1', 'mAw', 'Hat accent'],
      ['bar', '\\bar{$0}$1', 'mAw', 'Bar accent'],
      ['vec', '\\vec{$0}$1', 'mAw', 'Vector arrow'],
      ['dot', '\\dot{$0}$1', 'mAw', 'Dot accent'],
      ['tilde', '\\tilde{$0}$1', 'mAw', 'Tilde accent'],
    ],
  },
  {
    category: 'Fonts & Sets',
    items: [
      ['reals', '\\mathbb{R}', 'mAw', 'Real numbers'], ['naturals', '\\mathbb{N}', 'mAw', 'Natural numbers'],
      ['\\\\?integers', '\\mathbb{Z}', 'rmA', 'Integers'], ['rationals', '\\mathbb{Q}', 'mAw', 'Rationals'],
      ['complex', '\\mathbb{C}', 'mAw', 'Complex numbers'],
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
