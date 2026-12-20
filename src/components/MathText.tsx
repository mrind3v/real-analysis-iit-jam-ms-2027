import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
  as?: 'span' | 'div' | 'p';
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
function renderMathMarkdownToHtml(input: string): string {
  if (!input) return '';
  const mathRegex = /\$\$([\s\S]*?)\$\$|\$([^$]+)\$/g;
  let result = '';
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const formatProse = (segment: string) => {
    let safe = escapeHtml(segment);
    safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    safe = safe.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>');
    safe = safe.replace(/`([^`]+)`/g, '<code>$1</code>');
    safe = safe.replaceAll('\n', '<br />');
    return safe;
  };

  while ((match = mathRegex.exec(input)) !== null) {
    if (match.index > lastIndex) {
      result += formatProse(input.slice(lastIndex, match.index));
    }
    const isDisplay = match[1] !== undefined;
    const expr = isDisplay ? match[1] : match[2];
    try {
      const html = katex.renderToString(expr, {
        displayMode: isDisplay,
        throwOnError: false,
        strict: 'ignore',
      });
      result += isDisplay
        ? `<span class="math-display-wrap">${html}</span>`
        : `<span class="math-inline-wrap">${html}</span>`;
    } catch {
      result += `<code>${escapeHtml(expr)}</code>`;
    }
    lastIndex = mathRegex.lastIndex;
  }

  if (lastIndex < input.length) {
    result += formatProse(input.slice(lastIndex));
  }
  return result;
}

export const MathText: React.FC<MathTextProps> = ({ text, className, as = 'span' }) => {
  const html = useMemo(() => renderMathMarkdownToHtml(text), [text]);
  const Tag = as;
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: html }} />;
};
