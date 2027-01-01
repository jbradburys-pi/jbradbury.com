import { Fragment } from 'react';
import {
  parseMarkdownBlocks,
  tokenizeInlineMarkdown,
  type MarkdownBlock,
} from '../utils/skillsGallery';

interface SkillMarkdownViewProps {
  markdown: string;
}

function renderInline(text: string) {
  const tokens = tokenizeInlineMarkdown(text);
  return tokens.map((token, idx) => {
    switch (token.type) {
      case 'code':
        return (
          <code
            key={idx}
            className="font-mono text-[12.5px] text-[#FDE68A] bg-[#18222F] border border-[#243244] px-1.5 py-0.5 rounded"
          >
            {token.value}
          </code>
        );
      case 'strong':
        return (
          <strong key={idx} className="font-semibold text-[#F2F6FA]">
            {token.value}
          </strong>
        );
      case 'em':
        return (
          <em key={idx} className="italic text-[#D7E2EE]">
            {token.value}
          </em>
        );
      case 'link':
        return (
          <a
            key={idx}
            href={token.href}
            target={token.href.startsWith('#') ? undefined : '_blank'}
            rel={token.href.startsWith('#') ? undefined : 'noopener noreferrer'}
            className="text-[#38BDF8] hover:text-[#7DD3FC] underline underline-offset-4 transition-colors"
          >
            {token.label}
          </a>
        );
      default:
        return <Fragment key={idx}>{token.value}</Fragment>;
    }
  });
}

function renderBlock(block: MarkdownBlock, key: number) {
  switch (block.type) {
    case 'heading': {
      if (block.level === 1) {
        return (
          <h1
            key={key}
            className="font-display text-2xl sm:text-[26px] font-semibold tracking-[-0.02em] text-[#F2F6FA] pt-2 pb-1 border-b border-[#1E2A38]"
          >
            {renderInline(block.text)}
          </h1>
        );
      }
      if (block.level === 2) {
        return (
          <h2
            key={key}
            className="font-display text-lg sm:text-xl font-semibold tracking-[-0.01em] text-[#E8DFCE] pt-4"
          >
            {renderInline(block.text)}
          </h2>
        );
      }
      if (block.level === 3) {
        return (
          <h3 key={key} className="font-display text-base font-semibold text-[#F2F6FA] pt-3">
            {renderInline(block.text)}
          </h3>
        );
      }
      return (
        <h4
          key={key}
          className="font-mono text-xs uppercase tracking-[0.12em] text-[#9BB0C5] pt-3"
        >
          {renderInline(block.text)}
        </h4>
      );
    }
    case 'paragraph':
      return (
        <p key={key} className="text-[14.5px] leading-[1.75] text-[#C2D0DE]">
          {renderInline(block.text)}
        </p>
      );
    case 'code':
      return (
        <div
          key={key}
          className="rounded-xl overflow-hidden border border-[#243040] bg-[#0B1016]"
        >
          {block.language && (
            <div className="px-3.5 py-1.5 bg-[#121A23] border-b border-[#1E2A38] font-mono text-[10px] uppercase tracking-[0.14em] text-[#8FA4BA]">
              {block.language}
            </div>
          )}
          <pre className="p-4 overflow-x-auto font-mono text-[12.5px] leading-[1.65] text-[#E2EBF4]">
            <code>{block.code}</code>
          </pre>
        </div>
      );
    case 'list': {
      const Tag = block.ordered ? 'ol' : 'ul';
      const listClass = block.ordered
        ? 'list-decimal pl-5 space-y-2 text-[14.5px] leading-[1.7] text-[#C2D0DE]'
        : 'list-disc pl-5 space-y-2 text-[14.5px] leading-[1.7] text-[#C2D0DE] marker:text-[#F59E0B]';
      return (
        <Tag key={key} className={listClass}>
          {block.items.map((item, idx) => (
            <li key={idx}>{renderInline(item)}</li>
          ))}
        </Tag>
      );
    }
    case 'blockquote':
      return (
        <blockquote
          key={key}
          className="border-l-2 border-[#F59E0B]/70 bg-[#16202C]/60 rounded-r-lg pl-4 pr-3.5 py-3 text-[14px] leading-[1.7] text-[#D7E2EE]"
        >
          {block.lines.map((line, idx) => (
            <p key={idx}>{renderInline(line)}</p>
          ))}
        </blockquote>
      );
    case 'table':
      return (
        <div
          key={key}
          className="overflow-x-auto rounded-xl border border-[#243040] bg-[#0D131A]"
        >
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#243040] bg-[#131C26]">
                {block.headers.map((header, idx) => (
                  <th
                    key={idx}
                    className="px-3.5 py-2.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[#9BB0C5] whitespace-nowrap"
                  >
                    {renderInline(header)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2A38]">
              {block.rows.map((row, rIdx) => (
                <tr key={rIdx}>
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3.5 py-2.5 text-[13.5px] text-[#CBD5E1]"
                    >
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'hr':
      return <hr key={key} className="border-[#1E2A38] my-2" />;
  }
}

export function SkillMarkdownView({ markdown }: SkillMarkdownViewProps) {
  const blocks = parseMarkdownBlocks(markdown);

  if (blocks.length === 0) {
    return (
      <p className="text-sm text-[#8FA4BA] italic">
        This skill file has no markdown body content.
      </p>
    );
  }

  return <div className="space-y-4">{blocks.map((block, index) => renderBlock(block, index))}</div>;
}
