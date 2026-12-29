import { useEffect, useMemo, useState } from 'react';
import { AboutFooter } from './components/AboutFooter';
import { AppDetailModal } from './components/AppDetailModal';
import { AppsSection } from './components/AppsSection';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { HostingSection } from './components/HostingSection';
import { ManageAppsModal } from './components/ManageAppsModal';
import { apps as sourceApps } from './data/apps.js';
import type { PortfolioApp } from './types';
import { filterApps, formatAppsJsFile, normalizeApps } from './utils/appCatalog';

const LEGACY_STORAGE_KEY = 'jbradbury_apps_catalog_v1';
const STORAGE_KEY = 'jbradbury_apps_v2';

function loadInitialApps(): PortfolioApp[] {
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      return normalizeApps(parsed);
    }
  } catch {
    // Fall back to src/data/apps.js when storage is unavailable or invalid.
  }
  return normalizeApps(sourceApps);
}

export default function App() {
  const [apps, setApps] = useState<PortfolioApp[]>(loadInitialApps);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [manageStartInForm, setManageStartInForm] = useState(false);
  const [manageEditIndex, setManageEditIndex] = useState<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(apps));
    } catch {
      // Ignore storage quota issues.
    }
  }, [apps]);

  const visibleApps = useMemo(() => filterApps(apps, query), [apps, query]);
  const selectedApp = selectedIndex !== null ? apps[selectedIndex] ?? null : null;

  const handleSaveApp = (app: PortfolioApp, index: number | null) => {
    setApps((prev) => {
      if (index !== null && prev[index]) {
        return prev.map((item, i) => (i === index ? app : item));
      }
      return [...prev, app];
    });
  };

  const handleDeleteApp = (index: number) => {
    setApps((prev) => prev.filter((_, i) => i !== index));
    if (selectedIndex === index) {
      setSelectedIndex(null);
    }
  };

  const handleExportAppsJs = () => {
    const content = formatAppsJsFile(apps);
    const blob = new Blob([content], { type: 'text/javascript' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'apps.js';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const openManageList = () => {
    setManageEditIndex(null);
    setManageStartInForm(false);
    setManageOpen(true);
  };

  const openManageAdd = () => {
    setManageEditIndex(null);
    setManageStartInForm(true);
    setManageOpen(true);
  };

  const openManageEdit = (index: number) => {
    setSelectedIndex(null);
    setManageEditIndex(index);
    setManageStartInForm(false);
    setManageOpen(true);
  };

  const handleSelectVisibleApp = (target: PortfolioApp) => {
    const realIndex = apps.indexOf(target);
    if (realIndex !== -1) setSelectedIndex(realIndex);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFB] text-[#111315]">
      <Header onOpenManage={openManageList} />

      <main className="flex-1">
        <Hero appCount={apps.length} />
        <AppsSection
          apps={visibleApps}
          totalCount={apps.length}
          query={query}
          onQueryChange={setQuery}
          onSelectApp={(app) => handleSelectVisibleApp(app)}
          onOpenAdd={openManageAdd}
        />
        <HostingSection
          onExportAppsJs={handleExportAppsJs}
          onOpenManage={openManageList}
        />
        <AboutFooter
          onOpenManage={openManageList}
          onExportAppsJs={handleExportAppsJs}
        />
      </main>

      <AppDetailModal
        app={selectedApp}
        onClose={() => setSelectedIndex(null)}
        onEdit={() => {
          if (selectedIndex !== null) openManageEdit(selectedIndex);
        }}
      />

      <ManageAppsModal
        open={manageOpen}
        startInForm={manageStartInForm}
        editIndex={manageEditIndex}
        apps={apps}
        onClose={() => {
          setManageOpen(false);
          setManageEditIndex(null);
          setManageStartInForm(false);
        }}
        onSaveApp={handleSaveApp}
        onDeleteApp={handleDeleteApp}
        onExportAppsJs={handleExportAppsJs}
      />
    </div>
  );
}
