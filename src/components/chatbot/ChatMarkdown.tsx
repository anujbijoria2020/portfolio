"use client";

import React from "react";

interface ChatMarkdownProps {
  content: string;
}

function isSafeUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/")
  );
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const tokenRegex =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|https?:\/\/[^\s<)]+)/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-semibold text-neutral-950 dark:text-white">
          {renderInline(token.slice(2, -2), `${key}-b`)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key} className="italic">
          {renderInline(token.slice(1, -1), `${key}-i`)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-neutral-200/80 dark:bg-neutral-800 px-1.5 py-0.5 font-mono text-[11.5px] text-neutral-900 dark:text-neutral-100"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch && isSafeUrl(linkMatch[2])) {
        nodes.push(
          <a
            key={key}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 font-medium text-neutral-900 dark:text-[#FFC83D] hover:opacity-80 break-all"
          >
            {linkMatch[1]}
          </a>
        );
      } else {
        nodes.push(token);
      }
    } else if (token.startsWith("http://") || token.startsWith("https://")) {
      const cleanUrl = token.replace(/[.,;!?]+$/, "");
      const trailingPunctuation = token.slice(cleanUrl.length);
      nodes.push(
        <React.Fragment key={key}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 font-medium text-neutral-900 dark:text-[#FFC83D] hover:opacity-80 break-all"
          >
            {cleanUrl}
          </a>
          {trailingPunctuation}
        </React.Fragment>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const cells = parseTableRow(line);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function renderCellWithBreaks(cell: string, keyPrefix: string): React.ReactNode {
  const parts = cell.split(/<br\s*\/?>/gi);
  return parts.map((part, idx) => (
    <React.Fragment key={`${keyPrefix}-br-${idx}`}>
      {idx > 0 && <br />}
      {renderInline(part.trim(), `${keyPrefix}-p-${idx}`)}
    </React.Fragment>
  ));
}

function renderTextBlocks(block: string, blockKey: string): React.ReactNode {
  const lines = block.split("\n");
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Markdown table
    if (
      trimmed.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|")) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }

      elements.push(
        <div
          key={`${blockKey}-tbl-${i}`}
          className="my-2 overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-800"
        >
          <table className="w-full border-collapse text-left text-[11.5px]">
            <thead className="bg-neutral-200/60 dark:bg-neutral-800/80">
              <tr>
                {headers.map((header, hIdx) => (
                  <th
                    key={hIdx}
                    className="px-2.5 py-1.5 font-semibold text-neutral-900 dark:text-neutral-100 whitespace-nowrap"
                  >
                    {renderCellWithBreaks(header, `${blockKey}-th-${hIdx}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rIdx) => (
                <tr
                  key={rIdx}
                  className="border-t border-neutral-200/80 dark:border-neutral-800/80 align-top"
                >
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-2.5 py-1.5">
                      {renderCellWithBreaks(
                        row[cIdx] ?? "",
                        `${blockKey}-td-${rIdx}-${cIdx}`
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      elements.push(
        <p
          key={`${blockKey}-h-${i}`}
          className="font-semibold text-neutral-950 dark:text-white mt-2 first:mt-0 mb-1"
        >
          {renderInline(headingMatch[2], `${blockKey}-h-${i}`)}
        </p>
      );
      i++;
      continue;
    }

    // Unordered list
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ""));
        i++;
      }
      elements.push(
        <ul
          key={`${blockKey}-ul-${i}`}
          className="my-1.5 list-disc pl-4 space-y-1"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `${blockKey}-uli-${i}-${idx}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      elements.push(
        <ol
          key={`${blockKey}-ol-${i}`}
          className="my-1.5 list-decimal pl-4 space-y-1"
        >
          {items.map((item, idx) => (
            <li key={idx}>{renderInline(item, `${blockKey}-oli-${i}-${idx}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (combine consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,3})\s+/.test(lines[i].trim()) &&
      !/^[-*•]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !(
        lines[i].trim().includes("|") &&
        i + 1 < lines.length &&
        isTableSeparator(lines[i + 1])
      )
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    if (paraLines.length > 0) {
      elements.push(
        <p key={`${blockKey}-p-${i}`} className="my-1.5 first:mt-0 last:mb-0">
          {renderInline(paraLines.join(" "), `${blockKey}-pt-${i}`)}
        </p>
      );
    }
  }

  return elements;
}

export function ChatMarkdown({ content }: ChatMarkdownProps) {
  const segments = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-1.5 break-words">
      {segments.map((segment, index) => {
        if (segment.startsWith("```") && segment.endsWith("```")) {
          const inner = segment.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, "");
          return (
            <pre
              key={`code-${index}`}
              className="my-2 overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-900 dark:bg-black px-3 py-2 font-mono text-[11.5px] leading-relaxed text-neutral-100"
            >
              <code>{inner.trimEnd()}</code>
            </pre>
          );
        }

        return (
          <React.Fragment key={`text-${index}`}>
            {renderTextBlocks(segment, `blk-${index}`)}
          </React.Fragment>
        );
      })}
    </div>
  );
}

