import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  FolderArchive,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Server,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

interface DbColumnMeta {
  key: string;
  dbName: string;
  dataType: string;
  notNull: boolean;
  hasDefault: boolean;
  isPrimary: boolean;
  hidden: boolean;
  readOnly: boolean;
}

interface DbTableSummary {
  tableName: string;
  label: string;
  group: string;
  rowCount: number;
  totalBytes: number;
  columnCount: number;
  singleton: boolean;
  columns: DbColumnMeta[];
}

interface DbOverviewPayload {
  database: {
    engine: string;
    name: string;
    version: string;
    sizeBytes: number;
    totalTables: number;
    totalRecords: number;
    uptimeSeconds: number;
    nodeVersion: string;
  };
  tables: DbTableSummary[];
}

type ExportFormat = 'csv' | 'xls' | 'json' | 'sql' | 'zip';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatUptime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${rem}s`;
  return `${rem}s`;
}

function formatCellPreview(val: unknown): string {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'boolean') return val ? 'true' : 'false';
  const str = typeof val === 'object' ? JSON.stringify(val) : String(val);
  if (str.length > 64) return `${str.slice(0, 61)}...`;
  return str;
}

export function AdminDatabaseManager({
  onSuccess,
  onError,
  onDatabaseMutated,
}: {
  onSuccess: (msg: string) => void;
  onError: (msg: string) => void;
  onDatabaseMutated?: () => void;
}) {
  const { authFetch } = useAuth();
  const { t } = useLanguage();

  const [overview, setOverview] = useState<DbOverviewPayload | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [selectedTableName, setSelectedTableName] = useState<string>('services');
  const [tableFilter, setTableFilter] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<string>('All');

  // Active Table Rows State
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [columns, setColumns] = useState<DbColumnMeta[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [rowSearch, setRowSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sortBy, setSortBy] = useState('id');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [loadingRows, setLoadingRows] = useState(false);

  // Panels & Modals
  const [showSchema, setShowSchema] = useState(false);
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [modalState, setModalState] = useState<{
    mode: 'view' | 'edit' | 'create';
    row: Record<string, unknown>;
  } | null>(null);
  const [draftValues, setDraftValues] = useState<Record<string, unknown>>({});
  const [savingRow, setSavingRow] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const onSuccessRef = useRef(onSuccess);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onSuccessRef.current = onSuccess;
    onErrorRef.current = onError;
  }, [onSuccess, onError]);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const res = await authFetch('/api/admin/database/overview');
      const rawText = await res.text();
      const data = rawText ? JSON.parse(rawText) : {};
      if (!res.ok) {
        onErrorRef.current(data.error || 'Unable to load database overview.');
        return;
      }
      setOverview(data);
      if (data.tables?.length && !data.tables.some((tb: DbTableSummary) => tb.tableName === selectedTableName)) {
        setSelectedTableName(data.tables[0].tableName);
      }
    } catch {
      onErrorRef.current('Network error while loading database overview.');
    } finally {
      setLoadingOverview(false);
    }
  }, [authFetch, selectedTableName]);

  const loadTableRows = useCallback(async () => {
    if (!selectedTableName) return;
    setLoadingRows(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        sortBy,
        sortDir,
      });
      if (appliedSearch.trim()) {
        params.set('search', appliedSearch.trim());
      }
      const res = await authFetch(
        `/api/admin/database/tables/${encodeURIComponent(selectedTableName)}?${params.toString()}`
      );
      const rawText = await res.text();
      const data = rawText ? JSON.parse(rawText) : {};
      if (!res.ok) {
        onErrorRef.current(data.error || 'Unable to load table records.');
        return;
      }
      setRows(data.rows || []);
      setColumns(data.table?.columns || []);
      setTotalRows(Number(data.total || 0));
    } catch {
      onErrorRef.current('Network error while fetching table records.');
    } finally {
      setLoadingRows(false);
    }
  }, [authFetch, selectedTableName, page, limit, sortBy, sortDir, appliedSearch]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    loadTableRows();
  }, [loadTableRows]);

  const activeTableSummary = useMemo(
    () => overview?.tables.find((tb) => tb.tableName === selectedTableName) || null,
    [overview, selectedTableName]
  );

  const tableGroups = useMemo(() => {
    const groups = Array.from(new Set((overview?.tables || []).map((tb) => tb.group)));
    return ['All', ...groups];
  }, [overview]);

  const filteredTables = useMemo(() => {
    const q = tableFilter.trim().toLowerCase();
    return (overview?.tables || []).filter((tb) => {
      if (selectedGroup !== 'All' && tb.group !== selectedGroup) return false;
      if (!q) return true;
      return (
        tb.tableName.toLowerCase().includes(q) ||
        tb.label.toLowerCase().includes(q) ||
        tb.group.toLowerCase().includes(q)
      );
    });
  }, [overview, tableFilter, selectedGroup]);

  const handleSelectTable = (tableName: string) => {
    setSelectedTableName(tableName);
    setPage(1);
    setRowSearch('');
    setAppliedSearch('');
    setSortBy('id');
    setSortDir('desc');
    setConfirmDeleteId(null);
    setModalState(null);
  };

  const handleSortColumn = (colKey: string) => {
    if (sortBy === colKey) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(colKey);
      setSortDir('asc');
    }
    setPage(1);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setAppliedSearch(rowSearch);
  };

  const triggerDownload = async (scope: 'all' | 'table', format: ExportFormat) => {
    const key = `${scope}-${format}`;
    setDownloadingKey(key);
    try {
      const params = new URLSearchParams({ scope, format });
      if (scope === 'table') {
        params.set('table', selectedTableName);
      }
      const res = await authFetch(`/api/admin/database/export?${params.toString()}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        onError(errData.error || `Unable to export ${format.toUpperCase()} file.`);
        return;
      }
      const blob = await res.blob();
      const disp = res.headers.get('content-disposition') || '';
      const match = disp.match(/filename="([^"]+)"/i);
      const stamp = new Date().toISOString().slice(0, 10);
      const fallbackName =
        scope === 'all'
          ? `nagriksewa-full-database-${stamp}.${format}`
          : `nagriksewa-${selectedTableName}-${stamp}.${format}`;
      const filename = match?.[1] || fallbackName;

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);

      onSuccess(
        scope === 'all'
          ? `Full database exported as ${filename}.`
          : `Table "${selectedTableName}" exported as ${filename}.`
      );
    } catch {
      onError('Network error while downloading database export.');
    } finally {
      setDownloadingKey(null);
    }
  };

  const openViewModal = (row: Record<string, unknown>) => {
    setModalError(null);
    setModalState({ mode: 'view', row });
    setDraftValues({ ...row });
  };

  const openEditModal = (row: Record<string, unknown>) => {
    setModalError(null);
    setModalState({ mode: 'edit', row });
    setDraftValues({ ...row });
  };

  const openCreateModal = () => {
    setModalError(null);
    const initial: Record<string, unknown> = {};
    for (const col of columns) {
      if (col.readOnly || col.isPrimary) continue;
      if (col.dataType === 'boolean') initial[col.key] = true;
      else if (col.dataType === 'number') {
        initial[col.key] =
          col.notNull && !col.hasDefault ? (col.key.endsWith('Id') ? 1 : 0) : '';
      } else initial[col.key] = '';
    }
    setModalState({ mode: 'create', row: initial });
    setDraftValues(initial);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalState || modalState.mode === 'view') return;
    setSavingRow(true);
    setModalError(null);
    try {
      const payload: Record<string, unknown> = {};
      for (const col of columns) {
        if (col.readOnly || col.isPrimary) continue;
        if (modalState.mode === 'create') {
          const val = draftValues[col.key];
          if (val === '' && col.hasDefault) continue;
          if (val === '' && !col.notNull) {
            payload[col.key] = null;
          } else {
            payload[col.key] = val;
          }
        } else {
          payload[col.key] = draftValues[col.key];
        }
      }

      const isEdit = modalState.mode === 'edit';
      const rowId = modalState.row.id;
      const endpoint = isEdit
        ? `/api/admin/database/tables/${encodeURIComponent(selectedTableName)}/rows/${encodeURIComponent(String(rowId))}`
        : `/api/admin/database/tables/${encodeURIComponent(selectedTableName)}/rows`;

      const res = await authFetch(endpoint, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const rawText = await res.text();
      let data: { error?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = {};
      }
      if (!res.ok) {
        const errMsg = data.error || 'Unable to save database record.';
        setModalError(errMsg);
        onErrorRef.current(errMsg);
        return;
      }

      setModalState(null);
      setModalError(null);
      onSuccessRef.current(
        isEdit
          ? `Updated record #${rowId} in "${selectedTableName}".`
          : `Added new record to "${selectedTableName}".`
      );
      await Promise.all([loadTableRows(), loadOverview()]);
      onDatabaseMutated?.();
    } catch {
      const msg = 'Network error while saving database record.';
      setModalError(msg);
      onErrorRef.current(msg);
    } finally {
      setSavingRow(false);
    }
  };

  const handleDeleteRow = async (rowId: number) => {
    try {
      const res = await authFetch(
        `/api/admin/database/tables/${encodeURIComponent(selectedTableName)}/rows/${rowId}`,
        { method: 'DELETE' }
      );
      const data = await res.json();
      if (!res.ok) {
        onError(data.error || 'Unable to delete database record.');
        return;
      }
      setConfirmDeleteId(null);
      onSuccess(`Deleted record #${rowId} from "${selectedTableName}".`);
      await Promise.all([loadTableRows(), loadOverview()]);
      onDatabaseMutated?.();
    } catch {
      onError('Network error while deleting database record.');
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalRows / limit));
  const previewColumns = useMemo(() => columns.slice(0, 7), [columns]);

  return (
    <div className="space-y-6">
      {/* Top Server & Full Database Export Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-lg bg-[#102A43] text-[#68D391] flex items-center justify-center shrink-0">
                <Database className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-display font-bold text-xl text-[#102A43]">
                  {t('Database Explorer & Server Data Console', 'डाटाबेस एक्सप्लोरर र सर्भर डाटा व्यवस्थापन')}
                </h2>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span>{overview?.database.engine || 'Cloud SQL PostgreSQL'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">{overview?.database.name || 'nagriksewa'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{overview?.database.version || 'PostgreSQL'}</span>
                  <span aria-hidden="true">·</span>
                  <span>Node {overview?.database.nodeVersion || 'v22'}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loadingOverview || loadingRows}
              onClick={() => {
                loadOverview();
                loadTableRows();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 hover:bg-slate-50 text-[#102A43] text-xs font-semibold rounded-lg whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingOverview || loadingRows ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{t('Refresh DB', 'रिफ्रेस')}</span>
            </button>

            <button
              type="button"
              disabled={downloadingKey !== null}
              onClick={() => triggerDownload('all', 'zip')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#102A43] hover:bg-[#1B3B5A] text-white text-xs font-semibold rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <FolderArchive className="w-3.5 h-3.5 text-[#68D391]" aria-hidden="true" />
              <span>
                {downloadingKey === 'all-zip'
                  ? t('Building ZIP...', 'ZIP बन्दैछ...')
                  : t('Full DB ZIP (All Formats)', 'पूर्ण डाटाबेस ZIP')}
              </span>
            </button>

            <button
              type="button"
              disabled={downloadingKey !== null}
              onClick={() => triggerDownload('all', 'xls')}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-semibold rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {downloadingKey === 'all-xls' ? t('Exporting...', 'निर्यात हुँदै...') : 'Excel (.xls)'}
              </span>
            </button>

            <button
              type="button"
              disabled={downloadingKey !== null}
              onClick={() => triggerDownload('all', 'json')}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 hover:bg-slate-50 text-[#102A43] text-xs font-semibold rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 text-[#2385D1]" aria-hidden="true" />
              <span>{downloadingKey === 'all-json' ? 'Exporting...' : 'JSON'}</span>
            </button>

            <button
              type="button"
              disabled={downloadingKey !== null}
              onClick={() => triggerDownload('all', 'sql')}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 hover:bg-slate-50 text-[#102A43] text-xs font-semibold rounded-lg disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Server className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
              <span>{downloadingKey === 'all-sql' ? 'Dumping...' : 'SQL Dump'}</span>
            </button>
          </div>
        </div>

        {/* Clean Tabular DB Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-200">
          <div>
            <div className="text-xs text-slate-500">{t('Database Size', 'डाटाबेस साइज')}</div>
            <div className="font-mono tabular-nums font-bold text-xl text-[#102A43] mt-0.5">
              {overview ? formatBytes(overview.database.sizeBytes) : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">{t('Managed Tables', 'कुल तालिकाहरू')}</div>
            <div className="font-mono tabular-nums font-bold text-xl text-[#102A43] mt-0.5">
              {overview ? overview.database.totalTables : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">{t('Total Stored Rows', 'कुल रेकर्ड संख्या')}</div>
            <div className="font-mono tabular-nums font-bold text-xl text-[#159447] mt-0.5">
              {overview ? overview.database.totalRecords.toLocaleString() : '—'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">{t('Server Uptime', 'सर्भर अपटाइम')}</div>
            <div className="font-mono tabular-nums font-bold text-xl text-[#102A43] mt-0.5">
              {overview ? formatUptime(overview.database.uptimeSeconds) : '—'}
            </div>
          </div>
        </div>
      </div>

      {/* 2-Pane Database Explorer Workspace */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Left Sidebar: All Database Tables */}
        <aside className="w-full lg:w-72 shrink-0 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 space-y-2.5 bg-[#F8FAFC]">
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                value={tableFilter}
                onChange={(e) => setTableFilter(e.target.value)}
                placeholder={t('Filter tables...', 'तालिका खोज्नुहोस्...')}
                className="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
              />
            </div>

            <select
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              aria-label="Filter table group"
              className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs text-[#102A43]"
            >
              {tableGroups.map((grp) => (
                <option key={grp} value={grp}>
                  {grp === 'All' ? `All Groups (${overview?.tables.length || 0})` : grp}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100">
            {filteredTables.map((tb) => {
              const active = tb.tableName === selectedTableName;
              return (
                <button
                  key={tb.tableName}
                  type="button"
                  onClick={() => handleSelectTable(tb.tableName)}
                  className={`w-full text-left px-3.5 py-2.5 transition-colors flex items-center justify-between gap-2 ${
                    active ? 'bg-[#102A43] text-white' : 'hover:bg-[#F5F8FC] text-[#102A43]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">{tb.label}</div>
                    <div
                      className={`text-[11px] font-mono truncate ${
                        active ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {tb.tableName}
                    </div>
                  </div>
                  <span
                    className={`font-mono tabular-nums text-xs font-semibold shrink-0 ${
                      active ? 'text-[#68D391]' : 'text-slate-600'
                    }`}
                  >
                    {tb.rowCount}
                  </span>
                </button>
              );
            })}
            {filteredTables.length === 0 && (
              <div className="p-5 text-center text-xs text-slate-500">
                {t('No matching database tables found.', 'कुनै मिल्दो तालिका भेटिएन।')}
              </div>
            )}
          </div>
        </aside>

        {/* Right Main Table Grid & Actions */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            {/* Active Table Title & Single-Table Downloads */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-slate-200">
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="font-display font-bold text-lg text-[#102A43] truncate">
                    {activeTableSummary?.label || selectedTableName}
                  </h3>
                  <span className="font-mono text-xs text-slate-500">{selectedTableName}</span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mt-0.5 tabular-nums">
                  <span>{activeTableSummary?.group || 'Database Table'}</span>
                  <span aria-hidden="true">·</span>
                  <span>{columns.length} columns</span>
                  <span aria-hidden="true">·</span>
                  <span>{totalRows} matching rows</span>
                  {activeTableSummary && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{formatBytes(activeTableSummary.totalBytes)}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setShowSchema((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold whitespace-nowrap ${
                    showSchema
                      ? 'bg-[#102A43] text-white border-[#102A43]'
                      : 'bg-white text-[#102A43] border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{showSchema ? 'Hide Schema' : 'View Schema'}</span>
                </button>

                {!activeTableSummary?.singleton && (
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-semibold rounded-lg whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Row</span>
                  </button>
                )}

                <div className="h-5 w-px bg-slate-200 mx-0.5 hidden sm:block" />

                {(
                  [
                    { fmt: 'csv', label: 'CSV' },
                    { fmt: 'xls', label: 'Excel' },
                    { fmt: 'json', label: 'JSON' },
                    { fmt: 'sql', label: 'SQL' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.fmt}
                    type="button"
                    disabled={downloadingKey !== null}
                    onClick={() => triggerDownload('table', item.fmt)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 hover:bg-slate-50 text-[#102A43] text-xs font-semibold rounded-lg disabled:opacity-50 whitespace-nowrap"
                  >
                    <FileText className="w-3 h-3 text-[#2385D1]" aria-hidden="true" />
                    <span>{downloadingKey === `table-${item.fmt}` ? '...' : item.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Schema Details Drawer */}
            {showSchema && (
              <div className="border border-slate-200 rounded-lg overflow-x-auto bg-[#F8FAFC]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-600">
                      <th className="py-2 px-3 font-semibold">Column (SQL)</th>
                      <th className="py-2 px-3 font-semibold">Type</th>
                      <th className="py-2 px-3 font-semibold">Required</th>
                      <th className="py-2 px-3 font-semibold">Default</th>
                      <th className="py-2 px-3 font-semibold">Access</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 bg-white">
                    {columns.map((col) => (
                      <tr key={col.key}>
                        <td className="py-1.5 px-3 font-mono font-medium text-[#102A43]">
                          {col.dbName}
                          {col.isPrimary ? ' (PK)' : ''}
                        </td>
                        <td className="py-1.5 px-3 font-mono text-slate-600">{col.dataType}</td>
                        <td className="py-1.5 px-3 text-slate-600">{col.notNull ? 'NOT NULL' : 'Nullable'}</td>
                        <td className="py-1.5 px-3 text-slate-600">{col.hasDefault ? 'Has Default' : '—'}</td>
                        <td className="py-1.5 px-3 text-slate-600">{col.readOnly ? 'Read-Only' : 'Editable'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Search & Pagination Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 min-w-[220px] max-w-md">
                <div className="relative flex-1">
                  <Search
                    className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={rowSearch}
                    onChange={(e) => setRowSearch(e.target.value)}
                    placeholder={`Search inside ${selectedTableName}...`}
                    className="w-full bg-[#F5F8FC] border border-slate-300 rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#102A43] focus:outline-none focus:border-[#2385D1]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-[#102A43] text-white text-xs font-semibold rounded-lg whitespace-nowrap"
                >
                  Filter
                </button>
                {appliedSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setRowSearch('');
                      setAppliedSearch('');
                      setPage(1);
                    }}
                    className="px-2.5 py-1.5 border border-slate-300 text-xs rounded-lg text-slate-600 hover:bg-slate-50"
                  >
                    Clear
                  </button>
                )}
              </form>

              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span>Rows:</span>
                <select
                  value={limit}
                  onChange={(e) => {
                    setLimit(Number(e.target.value));
                    setPage(1);
                  }}
                  aria-label="Rows per page"
                  className="bg-[#F5F8FC] border border-slate-300 rounded-lg px-2 py-1 text-xs tabular-nums"
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            {/* High-Density Spreadsheet Table */}
            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#F5F8FC] border-b border-slate-200 text-slate-600">
                    {previewColumns.map((col) => (
                      <th key={col.key} className="py-2.5 px-3 font-semibold whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleSortColumn(col.key)}
                          className="inline-flex items-center gap-1 hover:text-[#102A43]"
                        >
                          <span>{col.dbName}</span>
                          <ArrowDownUp
                            className={`w-3 h-3 ${sortBy === col.key ? 'text-[#159447]' : 'text-slate-400'}`}
                            aria-hidden="true"
                          />
                        </button>
                      </th>
                    ))}
                    <th className="py-2.5 px-3 text-right font-semibold whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingRows ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>
                        <td colSpan={previewColumns.length + 1} className="py-3 px-3">
                          <div className="h-4 bg-slate-100 rounded animate-pulse w-full" />
                        </td>
                      </tr>
                    ))
                  ) : rows.length === 0 ? (
                    <tr>
                      <td colSpan={previewColumns.length + 1} className="py-10 px-4 text-center text-slate-500">
                        {appliedSearch
                          ? 'No rows matched your search query.'
                          : 'This table currently has 0 records.'}
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, rIdx) => {
                      const rowId = typeof row.id === 'number' ? row.id : Number(row.id);
                      const hasNumericId = Number.isInteger(rowId) && rowId > 0;
                      return (
                        <tr key={hasNumericId ? rowId : rIdx} className="hover:bg-[#F8FAFC]">
                          {previewColumns.map((col) => (
                            <td
                              key={col.key}
                              className={`py-2 px-3 max-w-[220px] truncate ${
                                col.dataType === 'number'
                                  ? 'font-mono tabular-nums text-[#102A43]'
                                  : col.dataType === 'boolean'
                                  ? row[col.key]
                                    ? 'font-mono font-semibold text-[#159447]'
                                    : 'font-mono text-slate-500'
                                  : 'text-slate-700'
                              }`}
                              title={row[col.key] === null ? 'NULL' : String(row[col.key])}
                            >
                              {formatCellPreview(row[col.key])}
                            </td>
                          ))}
                          <td className="py-2 px-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openViewModal(row)}
                                title="View full row"
                                className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 text-slate-700"
                              >
                                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              {hasNumericId && (
                                <button
                                  type="button"
                                  onClick={() => openEditModal(row)}
                                  title="Edit row"
                                  className="p-1.5 border border-slate-200 rounded hover:bg-slate-100 text-[#2385D1]"
                                >
                                  <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )}
                              {hasNumericId && !activeTableSummary?.singleton && selectedTableName !== 'profiles' && (
                                confirmDeleteId === rowId ? (
                                  <div className="inline-flex items-center gap-1 ml-1">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteRow(rowId)}
                                      className="px-2 py-1 bg-rose-600 text-white text-[11px] font-semibold rounded"
                                    >
                                      Confirm
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2 py-1 border border-slate-300 text-[11px] rounded text-slate-600"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(rowId)}
                                    title="Delete row"
                                    className="p-1.5 border border-rose-200 bg-rose-50 rounded hover:bg-rose-100 text-rose-700"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                )
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 pt-1">
              <span className="font-mono tabular-nums">
                Page {page} of {totalPages} · Showing {rows.length} of {totalRows} rows
                {columns.length > previewColumns.length
                  ? ` · ${columns.length - previewColumns.length} more columns in View / Edit`
                  : ''}
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1 || loadingRows}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-50"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Prev</span>
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages || loadingRows}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 rounded-lg disabled:opacity-40 hover:bg-slate-50"
                >
                  <span>Next</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* View / Edit / Create Row Modal */}
      {modalState && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Database record inspector"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[88vh] flex flex-col shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-[#F8FAFC]">
              <div>
                <h3 className="font-display font-bold text-lg text-[#102A43]">
                  {modalState.mode === 'create'
                    ? `Insert New Row — ${selectedTableName}`
                    : modalState.mode === 'edit'
                    ? `Edit Record #${modalState.row.id} — ${selectedTableName}`
                    : `Inspect Record #${modalState.row.id ?? ''} — ${selectedTableName}`}
                </h3>
                <p className="text-xs text-slate-500">
                  {modalState.mode === 'view'
                    ? 'Full column inspection across all fields.'
                    : 'Sensitive credentials and primary timestamps are protected automatically.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalState(null)}
                className="p-1.5 rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-100"
                aria-label="Close record dialog"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="flex-1 overflow-y-auto p-6 space-y-4">
              {modalError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs font-medium text-rose-700">
                  {modalError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {columns.map((col) => {
                  const isView = modalState.mode === 'view';
                  const disabled = isView || col.readOnly || col.isPrimary;
                  const val = draftValues[col.key];
                  const strVal = val === null || val === undefined ? '' : String(val);
                  const isLongText =
                    col.dataType === 'string' &&
                    (strVal.length > 90 ||
                      col.key.toLowerCase().includes('json') ||
                      col.key.toLowerCase().includes('description') ||
                      col.key.toLowerCase().includes('summary') ||
                      col.key.toLowerCase().includes('bio') ||
                      col.key.toLowerCase().includes('body') ||
                      col.key.toLowerCase().includes('notes'));

                  if (modalState.mode === 'create' && (col.readOnly || col.isPrimary)) {
                    return null;
                  }

                  return (
                    <div
                      key={col.key}
                      className={isLongText || col.dataType === 'string' && strVal.includes('\n') ? 'sm:col-span-2' : ''}
                    >
                      <label className="flex items-center justify-between text-xs font-medium text-[#102A43] mb-1">
                        <span className="font-mono">{col.dbName}</span>
                        <span className="text-[11px] text-slate-400 font-normal">
                          {col.dataType}
                          {col.notNull && !col.hasDefault ? ' · required' : ''}
                          {col.readOnly ? ' · read-only' : ''}
                        </span>
                      </label>

                      {col.dataType === 'boolean' ? (
                        <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-[#F8FAFC] w-full text-xs text-[#102A43]">
                          <input
                            type="checkbox"
                            disabled={disabled}
                            checked={Boolean(val)}
                            onChange={(e) =>
                              setDraftValues((prev) => ({ ...prev, [col.key]: e.target.checked }))
                            }
                          />
                          <span>{Boolean(val) ? 'true (Enabled / Active)' : 'false (Disabled)'}</span>
                        </label>
                      ) : isLongText ? (
                        <textarea
                          rows={3}
                          disabled={disabled}
                          value={strVal}
                          onChange={(e) =>
                            setDraftValues((prev) => ({ ...prev, [col.key]: e.target.value }))
                          }
                          className="w-full bg-[#F5F8FC] border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono text-[#102A43] disabled:opacity-70"
                        />
                      ) : (
                        <input
                          type={col.dataType === 'number' ? 'number' : 'text'}
                          disabled={disabled}
                          value={strVal}
                          onChange={(e) =>
                            setDraftValues((prev) => ({ ...prev, [col.key]: e.target.value }))
                          }
                          className="w-full bg-[#F5F8FC] border border-slate-300 rounded-lg px-3 py-2 text-xs text-[#102A43] disabled:opacity-70"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                {modalState.mode === 'view' ? (
                  <>
                    <div className="text-xs text-slate-500">
                      Read-only inspection mode
                    </div>
                    <div className="flex items-center gap-2">
                      {typeof modalState.row.id === 'number' && (
                        <button
                          type="button"
                          onClick={() => openEditModal(modalState.row)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#2385D1] text-white text-xs font-semibold rounded-lg"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Switch to Edit</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setModalState(null)}
                        className="px-4 py-2 border border-slate-300 text-xs font-semibold rounded-lg text-[#102A43]"
                      >
                        Close
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-xs text-slate-500">
                      Changes persist directly to Cloud SQL PostgreSQL.
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setModalState(null)}
                        className="px-4 py-2 border border-slate-300 text-xs font-semibold rounded-lg text-[#102A43]"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingRow}
                        className="inline-flex items-center gap-1.5 px-5 py-2 bg-[#159447] hover:bg-[#117A3B] text-white text-xs font-semibold rounded-lg disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {savingRow
                            ? 'Saving...'
                            : modalState.mode === 'create'
                            ? 'Insert Row'
                            : 'Save Changes'}
                        </span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
