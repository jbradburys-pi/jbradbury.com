import { Check, Copy, ExternalLink, Mail } from 'lucide-react';
import { useState } from 'react';
import {
  CONTACT_EMAIL,
  DOMAIN_NAME,
  GITHUB_PROFILE_URL,
  GITHUB_USERNAME,
} from '../utils/appCatalog';

interface AboutFooterProps {
  onOpenManage: () => void;
  onExportAppsJs: () => void;
}

export function AboutFooter({ onOpenManage, onExportAppsJs }: AboutFooterProps) {
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <>
      <section
        id="about"
        className="border-t border-[#E4E6EB] bg-[#FAFAFB] py-16 lg:py-24"
      >
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.02em] text-[#111315]">
              About J. Bradbury
            </h2>
          </div>
          <div className="lg:col-span-7">
            <p className="text-base leading-[1.7] text-[#525866] max-w-[62ch]">
              Personal portfolio and app index for {DOMAIN_NAME}, gathering projects created in Google AI Studio and repositories hosted under{' '}
              <a
                href={GITHUB_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#111315] font-medium underline underline-offset-4 decoration-[#C5C9D3] hover:text-[#1D4ED8] hover:decoration-[#1D4ED8] transition-colors"
              >
                github.com/{GITHUB_USERNAME}
              </a>
              .
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
              >
                <Mail className="w-4 h-4" />
                {CONTACT_EMAIL}
              </a>
              <button
                type="button"
                onClick={copyEmail}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#111315] bg-white border border-[#DCE0E8] rounded-lg hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    Copy Email
                  </>
                )}
              </button>
              <a
                href={GITHUB_PROFILE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-[#111315] bg-white border border-[#DCE0E8] rounded-lg hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0"
              >
                GitHub
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E4E6EB] bg-white py-10">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-[#525866]">
          <p>
            © 2026 J. Bradbury <span aria-hidden="true" className="mx-1.5">·</span>{' '}
            <span className="text-[#111315] font-medium">{DOMAIN_NAME}</span>
          </p>
          <div className="flex flex-wrap items-center gap-5">
            <a href="#apps" className="hover:text-[#111315] transition-colors">
              Apps
            </a>
            <a href="#hosting" className="hover:text-[#111315] transition-colors">
              Hosting
            </a>
            <a
              href={GITHUB_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#111315] transition-colors"
            >
              GitHub
            </a>
            <button
              type="button"
              onClick={onOpenManage}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              Manage Apps
            </button>
            <button
              type="button"
              onClick={onExportAppsJs}
              className="hover:text-[#111315] transition-colors cursor-pointer"
            >
              Export apps.js
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
