import { Check, Copy, Download } from 'lucide-react';
import { useState } from 'react';
import { DOMAIN_NAME, GITHUB_PAGES_HOST, GITHUB_USERNAME } from '../utils/appCatalog';

interface HostingSectionProps {
  onExportAppsJs: () => void;
  onOpenManage: () => void;
}

const DNS_RECORDS = [
  { type: 'A', host: '@', value: '185.199.108.153' },
  { type: 'A', host: '@', value: '185.199.109.153' },
  { type: 'A', host: '@', value: '185.199.110.153' },
  { type: 'A', host: '@', value: '185.199.111.153' },
  { type: 'CNAME', host: 'www', value: GITHUB_PAGES_HOST },
];

export function HostingSection({
  onExportAppsJs,
  onOpenManage,
}: HostingSectionProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  return (
    <section
      id="hosting"
      className="border-t border-[#E4E6EB] bg-white py-16 lg:py-24"
    >
      <div className="max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5">
            <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-[-0.02em] text-[#111315] [text-wrap:balance]">
              Published with GitHub Pages
            </h2>
            <p className="mt-4 text-[15px] leading-[1.65] text-[#525866]">
              All app entries live inside{' '}
              <code className="font-mono text-[13px] text-[#111315]">
                src/data/apps.js
              </code>
              . This repository includes a GitHub Actions workflow,{' '}
              <code className="font-mono text-[13px] text-[#111315]">
                public/CNAME
              </code>{' '}
              set to{' '}
              <code className="font-mono text-[13px] text-[#111315]">
                {DOMAIN_NAME}
              </code>
              , and{' '}
              <code className="font-mono text-[13px] text-[#111315]">
                .nojekyll
              </code>{' '}
              ready for{' '}
              <code className="font-mono text-[13px] text-[#111315]">
                {GITHUB_USERNAME}
              </code>
              .
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenManage}
                className="px-4 py-2.5 text-sm font-medium text-white bg-[#111315] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Manage Apps
              </button>
              <button
                type="button"
                onClick={onExportAppsJs}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#111315] bg-[#FAFAFB] border border-[#DCE0E8] rounded-lg hover:border-[#1D4ED8] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export apps.js
              </button>
            </div>
          </div>

          <div className="lg:col-span-7">
            <ol className="divide-y divide-[#E4E6EB] border-y border-[#E4E6EB]">
              <li className="py-5">
                <h3 className="font-display text-lg font-semibold text-[#111315]">
                  01. Push to github.com/{GITHUB_USERNAME}
                </h3>
                <p className="mt-1.5 text-sm leading-[1.6] text-[#525866]">
                  Commit your updated <code className="font-mono text-[#111315]">src/data/apps.js</code> on the{' '}
                  <code className="font-mono text-[#111315]">main</code> branch.{' '}
                  <code className="font-mono text-[#111315]">.github/workflows/deploy.yml</code>{' '}
                  builds <code className="font-mono text-[#111315]">dist/</code> automatically.
                </p>
              </li>

              <li className="py-5">
                <h3 className="font-display text-lg font-semibold text-[#111315]">
                  02. Enable GitHub Pages via Actions
                </h3>
                <p className="mt-1.5 text-sm leading-[1.6] text-[#525866]">
                  In repository <strong>Settings → Pages</strong>, select{' '}
                  <strong>GitHub Actions</strong> as the source. Every push to{' '}
                  <code className="font-mono text-[#111315]">main</code> deploys instantly.
                </p>
              </li>

              <li className="py-5">
                <h3 className="font-display text-lg font-semibold text-[#111315]">
                  03. Connect {DOMAIN_NAME} DNS records
                </h3>
                <p className="mt-1.5 text-sm leading-[1.6] text-[#525866]">
                  Point your domain registrar to these records, then enable{' '}
                  <strong>Enforce HTTPS</strong> in GitHub Pages settings.
                </p>

                <div className="mt-4 overflow-x-auto bg-[#FAFAFB] border border-[#E4E6EB] rounded-xl">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E4E6EB] text-xs font-medium text-[#525866]">
                        <th className="py-2.5 px-4">Type</th>
                        <th className="py-2.5 px-4">Host</th>
                        <th className="py-2.5 px-4">Value</th>
                        <th className="py-2.5 px-4 text-right">Copy</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#ECEEF2] text-sm">
                      {DNS_RECORDS.map((record) => {
                        const key = `${record.type}-${record.value}`;
                        const isCopied = copiedKey === key;
                        return (
                          <tr key={key}>
                            <td className="py-2.5 px-4 font-mono text-xs text-[#111315]">
                              {record.type}
                            </td>
                            <td className="py-2.5 px-4 font-mono text-xs text-[#525866]">
                              {record.host}
                            </td>
                            <td className="py-2.5 px-4 font-mono text-xs text-[#111315] tabular-nums">
                              {record.value}
                            </td>
                            <td className="py-2 px-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleCopy(key, record.value)}
                                aria-label={`Copy ${record.value}`}
                                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer whitespace-nowrap"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-3.5 h-3.5" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    Copy
                                  </>
                                )}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
