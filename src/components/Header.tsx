import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface HeaderProps {
  onOpenManage: () => void;
}

const NAV_LINKS = [
  { href: '#apps', label: 'Apps' },
  { href: '#hosting', label: 'Hosting' },
  { href: '#about', label: 'About' },
];

export function Header({ onOpenManage }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-[#FAFAFB]/95 backdrop-blur-sm border-b border-[#E4E6EB]">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-lg font-bold tracking-tight text-[#111315] whitespace-nowrap shrink-0 hover:text-[#1D4ED8] transition-colors"
        >
          jbradbury.com
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525866]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 hover:text-[#111315] underline-offset-4 hover:underline transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenManage}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-[#111315] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Manage Apps
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#111315] hover:bg-[#EDEEF2] transition-colors cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="md:hidden border-t border-[#E4E6EB] bg-white">
          <nav aria-label="Mobile" className="max-w-6xl mx-auto px-6 py-4 flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="py-2.5 text-base font-medium text-[#111315] hover:text-[#1D4ED8] transition-colors"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenManage();
              }}
              className="mt-2 w-full py-2.5 px-4 text-sm font-medium text-white bg-[#111315] rounded-lg hover:bg-[#1D4ED8] transition-colors cursor-pointer"
            >
              Manage Apps
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
