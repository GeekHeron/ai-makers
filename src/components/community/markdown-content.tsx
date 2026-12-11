import Link from "next/link";
import type { ReactNode } from "react";
import katex from "katex";
import { cn } from "@/lib/utils";

type Block =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "quote"; text: string }
  | { type: "code"; lang: string; code: string }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "math"; text: string }
  | { type: "hr" };

/** 只允许安全协议，阻断 javascript:/data: 等 XSS 向量。 */
function safeUrl(raw: string): string | null {
  const url = raw.trim();
  if (/^(javascript|data|vbscript|file):/i.test(url)) return null;
  if (/^(https?:\/\/|\/|#|mailto:)/i.test(url)) return url;
  return null;
}

const INLINE_PATTERN =
  /(!\[([^\]]*)\]\(([^)]+)\)|\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`)/g;

function mathHtml(tex: string, displayMode: boolean): string | null {
  try {
    return katex.renderToString(tex, { displayMode, throwOnError: false, trust: false, strict: "ignore" });
  } catch {
    return null;
  }
}

function renderPlainInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let index = 0;
  INLINE_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > cursor) nodes.push(text.slice(cursor, match.index));
    const key = `${keyPrefix}-${index++}`;

    if (match[2] !== undefined && match[3] !== undefined) {
      const href = safeUrl(match[3]);
      nodes.push(
        href ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img loading="lazy" decoding="async" key={key} src={href} alt={match[2] || "图片"} className="my-3 max-h-[420px] w-full rounded-xl object-contain" />
        ) : (
          match[0]
        ),
      );
    } else if (match[4] !== undefined && match[5] !== undefined) {
      const href = safeUrl(match[5]);
      if (!href) {
        nodes.push(match[0]);
      } else if (href.startsWith("/")) {
        nodes.push(
          <Link key={key} href={href} className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-900">
            {match[4]}
          </Link>,
        );
      } else {
        nodes.push(
          <a key={key} href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-2 hover:text-brand-900">
            {match[4]}
          </a>,
        );
      }
    } else if (match[6] !== undefined) {
      nodes.push(<strong key={key} className="font-semibold text-ink-900">{match[6]}</strong>);
    } else if (match[7] !== undefined) {
      nodes.push(<em key={key}>{match[7]}</em>);
    } else if (match[8] !== undefined) {
      nodes.push(
        <code key={key} className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-brand-800">
          {match[8]}
        </code>,
      );
    }

    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

// 公式内部常出现普通括号（如 \(h_i(t)\)），不能用 [^)] 截断；
// 用惰性匹配找到真正的结束标记 \)，保证整段 TeX 被交给 KaTeX。
const INLINE_MATH_PATTERN = /\\\(([\s\S]*?)\\\)/g;

/** 先拆出行内公式 \(...\)，其余文本再走普通 inline 解析。 */
function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let cursor = 0;
  let index = 0;
  INLINE_MATH_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = INLINE_MATH_PATTERN.exec(text)) !== null) {
    if (match.index > cursor) {
      nodes.push(...renderPlainInline(text.slice(cursor, match.index), `${keyPrefix}-t${index}`));
    }
    const key = `${keyPrefix}-m${index++}`;
    const html = mathHtml(match[1] ?? "", false);
    nodes.push(
      html ? (
        <span key={key} dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        match[0]
      ),
    );
    cursor = match.index + match[0].length;
  }

  if (cursor < text.length) nodes.push(...renderPlainInline(text.slice(cursor), `${keyPrefix}-t${index}`));
  return nodes;
}

function isBlockStart(line: string): boolean {
  const value = line.trim();
  return (
    value.startsWith("```") ||
    /^#{1,6}\s+/.test(value) ||
    /^>\s?/.test(value) ||
    /^\s*[-*+]\s+/.test(line) ||
    /^\s*\d+\.\s+/.test(line) ||
    value.startsWith("|") ||
    value.startsWith("\\[") ||
    /^(-{3,}|\*{3,})$/.test(value)
  );
}

function parseBlocks(markdown: string): Block[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";
    if (!line.trim()) {
      i += 1;
      continue;
    }

    if (line.trim().startsWith("```")) {
      const lang = line.trim().slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[i] ?? "");
        i += 1;
      }
      i += 1;
      blocks.push({ type: "code", lang, code: codeLines.join("\n") });
      continue;
    }

    const heading = /^(#{1,6})\s+(.+)$/.exec(line.trim());
    if (heading) {
      blocks.push({ type: "heading", level: heading[1]?.length ?? 1, text: heading[2] ?? "" });
      i += 1;
      continue;
    }

    const displayMath = /^\\\[(.+)\\\]$/.exec(line.trim());
    if (displayMath) {
      blocks.push({ type: "math", text: displayMath[1] ?? "" });
      i += 1;
      continue;
    }

    // GitHub 风格表格：表头行 + 分隔行 + 若干数据行。
    const separator = lines[i + 1]?.trim() ?? "";
    if (line.trim().startsWith("|") && /^\|?[\s|:-]+\|?$/.test(separator) && separator.includes("-")) {
      const splitRow = (row: string): string[] =>
        row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
      const headers = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("|")) {
        rows.push(splitRow(lines[i] ?? ""));
        i += 1;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(line.trim())) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const parts: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i] ?? "")) {
        parts.push((lines[i] ?? "").replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push({ type: "quote", text: parts.join(" ") });
      continue;
    }

    const unordered = /^\s*[-*+]\s+(.+)$/.exec(line);
    const ordered = /^\s*\d+\.\s+(.+)$/.exec(line);
    if (unordered || ordered) {
      const isOrdered = Boolean(ordered);
      const pattern = isOrdered ? /^\s*\d+\.\s+(.+)$/ : /^\s*[-*+]\s+(.+)$/;
      const items: string[] = [];
      while (i < lines.length) {
        const item = pattern.exec(lines[i] ?? "");
        if (!item) break;
        items.push(item[1] ?? "");
        i += 1;
      }
      blocks.push({ type: "list", ordered: isOrdered, items });
      continue;
    }

    const paragraph: string[] = [];
    while (i < lines.length && (lines[i] ?? "").trim() && !isBlockStart(lines[i] ?? "")) {
      paragraph.push((lines[i] ?? "").trim());
      i += 1;
    }
    if (paragraph.length > 0) {
      blocks.push({ type: "paragraph", text: paragraph.join(" ") });
    } else {
      i += 1;
    }
  }
  return blocks;
}

/** 轻量 Markdown 渲染：不注入 HTML，所有内容按 React 节点输出，天然防 XSS。 */
export function MarkdownContent({ content, className }: { content: string; className?: string }) {
  const blocks = parseBlocks(content ?? "");

  return (
    <div className={cn("text-[15px] leading-8 text-ink-700", className)}>
      {blocks.map((block, index) => {
        const key = `block-${index}`;
        if (block.type === "heading") {
          const sizes = ["text-2xl", "text-xl", "text-lg", "text-base", "text-sm", "text-sm"];
          return (
            <h3 key={key} className={cn("mb-3 mt-7 font-bold text-ink-900 first:mt-0", sizes[block.level - 1])}>
              {renderInline(block.text, key)}
            </h3>
          );
        }
        if (block.type === "paragraph") {
          return <p key={key} className="mb-4">{renderInline(block.text, key)}</p>;
        }
        if (block.type === "list") {
          const items = block.items.map((item, itemIndex) => (
            <li key={`${key}-${itemIndex}`} className="mb-1.5 pl-1">{renderInline(item, `${key}-${itemIndex}`)}</li>
          ));
          return block.ordered ? (
            <ol key={key} className="mb-4 ml-5 list-decimal space-y-1">{items}</ol>
          ) : (
            <ul key={key} className="mb-4 ml-5 list-disc space-y-1">{items}</ul>
          );
        }
        if (block.type === "quote") {
          return (
            <blockquote key={key} className="mb-4 rounded-r-xl border-l-4 border-brand-400 bg-brand-50/60 px-4 py-3 text-ink-600">
              {renderInline(block.text, key)}
            </blockquote>
          );
        }
        if (block.type === "code") {
          return (
            <div key={key} className="mb-5 overflow-hidden rounded-xl bg-slate-900">
              {block.lang ? <div className="border-b border-white/10 px-4 py-2 font-mono text-xs text-slate-400">{block.lang}</div> : null}
              <pre className="overflow-x-auto p-4 text-sm leading-6 text-slate-100"><code>{block.code}</code></pre>
            </div>
          );
        }
        if (block.type === "math") {
          const html = mathHtml(block.text, true);
          return (
            <div key={key} className="mb-5 overflow-x-auto rounded-xl bg-slate-50 px-4 py-3 text-ink-800">
              {html ? <span dangerouslySetInnerHTML={{ __html: html }} /> : <span className="font-mono text-sm">{block.text}</span>}
            </div>
          );
        }
        if (block.type === "table") {
          return (
            <div key={key} className="mb-5 overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    {block.headers.map((header, columnIndex) => (
                      <th key={`${key}-h-${columnIndex}`} className="bg-slate-50 px-3 py-2 text-left font-semibold text-ink-800">
                        {renderInline(header, `${key}-h-${columnIndex}`)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {block.rows.map((row, rowIndex) => (
                    <tr key={`${key}-r-${rowIndex}`} className="border-t border-slate-100">
                      {row.map((cell, columnIndex) => (
                        <td key={`${key}-r-${rowIndex}-c-${columnIndex}`} className="px-3 py-2 align-top text-ink-600">
                          {renderInline(cell, `${key}-r-${rowIndex}-c-${columnIndex}`)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }
        return <hr key={key} className="my-6 border-slate-200" />;
      })}
    </div>
  );
}
