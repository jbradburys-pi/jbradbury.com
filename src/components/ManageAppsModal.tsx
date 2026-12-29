import { Check, Copy, Download, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  APP_CATEGORIES,
  APP_STATUSES,
  type AppFormValues,
  type PortfolioApp,
} from '../types';
import {
  GITHUB_PROFILE_URL,
  buildPortfolioApp,
  formatAppsJsFile,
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
  category: APP_CATEGORIES[0],
  status: 'Published',
  tagsText: '',
  description: '',
  link: '',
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
        category: target.category,
        status: target.status,
        tagsText: target.tags.join(', '),
        description: target.description,
        link: target.link,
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
      category: target.category,
      status: target.status,
      tagsText: target.tags.join(', '),
      description: target.description,
      link: target.link,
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
      className="fixed inset-0 z-50 flex justify-end bg-[#05080C]/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl h-full bg-[#111922] border-l border-[#243040] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#1E2A38] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2
              id="manage-apps-title"
              className="font-display text-xl font-semibold text-[#F2F6FA]"
            >
              {mode === 'form'
                ? activeIndex !== null
                  ? 'Edit App'
                  : 'Add App'
                : 'Manage Apps'}
            </h2>
            <p className="text-xs text-[#8FA4BA] mt-0.5">
              Changes save locally in this browser. Export apps.js to commit to GitHub.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close manage apps drawer"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#9BB0C5] hover:text-[#F2F6FA] hover:bg-[#1C2734] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {notice && (
            <p
              role="status"
              className="mb-4 px-3.5 py-2.5 text-sm font-medium text-[#34D399] bg-[#34D399]/10 border border-[#34D399]/25 rounded-lg"
            >
              {notice}
            </p>
          )}

          {mode === 'list' ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#1E2A38]">
                <button
                  type="button"
                  onClick={openNewForm}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Add App
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyJs}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#E8DFCE] bg-[#1A2532] border border-[#2A394C] rounded-lg hover:border-[#F59E0B] transition-colors cursor-pointer"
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
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#E8DFCE] bg-[#1A2532] border border-[#2A394C] rounded-lg hover:border-[#F59E0B] transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export apps.js
                  </button>
                </div>
              </div>

              {apps.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#8FA4BA]">
                  No apps listed yet. Click <strong>Add App</strong> to create one.
                </p>
              ) : (
                <ul className="divide-y divide-[#1E2A38]">
                  {apps.map((app, index) => (
                    <li
                      key={`${app.name}-${index}`}
                      className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-display text-base font-semibold text-[#F2F6FA] truncate">
                          {app.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#8FA4BA]">
                          {app.category} <span aria-hidden="true">·</span> {app.status}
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
                              className="px-2.5 py-1.5 text-xs font-medium text-[#9BB0C5] hover:text-[#F2F6FA] cursor-pointer"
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
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#E8DFCE] bg-[#1A2532] border border-[#2A394C] rounded-md hover:border-[#F59E0B] transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteIdx(index)}
                              aria-label={`Remove ${app.name}`}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-md text-[#8FA4BA] hover:text-[#F87171] hover:bg-[#7F1D1D]/25 transition-colors cursor-pointer"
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
                <label htmlFor="field-name" className="block text-xs font-semibold text-[#E8DFCE] mb-1.5">
                  App Name *
                </label>
                <input
                  id="field-name"
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter app name"
                  className="w-full h-10 px-3 text-sm bg-[#0D1218] border border-[#2A394C] rounded-lg text-[#F2F6FA] placeholder:text-[#5F7388] focus:border-[#F59E0B] focus:outline-none"
                />
                {errors.name && (
                  <p className="mt-1 text-xs text-[#F87171]">{errors.name}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="field-category" className="block text-xs font-semibold text-[#E8DFCE] mb-1.5">
                    Category *
                  </label>
                  <select
                    id="field-category"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full h-10 px-3 text-sm bg-[#0D1218] border border-[#2A394C] rounded-lg text-[#F2F6FA] focus:border-[#F59E0B] focus:outline-none"
                  >
                    {APP_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  {errors.category && (
                    <p className="mt-1 text-xs text-[#F87171]">{errors.category}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="field-status" className="block text-xs font-semibold text-[#E8DFCE] mb-1.5">
                    Status *
                  </label>
                  <select
                    id="field-status"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full h-10 px-3 text-sm bg-[#0D1218] border border-[#2A394C] rounded-lg text-[#F2F6FA] focus:border-[#F59E0B] focus:outline-none"
                  >
                    {APP_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {errors.status && (
                    <p className="mt-1 text-xs text-[#F87171]">{errors.status}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="field-tags" className="block text-xs font-semibold text-[#E8DFCE] mb-1.5">
                  Tags (comma separated)
                </label>
                <input
                  id="field-tags"
                  type="text"
                  value={form.tagsText}
                  onChange={(e) => setForm({ ...form, tagsText: e.target.value })}
                  placeholder="Physics, Vector, Space"
                  className="w-full h-10 px-3 text-sm bg-[#0D1218] border border-[#2A394C] rounded-lg text-[#F2F6FA] placeholder:text-[#5F7388] focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="field-description" className="block text-xs font-semibold text-[#E8DFCE] mb-1.5">
                  Description *
                </label>
                <textarea
                  id="field-description"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short description of the app."
                  className="w-full p-3 text-sm bg-[#0D1218] border border-[#2A394C] rounded-lg text-[#F2F6FA] placeholder:text-[#5F7388] focus:border-[#F59E0B] focus:outline-none resize-y"
                />
                {errors.description && (
                  <p className="mt-1 text-xs text-[#F87171]">{errors.description}</p>
                )}
              </div>

              <div>
                <label htmlFor="field-link" className="block text-xs font-semibold text-[#E8DFCE] mb-1.5">
                  Launch / Repo Link (optional)
                </label>
                <input
                  id="field-link"
                  type="url"
                  value={form.link}
                  onChange={(e) => setForm({ ...form, link: e.target.value })}
                  placeholder={`${GITHUB_PROFILE_URL}/your-repo`}
                  className="w-full h-10 px-3 text-sm font-mono bg-[#0D1218] border border-[#2A394C] rounded-lg text-[#F2F6FA] placeholder:text-[#5F7388] focus:border-[#F59E0B] focus:outline-none"
                />
                {errors.link && (
                  <p className="mt-1 text-xs text-[#F87171]">{errors.link}</p>
                )}
              </div>

              <div className="pt-4 border-t border-[#1E2A38] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMode('list');
                    setActiveIndex(null);
                    setErrors({});
                  }}
                  className="px-4 py-2 text-sm font-medium text-[#9BB0C5] hover:text-[#F2F6FA] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-[#0D1218] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] transition-colors cursor-pointer"
                >
                  {activeIndex !== null ? 'Save Changes' : 'Add to Catalog'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
