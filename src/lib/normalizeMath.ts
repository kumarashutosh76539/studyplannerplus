/**
 * Normalize common non-LaTeX math expressions emitted by AI into proper
 * KaTeX-compatible LaTeX, so they render as real math instead of code-like text.
 *
 * Examples handled:
 *   sqrt(x+1)       -> $\sqrt{x+1}$
 *   √(2)            -> $\sqrt{2}$
 *   x^2, x^{n+1}    -> $x^{2}$ (only when not already inside $...$)
 *   a/b inside math contexts is left alone (too risky to auto-replace)
 *   \frac{a}{b}     -> already LaTeX, wrapped in $...$ if bare
 *
 * Already-delimited math ($...$, $$...$$, \( \), \[ \]) is left untouched.
 */

const MATH_DELIM_RE = /(\${1,2}[^$]+\${1,2}|\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/g;

const wrap = (s: string) => `$${s}$`;

const transformOutsideMath = (text: string): string => {
  let out = text;

  // sqrt(expr) -> \sqrt{expr}   (balanced single-paren depth)
  out = out.replace(/\bsqrt\s*\(([^()]+)\)/gi, (_, inner) => wrap(`\\sqrt{${inner.trim()}}`));

  // √(expr) or √expr   (expr until whitespace / punctuation)
  out = out.replace(/√\s*\(([^()]+)\)/g, (_, inner) => wrap(`\\sqrt{${inner.trim()}}`));
  out = out.replace(/√\s*([0-9a-zA-Z]+)/g, (_, inner) => wrap(`\\sqrt{${inner}}`));

  // x^{...} bare -> $x^{...}$
  out = out.replace(/([a-zA-Z0-9)])\^\{([^}]+)\}/g, (_, base, exp) => wrap(`${base}^{${exp}}`));
  // x^digit or x^letter (single token)
  out = out.replace(/([a-zA-Z0-9)])\^(-?[a-zA-Z0-9]+)/g, (_, base, exp) => wrap(`${base}^{${exp}}`));

  // Subscript x_2 -> $x_{2}$
  out = out.replace(/([a-zA-Z])_\{([^}]+)\}/g, (_, base, sub) => wrap(`${base}_{${sub}}`));
  out = out.replace(/([a-zA-Z])_([0-9a-zA-Z]+)/g, (_, base, sub) => wrap(`${base}_{${sub}}`));

  // Common bare LaTeX commands → wrap in $...$
  out = out.replace(/(\\(?:frac|sqrt|sum|int|lim|pi|theta|alpha|beta|gamma|delta|infty|geq|leq|neq|times|div|cdot)\{[^{}]*\}(\{[^{}]*\})?)/g, (m) => wrap(m));
  out = out.replace(/(\\(?:pi|theta|alpha|beta|gamma|delta|infty|geq|leq|neq|times|div|cdot))(?![a-zA-Z])/g, (m) => wrap(m));

  return out;
};

export const normalizeMath = (input: string): string => {
  if (!input) return input;

  // Unwrap $...$ that contains only plain numeric content (digits, %, commas,
  // dots, hyphens, ranges, spaces). The AI sometimes wraps bare numbers like
  // "2.5%" or "300-350" in $...$, leaving stray dollar signs on screen.
  // Only unwrap when the contents contain no LaTeX/math-specific characters.
  input = input.replace(/\$([^$\n]{1,40})\$/g, (full, inner) => {
    if (/[\\^_{}=+]/.test(inner)) return full; // looks like real math
    if (/[a-zA-Z]/.test(inner)) return full; // contains variable letters
    if (/^[\s\d.,%\-–—:/]+$/.test(inner)) return inner; // pure numeric/punct
    return full;
  });

  // Split into segments: already-delimited math (kept) vs everything else (transform)
  const parts: string[] = [];
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  const re = new RegExp(MATH_DELIM_RE.source, "g");
  while ((m = re.exec(input)) !== null) {
    if (m.index > lastIndex) {
      parts.push(transformOutsideMath(input.slice(lastIndex, m.index)));
    }
    parts.push(m[0]);
    lastIndex = m.index + m[0].length;
  }
  if (lastIndex < input.length) {
    parts.push(transformOutsideMath(input.slice(lastIndex)));
  }
  return parts.join("");
};
