import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
  as?: 'span' | 'div' | 'p';
  breakLongEquations?: boolean;
}

const LONG_RELATION_RE = /(?:=|\\(?:implies|Rightarrow|iff|leq?|geq?|neq?|to)(?![a-zA-Z]))/;

function shouldPromoteToBlock(expr: string, isDisplay: boolean, breakLongEquations: boolean): boolean {
  if (isDisplay || !breakLongEquations) return false;
  const trimmed = expr.trim();
  if (trimmed.includes('\\begin{')) return true;
  return trimmed.length >= 34 && LONG_RELATION_RE.test(trimmed);
}

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/**
 * Safely renders mixed plain text (with light **bold** / *italic* / `code`)
 * and LaTeX math ($$...$$ display and $...$ inline) via KaTeX.
 * Plain text is HTML-escaped BEFORE any markup is inserted.
 */
function renderMathMarkdownToHtml(input: string, breakLongEquations: boolean): string {
  if (!input) return '';
  const mathRegex = /\$\$([\s\S]*?)\$\$|\$([^$]+)\$/g;
  const mathChunks: string[] = [];
  let tokenized = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  // Replace math spans with safe tokens so **bold** / *italic* spanning math still formats cleanly.
  while ((match = mathRegex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      tokenized += escapeHtml(input.slice(lastIndex, match.index));
    }
    const isDisplay = match[1] !== undefined;
    const expr = isDisplay ? match[1] : match[2];
    const promoteToBlock = shouldPromoteToBlock(expr, isDisplay, breakLongEquations);
    let trailingPunct = '';
    if (promoteToBlock && mathRegex.lastIndex < input.length && /^[.,:;]/.test(input[mathRegex.lastIndex])) {
      trailingPunct = input[mathRegex.lastIndex];
      mathRegex.lastIndex += 1;
    }
    const token = `\uE000M${mathChunks.length}\uE001`;
    try {
      const html = katex.renderToString(expr, {
        displayMode: isDisplay,
        throwOnError: false,
        strict: 'ignore',
      });
      if (isDisplay) {
        mathChunks.push(`<span class="math-display-wrap">${html}</span>`);
      } else if (promoteToBlock) {
        const punctHtml = trailingPunct
          ? `<span class="math-block-punct">${escapeHtml(trailingPunct)}</span>`
          : '';
        mathChunks.push(
          `<span class="math-block-line"><span class="math-block-inner">${html}${punctHtml}</span></span>`
        );
      } else {
        mathChunks.push(`<span class="math-inline-wrap">${html}</span>`);
      }
    } catch {
      mathChunks.push(`<code>${escapeHtml(expr)}${escapeHtml(trailingPunct)}</code>`);
    }
    tokenized += token;
    lastIndex = mathRegex.lastIndex;
  }

  if (lastIndex < input.length) {
    tokenized += escapeHtml(input.slice(lastIndex));
  }

  // Format lightweight markdown on already HTML-escaped prose + inert math tokens.
  tokenized = tokenized.replace(/(?<!-)--(?!-)/g, '–');
  tokenized = tokenized.replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>');
  tokenized = tokenized.replace(/(?<!\*)\*([^*\n]+)\*(?!\*)/g, '<em>$1</em>');
  tokenized = tokenized.replace(/`([^`\n]+)`/g, '<code>$1</code>');
  tokenized = tokenized.replace(/\r?\n/g, '<br />');

  return tokenized.replace(/\uE000M(\d+)\uE001/g, (_, idx) => mathChunks[Number(idx)] ?? '');
}

export const MathText: React.FC<MathTextProps> = ({
  text,
  className,
  as = 'span',
  breakLongEquations = false,
}) => {
  const html = useMemo(
    () => renderMathMarkdownToHtml(text, breakLongEquations),
    [text, breakLongEquations]
  );
  const Tag = as;
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
};
