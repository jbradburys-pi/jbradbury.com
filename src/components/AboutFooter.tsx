import { ExternalLink } from 'lucide-react';
import { DOMAIN_NAME, GITHUB_PROFILE_URL } from '../utils/appCatalog';

export function AboutFooter() {
  return (
    <footer className="relative z-10 border-t border-[#1E2A38] bg-[#090E13]/92 backdrop-blur-[2px] py-8">
      <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-sm text-[#8FA4BA]">
        <p>© 2026 {DOMAIN_NAME}</p>
        <a
          href={GITHUB_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-[#E8DFCE] hover:text-[#F59E0B] transition-colors"
        >
          {GITHUB_PROFILE_URL}
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </footer>
  );
}
