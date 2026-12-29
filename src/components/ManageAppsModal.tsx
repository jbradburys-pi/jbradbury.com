import { Check, Copy, Download, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppFormValues, PortfolioApp } from '../types';
import {
  GITHUB_PROFILE_URL,
  buildPortfolioApp,
  formatAppsJsFile,
  getLinkHost,
  validateAppInput,
} from '../utils/appCatalog';

interface ManageAppsModalProps {
  open: boolean;
  startInForm: boolean;
  editIndex: number | null;
  apps: PortfolioApp[];
  onClose: () => void;
  onSaveApp: (app: PortfolioApp, index: number | null) => void;
  onDeleteApp: (index: number) => void;
  onExportAppsJs: () => void;
}

const EMPTY_FORM: AppFormValues = {
  name: '',
  description: '',
  link: '',
  imageUrl: '',
};

export function ManageAppsModal({
  open,
  startInForm,
  editIndex,
  apps,
  onClose,
  onSaveApp,
  onDeleteApp,
  onExportAppsJs,
}: ManageAppsModalProps) {
  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [form, setForm] = useState<AppFormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmDeleteIdx, setConfirmDeleteIdx] = useState<number | null>(null);
  const [copiedJs, setCopiedJs] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setConfirmDeleteIdx(null);
    setNotice(null);
    if (editIndex !== null && apps[editIndex]) {
      const target = apps[editIndex];
      setActiveIndex(editIndex);
      setForm({
        name: target.name,
        description: target.description,
        link: target.link,
        imageUrl: target.imageUrl ?? '',
      });
      setMode('form');
    } else if (startInForm) {
      setActiveIndex(null);
      setForm(EMPTY_FORM);
      setMode('form');
    } else {
      setActiveIndex(null);
      setForm(EMPTY_FORM);
      setMode('list');
    }
  }, [open, startInForm, editIndex, apps]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2400);
  };

  const openNewForm = () => {
    setActiveIndex(null);
    setForm(EMPTY_FORM);
    setErrors({});
    setMode('form');
  };

  const openEditForm = (index: number) => {
    const target = apps[index];
    if (!target) return;
    setActiveIndex(index);
    setForm({
      name: target.name,
      description: target.description,
      link: target.link,
      imageUrl: target.imageUrl ?? '',
    });
    setErrors({});
    setMode('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAppInput(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }
    const built = buildPortfolioApp(form);
    onSaveApp(built, activeIndex);
    setMode('list');
    setActiveIndex(null);
    setForm(EMPTY_FORM);
    setErrors({});
    flashNotice(activeIndex !== null ? `Updated ${built.name}.` : `Added ${built.name}.`);
  };

  const handleCopyJs = async () => {
    try {
      await navigator.clipboard.writeText(formatAppsJsFile(apps));
      setCopiedJs(true);
      window.setTimeout(() => setCopiedJs(false), 1800);
    } catch {
      setCopiedJs(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="manage-apps-title"
      className="fixed inset-0 z-50 flex justify-end bg-[#111315]/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl h-full bg-white border-l border-[#E4E6EB] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E4E6EB] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="manage-apps-title"
              className="font-display text-xl font-semibold text-[#111315]"
            >
              {mode === 'form'
                ? activeIndex !== null
                  ? 'Edit App'
                  : 'Add App'
                : 'Manage Apps'}
            </h2>
            <p className="text-xs text-[#525866] mt-0.5">
              Saved locally in this browser. Export apps.js to commit to GitHub.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close manage apps drawer"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#525866] hover:text-[#111315] hover:bg-[#EFF1F5] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {notice && (
            <p
              role="status"
              className="mb-4 px-3.5 py-2.5 text-sm font-medium text-[#1D4ED8] bg-[#EFF6FF] rounded-lg"
            >
              {notice}
            </p>
          )}

          {mode === 'list' ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#E4E6EB]">
                <button
                  type="button"
                  onClick={openNewForm}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add App
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyJs}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111315] bg-[#EFF1F5] rounded-lg hover:bg-[#E2E5EC] transition-colors cursor-pointer"
                  >
                    {copiedJs ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy apps.js
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={onExportAppsJs}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111315] bg-[#EFF1F5] rounded-lg hover:bg-[#E2E5EC] transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export apps.js
                  </button>
                </div>
              </div>

              {apps.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#525866]">
                  No apps listed yet. Click <strong>Add App</strong> to add your first entry.
                </p>
              ) : (
                <ul className="divide-y divide-[#ECEEF2]">
                  {apps.map((app, index) => (
                    <li
                      key={`${app.name}-${index}`}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-base font-semibold text-[#111315] truncate">
                          {app.name}
                        </p>
                        <p className="mt-0.5 text-xs font-mono text-[#525866] truncate">
                          {getLinkHost(app.link) || app.link}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {confirmDeleteIdx === index ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteApp(index);
                                setConfirmDeleteIdx(null);
                                flashNotice(`Removed ${app.name}.`);
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B] cursor-pointer"
                            >
                              Confirm Remove
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteIdx(null)}
                              className="px-2.5 py-1.5 text-xs font-medium text-[#525866] hover:text-[#111315] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditForm(index)}
                              aria-label={`Edit ${app.name}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111315] bg-[#EFF1F5] rounded-md hover:bg-[#E2E5EC] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteIdx(index)}
                              aria-label={`Remove ${app.name}`}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#525866] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-5">
              <div>
                <label htmlFor="field-name" className="block text-xs font-semibold text-[#111315] mb-1.5">
                  App Name *
                </label>
                <input
                  id="field-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter your app name"
                  className="w-full h-10 px-3 text-sm bg-white border border-[#DCE0E8] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.name}</p>
                )}
              </div>

              <div>
                <label htmlFor="field-description" className="block text-xs font-semibold text-[#111315] mb-1.5">
                  Short Description *
                </label>
                <textarea
                  id="field-description"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short one-sentence description of what this app does."
                  className="w-full p-3 text-sm bg-white border border-[#DCE0E8] rounded-lg focus:border-[#1D4ED8] focus:outline-none resize-y"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.description}</p>
                )}
              </div>

              <div>
                <label htmlFor="field-link" className="block text-xs font-semibold text-[#111315] mb-1.5">
                  AI Studio Link or GitHub Repo URL *
                </label>
                <input
                  id="field-link"
                  type="url"
                  value={form.link}
                  onChange={(e) => setForm({ ...form, link: e.target.value })}
                  placeholder={`${GITHUB_PROFILE_URL}/your-repo`}
                  className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DCE0E8] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.link && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.link}</p>
                )}
              </div>

              <div>
                <label htmlFor="field-image" className="block text-xs font-semibold text-[#111315] mb-1.5">
                  Preview Image URL (optional)
                </label>
                <input
                  id="field-image"
                  type="url"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https:// or ./images/preview.png"
                  className="w-full h-10 px-3 text-sm font-mono bg-white border border-[#DCE0E8] rounded-lg focus:border-[#1D4ED8] focus:outline-none"
                />
                {errors.imageUrl && (
                  <p className="mt-1 text-xs text-[#B91C1C]">{errors.imageUrl}</p>
                )}
              </div>

              <div className="pt-4 border-t border-[#E4E6EB] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMode('list');
                    setActiveIndex(null);
                    setErrors({});
                  }}
                  className="px-4 py-2 text-sm font-medium text-[#525866] hover:text-[#111315] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#1D4ED8] rounded-lg hover:bg-[#1E40AF] transition-colors cursor-pointer"
                >
                  {activeIndex !== null ? 'Save Changes' : 'Add to Portfolio'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
