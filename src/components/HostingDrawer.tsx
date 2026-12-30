import { Check, ChevronDown, Copy, Download } from 'lucide-react';
import { useState } from 'react';
import { DOMAIN_NAME, GITHUB_PAGES_HOST, GITHUB_USERNAME } from '../utils/appCatalog';

interface HostingDrawerProps {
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

export function HostingDrawer({
  onExportAppsJs,
  onOpenManage,
}: HostingDrawerProps) {
  const [expanded, setExpanded] = useState(false);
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
      id="hosting-drawer"
      className="relative z-10 border-t border-[#1E2A38] bg-[#0B1016]/88 backdrop-blur-[2px]"
    >
      <div className="max-w-6xl mx-auto px-6 py-6">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls="hosting-drawer-panel"
          className="w-full flex items-center justify-between gap-4 py-3 text-left group cursor-pointer"
        >
          <div>
            <span className="font-display text-base font-semibold text-[#E8DFCE] group-hover:text-[#F59E0B] transition-colors">
              Hosting &amp; DNS
            </span>
            <span className="ml-3 text-xs text-[#7E93A9] hidden sm:inline">
              GitHub Pages workflow &amp; {DOMAIN_NAME} records
            </span>
          </div>
          <ChevronDown
            aria-hidden="true"
            className={`w-5 h-5 text-[#9BB0C5] transition-transform duration-200 ${
              expanded ? 'rotate-180 text-[#F59E0B]' : ''
            }`}
          />
        </button>

        {expanded && (
          <div
            id="hosting-drawer-panel"
            className="pt-6 pb-8 border-t border-[#1E2A38] grid grid-cols-1 lg:grid-cols-12 gap-10"
          >
            <div className="lg:col-span-5">
              <p className="text-sm leading-[1.75] text-[#9BB0C5]">
                All project entries live in{' '}
                <code className="font-mono text-[12.5px] text-[#E8DFCE] bg-[#151F2B] px-1.5 py-0.5 rounded">src/data/apps.js</code>.{' '}
                Push updates to{' '}
                <code className="font-mono text-[12.5px] text-[#E8DFCE] bg-[#151F2B] px-1.5 py-0.5 rounded">github.com/{GITHUB_USERNAME}</code>{' '}
                on <code className="font-mono text-[12.5px] text-[#E8DFCE] bg-[#151F2B] px-1.5 py-0.5 rounded">main</code> and GitHub Actions publishes{' '}
                <code className="font-mono text-[12.5px] text-[#E8DFCE] bg-[#151F2B] px-1.5 py-0.5 rounded">{DOMAIN_NAME}</code> automatically.
              </p>
              <ol className="mt-5 space-y-3 text-sm text-[#9BB0C5] list-decimal pl-5">
                <li>
                  Update <code className="font-mono text-[12.5px] text-[#E8DFCE] bg-[#151F2B] px-1.5 py-0.5 rounded">src/data/apps.js</code> and push to <code className="font-mono text-[12.5px] text-[#E8DFCE] bg-[#151F2B] px-1.5 py-0.5 rounded">main</code>.
                </li>
                <li>
                  In GitHub <strong>Settings → Pages</strong>, set Source to <strong>GitHub Actions</strong>.
                </li>
                <li>
                  Add the DNS records shown here, then enable <strong>Enforce HTTPS</strong>.
                </li>
              </ol>
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenManage}
                  className="px-4 py-2 text-xs font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE68A]"
                >
                  Edit Catalog
                </button>
                <button
                  type="button"
                  onClick={onExportAppsJs}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#E8DFCE] bg-[#131B24] border border-[#243040] rounded-lg hover:border-[#F59E0B] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export apps.js
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 overflow-x-auto bg-[#131B24] border border-[#243040] rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#243040] text-xs font-medium text-[#8FA4BA]">
                    <th className="py-2.5 px-4">Type</th>
                    <th className="py-2.5 px-4">Host</th>
                    <th className="py-2.5 px-4">Value</th>
                    <th className="py-2.5 px-4 text-right">Copy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2A38] text-sm">
                  {DNS_RECORDS.map((record) => {
                    const key = `${record.type}-${record.value}`;
                    const isCopied = copiedKey === key;
                    return (
                      <tr key={key}>
                        <td className="py-2.5 px-4 font-mono text-xs text-[#E8DFCE]">
                          {record.type}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-[#9BB0C5]">
                          {record.host}
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-[#F2F6FA] tabular-nums">
                          {record.value}
                        </td>
                        <td className="py-2 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleCopy(key, record.value)}
                            aria-label={`Copy ${record.value}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#F59E0B] hover:text-[#FBBF24] cursor-pointer whitespace-nowrap"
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
          </div>
        )}
      </div>
    </section>
  );
}
