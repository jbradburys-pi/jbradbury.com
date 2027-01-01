import { Check, Copy, Download, FileText, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useDialogFocusTrap } from '../hooks/useDialogFocusTrap';
import { stripDuplicateTitleHeading, type SkillDocument } from '../utils/skillsGallery';
import { SkillMarkdownView } from './SkillMarkdownView';

interface SkillReviewModalProps {
  skill: SkillDocument | null;
  onClose: () => void;
}

export function SkillReviewModal({ skill, onClose }: SkillReviewModalProps) {
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const copySlugTimerRef = useRef<number | null>(null);

  useDialogFocusTrap(Boolean(skill), drawerRef, onClose);

  useEffect(() => {
    setCopied(false);
    setCopiedSlug(false);
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      if (copySlugTimerRef.current !== null) {
        window.clearTimeout(copySlugTimerRef.current);
      }
    };
  }, [skill]);

  if (!skill) return null;

  const writeClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
    }
  };

  const handleCopyRaw = async () => {
    await writeClipboard(skill.rawMarkdown);
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 1800);
  };

  const handleCopySlug = async () => {
    await writeClipboard(`@${skill.slug}`);
    setCopiedSlug(true);
    if (copySlugTimerRef.current !== null) {
      window.clearTimeout(copySlugTimerRef.current);
    }
    copySlugTimerRef.current = window.setTimeout(() => setCopiedSlug(false), 1800);
  };

  const handleDownload = () => {
    const blob = new Blob([skill.rawMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = skill.filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="skill-review-title"
      data-testid="skill-review-modal"
      className="fixed inset-0 z-50 flex justify-end bg-[#05080C]/75 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        ref={drawerRef}
        tabIndex={-1}
        className="relative w-full max-w-2xl h-full flex flex-col bg-[#111922] border-l border-[#2A394C] shadow-2xl focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 flex items-center justify-between gap-4 px-5 sm:px-7 py-4 bg-[#111922]/96 border-b border-[#1E2A38]">
          <div className="flex items-center gap-2 min-w-0 font-mono text-xs text-[#9BB0C5]">
            <FileText className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
            <span className="truncate text-[#E8DFCE]">{skill.filename}</span>
            <span aria-hidden="true" className="text-[#4C5F73]">
              ·
            </span>
            <span className="text-[#8FA4BA] capitalize shrink-0">{skill.source}</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close skill review"
            data-testid="skill-review-close"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#9BB0C5] hover:text-[#F2F6FA] hover:bg-[#1D2835] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6">
          <header className="pb-6 border-b border-[#1E2A38]">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-2.5 py-1 text-[11px] font-mono font-medium rounded-md border border-[#38BDF8]/35 bg-[#38BDF8]/10 text-[#7DD3FC]">
                {skill.category}
              </span>
              <button
                type="button"
                onClick={handleCopySlug}
                data-testid="skill-copy-slug"
                title={`Copy @${skill.slug} invocation tag`}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono rounded-md border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                  copiedSlug
                    ? 'border-[#34D399]/50 bg-[#34D399]/15 text-[#34D399]'
                    : 'border-[#F59E0B]/35 bg-[#F59E0B]/10 text-[#FBBF24] hover:border-[#F59E0B]/70'
                }`}
              >
                {copiedSlug ? (
                  <>
                    <Check className="w-3 h-3" aria-hidden="true" />
                    Copied @{skill.slug}
                  </>
                ) : (
                  <>@{skill.slug}</>
                )}
              </button>
              {skill.version && (
                <span className="px-2.5 py-1 text-[11px] font-mono rounded-md border border-[#34D399]/35 bg-[#34D399]/10 text-[#34D399]">
                  v{skill.version}
                </span>
              )}
            </div>

            <h2
              id="skill-review-title"
              className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#F2F6FA]"
            >
              {skill.name}
            </h2>

            {skill.description && (
              <p className="mt-2.5 text-[15px] leading-[1.65] text-[#9BB0C5]">
                {skill.description}
              </p>
            )}

            {skill.tags.length > 0 ? (
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                {skill.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 text-[11px] font-mono text-[#C7D4E2] bg-[#1A2532] border border-[#243244] rounded"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            ) : skill.sections.length > 0 ? (
              <div className="mt-4 flex flex-wrap items-center gap-1.5">
                {skill.sections.map((section) => (
                  <span
                    key={section}
                    className="px-2 py-0.5 text-[11px] font-mono text-[#C7D4E2] bg-[#1A2532] border border-[#243244] rounded"
                  >
                    {section}
                  </span>
                ))}
              </div>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyRaw}
                data-testid="skill-copy-raw"
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A] ${
                  copied
                    ? 'bg-[#34D399] text-[#0D1218]'
                    : 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#0D1218]'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    Copy Raw Markdown
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                data-testid="skill-download-md"
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#E8DFCE] bg-[#16202C] border border-[#2C3C4E] rounded-lg hover:border-[#F59E0B] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Download .md
              </button>
            </div>
          </header>

          <article className="pt-6 pb-8">
            <SkillMarkdownView
              markdown={stripDuplicateTitleHeading(skill.bodyMarkdown, skill.name)}
            />
          </article>
        </div>
      </div>
    </div>,
    document.body
  );
}
