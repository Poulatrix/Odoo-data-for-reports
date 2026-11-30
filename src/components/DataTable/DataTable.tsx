import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  SlidersHorizontal,
  Download,
  FileText,
  FileSpreadsheet,
  Code,
  RefreshCw,
  CheckSquare,
  Eye,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Plus,
  Trash2,
  Building,
  Settings2,
  RotateCcw,
  X
} from 'lucide-react';
import {
  OdooModelConfig,
  OdooFieldDefinition,
  TableSortState,
  FilterCondition
} from '../../types/odoo';
import { MODEL_FIELD_DEFINITIONS } from '../../data/odooModels';
import {
  formatCurrency,
  formatDate,
  getMany2OneDisplay,
  getSelectionDisplay
} from '../../utils/formatters';
import {
  exportToCSV,
  exportToExcel,
  exportToJSON
} from '../../utils/exportUtils';
import {
  getUserIdentifier,
  getSavedColumnsForModel,
  saveColumnsForModel,
  resetSavedColumnsForModel,
  hasCustomColumnsForModel
} from '../../utils/columnPreferences';
import { RecordDetailModal } from '../RecordDetailModal';
import { ColumnCustomizerModal } from './ColumnCustomizerModal';

interface DataTableProps {
  modelConfig: OdooModelConfig;
  records: Record<string, any>[];
  totalCount: number;
  fieldDefs: Record<string, OdooFieldDefinition>;
  isLoading: boolean;
  onRefresh: (forceRefresh?: boolean) => void;
  cacheInfo?: { fromCache?: boolean; executionTimeMs?: number };
  currentUser?: string;
  isDemo?: boolean;
  onColumnsChange?: (columns: string[]) => void;
}

export const DataTable: React.FC<DataTableProps> = ({
  modelConfig,
  records,
  fieldDefs,
  isLoading,
  cacheInfo,
  currentUser,
  isDemo,
  onColumnsChange
}) => {
  // Search & Filtering State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedQuickFilter, setSelectedQuickFilter] = useState<string>('all');
  const [customFilters, setCustomFilters] = useState<FilterCondition[]>([]);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [showColumnManager, setShowColumnManager] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [isCustomizerModalOpen, setIsCustomizerModalOpen] = useState(false);

  // User storage identifier
  const userIdentifier = useMemo(() => {
    return getUserIdentifier(currentUser, isDemo);
  }, [currentUser, isDemo]);

  // Sorting
  const [sortState, setSortState] = useState<TableSortState>(
    modelConfig.defaultSort || { field: 'id', direction: 'desc' }
  );

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  // Row Selection & Inspection
  const [selectedRowIds, setSelectedRowIds] = useState<number[]>([]);
  const [inspectingRecord, setInspectingRecord] = useState<Record<string, any> | null>(null);

  // Predefined & Introspected available fields for current model
  const allAvailableFields = useMemo(() => {
    const predefinedMap = (MODEL_FIELD_DEFINITIONS[modelConfig.technicalName] || MODEL_FIELD_DEFINITIONS[modelConfig.id] || {}) as Record<string, OdooFieldDefinition>;
    const map = new Map<string, OdooFieldDefinition>();

    Object.entries(predefinedMap).forEach(([k, def]) => {
      map.set(k, def as OdooFieldDefinition);
    });

    if (fieldDefs && typeof fieldDefs === 'object') {
      Object.entries(fieldDefs).forEach(([k, def]) => {
        if (!map.has(k)) {
          map.set(k, def as OdooFieldDefinition);
        } else {
          const existing = map.get(k)!;
          map.set(k, { ...existing, ...(def as OdooFieldDefinition) });
        }
      });
    }

    (modelConfig.defaultFields || []).forEach(k => {
      if (!map.has(k)) {
        map.set(k, { name: k, string: k, type: 'char' });
      }
    });

    return Array.from(map.entries()).map(([key, def]) => ({ key, def }));
  }, [modelConfig, fieldDefs]);

  const allFieldKeys = useMemo(() => {
    return allAvailableFields.map(f => f.key);
  }, [allAvailableFields]);

  // Visible Columns state initialized per user and per model
  const [visibleColumns, setVisibleColumns] = useState<string[]>(() => {
    return getSavedColumnsForModel(
      userIdentifier,
      modelConfig.technicalName,
      modelConfig.defaultFields && modelConfig.defaultFields.length > 0
        ? modelConfig.defaultFields
        : ['id', 'name']
    );
  });

  // Keep visible columns synchronized when switching model or user profile
  useEffect(() => {
    const loaded = getSavedColumnsForModel(
      userIdentifier,
      modelConfig.technicalName,
      modelConfig.defaultFields && modelConfig.defaultFields.length > 0
        ? modelConfig.defaultFields
        : ['id', 'name']
    );
    setVisibleColumns(loaded);
    setSelectedRowIds([]);
    setCurrentPage(1);
    setSelectedQuickFilter('all');
    setCustomFilters([]);
  }, [modelConfig.id, modelConfig.technicalName, userIdentifier]);

  const handleUpdateColumns = (newCols: string[]) => {
    if (!newCols || newCols.length === 0) return;
    setVisibleColumns(newCols);
    saveColumnsForModel(userIdentifier, modelConfig.technicalName, newCols);
    if (onColumnsChange) {
      onColumnsChange(newCols);
    }
  };

  const handleResetColumns = () => {
    const defaultCols = modelConfig.defaultFields && modelConfig.defaultFields.length > 0
      ? modelConfig.defaultFields
      : ['id', 'name'];
    setVisibleColumns(defaultCols);
    resetSavedColumnsForModel(userIdentifier, modelConfig.technicalName);
    if (onColumnsChange) {
      onColumnsChange(defaultCols);
    }
  };

  const isModelCustomized = useMemo(() => {
    return hasCustomColumnsForModel(userIdentifier, modelConfig.technicalName);
  }, [userIdentifier, modelConfig.technicalName, visibleColumns]);

  // Quick Filter presets based on current model
  const quickFilters = useMemo(() => {
    const filters = [{ id: 'all', label: 'Tous' }];
    if (modelConfig.id === 'sale.order') {
      filters.push(
        { id: 'state:sale', label: 'Commandes Confirmées' },
        { id: 'state:draft', label: 'Devis & Brouillons' },
        { id: 'invoice_status:to invoice', label: 'À facturer' }
      );
    } else if (modelConfig.id === 'account.move') {
      filters.push(
        { id: 'payment_state:paid', label: 'Payées' },
        { id: 'payment_state:not_paid', label: 'Impayées' },
        { id: 'move_type:out_invoice', label: 'Factures Clients' }
      );
    } else if (modelConfig.id === 'res.partner') {
      filters.push(
        { id: 'is_company:true', label: 'Sociétés' },
        { id: 'customer:true', label: 'Avec facturation' }
      );
    } else if (modelConfig.id === 'purchase.order') {
      filters.push(
        { id: 'state:purchase', label: 'Bons de Commande' },
        { id: 'state:draft', label: 'Demandes de Prix' }
      );
    }
    return filters;
  }, [modelConfig.id]);

  // Filtered & Sorted Records
  const processedRecords = useMemo(() => {
    let list = [...records];

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      list = list.filter(row => {
        return visibleColumns.some(col => {
          const val = row[col];
          if (val === null || val === undefined) return false;
          if (Array.isArray(val)) {
            return val.some(item => String(item).toLowerCase().includes(q));
          }
          return String(val).toLowerCase().includes(q);
        });
      });
    }

    if (selectedQuickFilter !== 'all') {
      const [field, expected] = selectedQuickFilter.split(':');
      if (field && expected) {
        list = list.filter(row => {
          if (expected === 'true') return !!row[field];
          if (expected === 'false') return !row[field];
          return String(row[field]) === expected;
        });
      }
    }

    if (customFilters.length > 0) {
      list = list.filter(row => {
        return customFilters.every(f => {
          const val = row[f.field];
          if (f.operator === '=') return String(val) === String(f.value);
          if (f.operator === '!=') return String(val) !== String(f.value);
          if (f.operator === 'ilike') return String(val || '').toLowerCase().includes(String(f.value).toLowerCase());
          if (f.operator === '>') return Number(val) > Number(f.value);
          if (f.operator === '>=') return Number(val) >= Number(f.value);
          if (f.operator === '<') return Number(val) < Number(f.value);
          if (f.operator === '<=') return Number(val) <= Number(f.value);
          return true;
        });
      });
    }

    if (sortState.field) {
      list.sort((a, b) => {
        let valA = a[sortState.field];
        let valB = b[sortState.field];
        if (Array.isArray(valA)) valA = valA[1];
        if (Array.isArray(valB)) valB = valB[1];
        if (valA === valB) return 0;
        if (valA === undefined || valA === null) return 1;
        if (valB === undefined || valB === null) return -1;
        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortState.direction === 'asc' ? valA - valB : valB - valA;
        }
        return sortState.direction === 'asc'
          ? String(valA).localeCompare(String(valB))
          : String(valB).localeCompare(String(valA));
      });
    }

    return list;
  }, [records, searchTerm, selectedQuickFilter, customFilters, sortState, visibleColumns]);

  const totalPages = Math.ceil(processedRecords.length / pageSize) || 1;
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return processedRecords.slice(start, start + pageSize);
  }, [processedRecords, currentPage, pageSize]);

  const handleSort = (field: string) => {
    setSortState(prev => {
      if (prev.field === field) {
        return { field, direction: prev.direction === 'asc' ? 'desc' : 'asc' };
      }
      return { field, direction: 'asc' };
    });
  };

  const handleSelectAllOnPage = () => {
    const pageIds = paginatedRecords.map(r => r.id);
    const allSelected = pageIds.every(id => selectedRowIds.includes(id));
    if (allSelected) {
      setSelectedRowIds(prev => prev.filter(id => !pageIds.includes(id)));
    } else {
      setSelectedRowIds(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const handleToggleSelectRow = (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedRowIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleExport = (format: 'csv' | 'excel' | 'json') => {
    const dataToExport = selectedRowIds.length > 0
      ? processedRecords.filter(r => selectedRowIds.includes(r.id))
      : processedRecords;

    const baseName = `odoo_${modelConfig.technicalName.replace('.', '_')}_${new Date().toISOString().slice(0, 10)}`;

    if (format === 'csv') {
      exportToCSV(dataToExport, visibleColumns, fieldDefs, `${baseName}.csv`);
    } else if (format === 'excel') {
      exportToExcel(dataToExport, visibleColumns, fieldDefs, `${baseName}.xlsx`);
    } else if (format === 'json') {
      exportToJSON(dataToExport, `${baseName}.json`);
    }
    setShowExportMenu(false);
  };

  const handleAddCustomFilter = () => {
    const firstField = visibleColumns[0] || 'name';
    setCustomFilters(prev => [
      ...prev,
      { id: String(Date.now()), field: firstField, operator: 'ilike', value: '' }
    ]);
  };

  const handleUpdateCustomFilter = (id: string, updates: Partial<FilterCondition>) => {
    setCustomFilters(prev => prev.map(f => f.id === id ? { ...f, ...updates } : f));
  };

  const handleRemoveCustomFilter = (id: string) => {
    setCustomFilters(prev => prev.filter(f => f.id !== id));
  };

  // Cell Renderer Helper
  const renderCellContent = (row: Record<string, any>, colKey: string) => {
    const val = row[colKey];
    const fieldDef = fieldDefs[colKey];
    const fieldType = fieldDef?.type || 'char';

    if (val === null || val === undefined || val === '') {
      return <span className="text-mut">—</span>;
    }

    // 1. Many2One field: [ID] Display Name
    if (Array.isArray(val) && val.length >= 2) {
      const { id, name } = getMany2OneDisplay(val);
      return (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] bg-wbg border border-line text-ink text-[11.5px] font-medium">
          <Building className="w-3.5 h-3.5 text-mut shrink-0" strokeWidth={1.9} />
          <span className="truncate max-w-[200px]" title={name}>{name}</span>
          <span className="text-[10.5px] text-mut">#{id}</span>
        </span>
      );
    }

    // 2. Status / Selection Badges
    if (fieldType === 'selection' || colKey === 'state' || colKey === 'payment_state' || colKey === 'invoice_status') {
      const badgeConfig = modelConfig.stateBadgeMap?.[String(val)];
      const label = badgeConfig?.label || getSelectionDisplay(val, fieldDef);
      const variant = badgeConfig?.variant || 'default';

      const statusStyle =
        variant === 'success'
          ? { box: 'bg-okbg text-ok', dot: 'bg-ok' }
          : variant === 'danger'
          ? { box: 'bg-kobg text-ko', dot: 'bg-ko' }
          : { box: 'bg-wbg text-mut', dot: 'bg-mut' };

      return (
        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold ${statusStyle.box}`}>
          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusStyle.dot}`} />
          <span>{label}</span>
        </span>
      );
    }

    // 3. Monetary / Amounts
    if (fieldType === 'monetary' || colKey.includes('amount') || colKey.includes('price') || colKey.includes('credit')) {
      const num = Number(val);
      return (
        <span className="font-bold text-ink">
          {formatCurrency(num)}
        </span>
      );
    }

    // 4. Dates
    if (fieldType === 'date' || fieldType === 'datetime' || colKey.includes('date')) {
      return (
        <span className="text-mut whitespace-nowrap text-[12px] font-medium">
          {formatDate(String(val), fieldType === 'datetime')}
        </span>
      );
    }

    // 5. Booleans
    if (typeof val === 'boolean' || fieldType === 'boolean') {
      return val ? (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok">
          <span className="w-1.5 h-1.5 rounded-full bg-ok" />
          <span>OUI</span>
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
          <span className="w-1.5 h-1.5 rounded-full bg-mut" />
          <span>NON</span>
        </span>
      );
    }

    // Default char (highlight primary reference column in bold)
    const isPrimaryRef = colKey === 'name' || colKey === 'display_name';
    return (
      <span className={`text-[12.5px] break-words ${isPrimaryRef ? 'font-bold text-ink' : 'text-ink'}`} title={String(val)}>
        {String(val)}
      </span>
    );
  };

  return (
    <div className="bg-panel rounded-card border border-line overflow-hidden flex flex-col">

      {/* Top Action Toolbar */}
      <div className="px-[18px] py-3.5 border-b border-line flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">

        {/* Left: Search input + Quick Filters */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 min-w-0">
          {/* Search bar */}
          <div className="relative flex-1 max-w-sm min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-mut pointer-events-none" strokeWidth={1.9} />
            <input
              id="datatable-search-input"
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={`Rechercher dans ${modelConfig.name.toLowerCase()}...`}
              className="w-full h-[34px] pl-9 pr-8 text-[12.5px] font-medium rounded-ctl border border-line bg-app text-ink placeholder:text-mut focus:outline-none focus:border-ink transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mut hover:text-ink cursor-pointer"
                aria-label="Effacer"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.9} />
              </button>
            )}
          </div>

          {/* Quick Filter Segmented Control */}
          <div className="inline-flex items-center p-0.5 bg-wbg border border-line rounded-ctl overflow-x-auto no-scrollbar shrink-0">
            {quickFilters.map((qf) => (
              <button
                key={qf.id}
                type="button"
                onClick={() => {
                  setSelectedQuickFilter(qf.id);
                  setCurrentPage(1);
                }}
                className={`px-2.5 py-1 rounded-[5px] text-[11.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  selectedQuickFilter === qf.id
                    ? 'bg-ink text-panel'
                    : 'text-mut hover:text-ink'
                }`}
              >
                {qf.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right Tools: Filter Drawer, Column Selector, Export */}
        <div className="flex items-center gap-2 shrink-0">

          {/* Custom Filter Drawer Trigger */}
          <button
            id="filter-drawer-btn"
            type="button"
            onClick={() => setShowFilterDrawer(!showFilterDrawer)}
            className={`h-[34px] px-3 rounded-ctl text-[12px] font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
              customFilters.length > 0 || showFilterDrawer
                ? 'bg-hov border-ink text-ink'
                : 'bg-panel border-line text-ink hover:bg-hov'
            }`}
          >
            <Filter className="w-4 h-4 text-mut" strokeWidth={1.9} />
            <span>Filtres</span>
            {customFilters.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-[4px] bg-acc text-accink text-[10.5px] font-bold leading-none">
                {customFilters.length}
              </span>
            )}
          </button>

          {/* Column Visibility Selector */}
          <div className="relative">
            <button
              id="column-manager-btn"
              type="button"
              onClick={() => setShowColumnManager(!showColumnManager)}
              className={`h-[34px] px-3 rounded-ctl text-[12px] font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
                isModelCustomized
                  ? 'bg-hov border-ink text-ink'
                  : 'bg-panel border-line text-ink hover:bg-hov'
              }`}
              title="Personnaliser et afficher/masquer les colonnes"
            >
              <SlidersHorizontal className="w-4 h-4 text-mut" strokeWidth={1.9} />
              <span>Colonnes ({visibleColumns.length})</span>
              {isModelCustomized && (
                <span className="w-1.5 h-1.5 rounded-full bg-ok" title="Configuration personnalisée active" />
              )}
            </button>

            {/* Column Manager Dropdown Menu */}
            {showColumnManager && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowColumnManager(false)}
                />
                <div className="absolute right-0 mt-2 w-72 bg-panel rounded-card border border-line p-3 z-40 space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-line">
                    <div>
                      <span className="text-[12.5px] font-bold text-ink flex items-center gap-1.5">
                        <span>Colonnes</span>
                        <span className="text-[11px] font-semibold text-mut">
                          ({visibleColumns.length}/{allAvailableFields.length})
                        </span>
                      </span>
                      <p className="text-[10.5px] text-mut truncate max-w-[170px]" title={`Profil : ${userIdentifier}`}>
                        Profil : {userIdentifier}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleResetColumns}
                      className="text-[11px] text-ink hover:underline flex items-center gap-1 cursor-pointer font-semibold"
                      title="Restaurer les colonnes par défaut du modèle"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                      <span>Défaut</span>
                    </button>
                  </div>

                  {/* List of available columns */}
                  <div className="max-h-60 overflow-y-auto space-y-1 pr-1">
                    {allAvailableFields.map(({ key, def }) => {
                      const isChecked = visibleColumns.includes(key);
                      const label = def?.string || key;
                      return (
                        <label
                          key={key}
                          className={`flex items-center justify-between px-2 py-1.5 rounded-ctl text-[12px] cursor-pointer select-none transition-colors ${
                            isChecked
                              ? 'bg-hov text-ink'
                              : 'hover:bg-hov text-mut hover:text-ink'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  if (visibleColumns.length > 1) {
                                    handleUpdateColumns(visibleColumns.filter(c => c !== key));
                                  }
                                } else {
                                  handleUpdateColumns([...visibleColumns, key]);
                                }
                              }}
                              className="rounded-[4px] accent-ink cursor-pointer shrink-0"
                            />
                            <span className="truncate font-medium">{label}</span>
                          </div>
                          <span className="text-[10.5px] font-medium text-mut shrink-0 ml-1.5">
                            {def?.type || 'char'}
                          </span>
                        </label>
                      );
                    })}
                  </div>

                  {/* Open advanced modal button */}
                  <div className="pt-2 border-t border-line">
                    <button
                      type="button"
                      onClick={() => {
                        setShowColumnManager(false);
                        setIsCustomizerModalOpen(true);
                      }}
                      className="w-full py-1.5 px-3 rounded-ctl bg-wbg hover:bg-hov text-ink text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer border border-line"
                    >
                      <Settings2 className="w-4 h-4 text-mut" strokeWidth={1.9} />
                      <span>Configurateur Avancé & Réorganisation...</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Export Primary Button & Dropdown */}
          <div className="relative">
            <button
              id="export-dropdown-btn"
              type="button"
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="h-[34px] px-3.5 rounded-ctl text-[12.5px] font-bold bg-acc text-accink hover:opacity-90 flex items-center gap-1.5 transition-opacity cursor-pointer"
            >
              <Download className="w-4 h-4" strokeWidth={1.9} />
              <span>Exporter</span>
            </button>

            {showExportMenu && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setShowExportMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-52 bg-panel rounded-card border border-line py-1.5 z-40">
                  <div className="px-3 py-1 text-[10px] font-bold text-mut uppercase tracking-[0.08em]">
                    Format d&apos;export
                  </div>
                  <button
                    type="button"
                    onClick={() => handleExport('excel')}
                    className="w-full px-3 py-2 text-left text-[12px] font-medium text-ink hover:bg-hov flex items-center gap-2 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-mut" strokeWidth={1.9} />
                    <span>Excel (.xlsx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('csv')}
                    className="w-full px-3 py-2 text-left text-[12px] font-medium text-ink hover:bg-hov flex items-center gap-2 cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-mut" strokeWidth={1.9} />
                    <span>CSV (Virgule / Point-virgule)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('json')}
                    className="w-full px-3 py-2 text-left text-[12px] font-medium text-ink hover:bg-hov flex items-center gap-2 cursor-pointer"
                  >
                    <Code className="w-4 h-4 text-mut" strokeWidth={1.9} />
                    <span>JSON Structuré</span>
                  </button>
                </div>
              </>
            )}
          </div>

        </div>
      </div>

      {/* Advanced Custom Filter Drawer */}
      {showFilterDrawer && (
        <div className="px-[18px] py-3.5 bg-hov border-b border-line space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-bold text-ink flex items-center gap-1.5">
              <Filter className="w-4 h-4 text-mut" strokeWidth={1.9} />
              <span>Constructeur de Filtres Personnalisés (Domaine Odoo)</span>
            </span>
            <button
              type="button"
              onClick={handleAddCustomFilter}
              className="px-2.5 py-1 rounded-ctl bg-panel border border-line hover:bg-wbg text-[12px] font-semibold text-ink flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>Ajouter une condition</span>
            </button>
          </div>

          {customFilters.length === 0 ? (
            <div className="text-[12px] text-mut">
              Aucune condition personnalisée active. Cliquez sur &quot;Ajouter une condition&quot; pour filtrer par montant, date ou client.
            </div>
          ) : (
            <div className="space-y-2">
              {customFilters.map(filter => (
                <div key={filter.id} className="flex flex-wrap sm:flex-nowrap items-center gap-2 bg-panel p-2 rounded-ctl border border-line">
                  <select
                    value={filter.field}
                    onChange={(e) => handleUpdateCustomFilter(filter.id, { field: e.target.value })}
                    className="h-[30px] text-[12px] rounded-ctl border border-line bg-app px-2 text-ink focus:outline-none focus:border-ink"
                  >
                    {allFieldKeys.map(k => (
                      <option key={k} value={k}>
                        {fieldDefs[k]?.string || k}
                      </option>
                    ))}
                  </select>

                  <select
                    value={filter.operator}
                    onChange={(e) => handleUpdateCustomFilter(filter.id, { operator: e.target.value as any })}
                    className="h-[30px] text-[12px] rounded-ctl border border-line bg-app px-2 text-ink focus:outline-none focus:border-ink"
                  >
                    <option value="ilike">contient (ilike)</option>
                    <option value="=">égal à (=)</option>
                    <option value="!=">différent de (!=)</option>
                    <option value=">">supérieur à (&gt;)</option>
                    <option value="<">inférieur à (&lt;)</option>
                  </select>

                  <input
                    type="text"
                    value={filter.value}
                    onChange={(e) => handleUpdateCustomFilter(filter.id, { value: e.target.value })}
                    placeholder="Valeur recherchée..."
                    className="flex-1 h-[30px] text-[12px] rounded-ctl border border-line bg-app px-2.5 text-ink placeholder:text-mut focus:outline-none focus:border-ink"
                  />

                  <button
                    type="button"
                    onClick={() => handleRemoveCustomFilter(filter.id)}
                    className="w-[30px] h-[30px] flex items-center justify-center rounded-ctl text-mut hover:text-ko hover:bg-kobg transition-colors cursor-pointer"
                    aria-label="Supprimer la condition"
                  >
                    <Trash2 className="w-4 h-4" strokeWidth={1.9} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Selection Bar */}
      {selectedRowIds.length > 0 && (
        <div className="bg-ink text-panel px-[18px] py-2 flex items-center justify-between text-[12px] font-semibold">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4" strokeWidth={1.9} />
            <span>{selectedRowIds.length} ligne(s) sélectionnée(s)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport('excel')}
              className="px-2.5 py-1 rounded-ctl bg-acc text-accink text-[11.5px] font-bold cursor-pointer flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>Exporter la sélection (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedRowIds([])}
              className="opacity-80 hover:opacity-100 underline cursor-pointer ml-2"
            >
              Désélectionner tout
            </button>
          </div>
        </div>
      )}

      {/* The Main Table */}
      <div className="overflow-x-auto min-h-[350px]">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-hov border-b border-line text-[10.5px] font-bold text-mut uppercase tracking-[0.06em]">

              {/* Checkbox Column */}
              <th className="px-[18px] py-2.5 w-10 text-center">
                <input
                  type="checkbox"
                  checked={
                    paginatedRecords.length > 0 &&
                    paginatedRecords.every(r => selectedRowIds.includes(r.id))
                  }
                  onChange={handleSelectAllOnPage}
                  className="rounded-[4px] accent-ink cursor-pointer"
                />
              </th>

              {/* Dynamic Columns */}
              {visibleColumns.map((colKey) => {
                const fieldDef = fieldDefs[colKey];
                const label = fieldDef?.string || colKey;
                const isSorted = sortState.field === colKey;
                const isRightAligned = fieldDef?.type === 'monetary' || colKey.includes('amount') || colKey.includes('price');

                return (
                  <th
                    key={colKey}
                    onClick={() => handleSort(colKey)}
                    className={`px-[18px] py-2.5 whitespace-nowrap cursor-pointer select-none hover:text-ink transition-colors ${
                      isRightAligned ? 'text-right' : 'text-left'
                    }`}
                  >
                    <div className={`inline-flex items-center gap-1 ${isRightAligned ? 'justify-end' : 'justify-start'}`}>
                      <span>{label}</span>
                      {isSorted ? (
                        sortState.direction === 'asc' ? (
                          <ArrowUp className="w-3.5 h-3.5 text-ink" strokeWidth={1.9} />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5 text-ink" strokeWidth={1.9} />
                        )
                      ) : (
                        <ArrowUpDown className="w-3 h-3 text-mut opacity-50" strokeWidth={1.9} />
                      )}
                    </div>
                  </th>
                );
              })}

              {/* Actions Column */}
              <th className="px-[18px] py-2.5 w-12 text-center">
                <span className="sr-only">Actions</span>
              </th>

            </tr>
          </thead>

          <tbody className="divide-y divide-line text-[12.5px]">
            {isLoading ? (
              <tr>
                <td colSpan={visibleColumns.length + 2} className="p-12 text-center text-mut">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <RefreshCw className="w-5 h-5 text-ink animate-spin" strokeWidth={1.9} />
                    <span className="text-[12px] font-medium">Chargement des données Odoo en cours...</span>
                  </div>
                </td>
              </tr>
            ) : paginatedRecords.length === 0 ? (
              <tr>
                <td colSpan={visibleColumns.length + 2} className="p-12 text-center text-mut">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <SlidersHorizontal className="w-6 h-6 text-mut" strokeWidth={1.9} />
                    <p className="font-bold text-ink">Aucun enregistrement trouvé</p>
                    <p className="text-[12px] text-mut">
                      Essayez de modifier votre recherche ou vos filtres.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedRecords.map((row, idx) => {
                const isSelected = selectedRowIds.includes(row.id);
                return (
                  <tr
                    key={row.id || idx}
                    onClick={() => setInspectingRecord(row)}
                    className={`group transition-colors cursor-pointer ${
                      isSelected ? 'bg-hov' : 'hover:bg-hov'
                    }`}
                  >
                    {/* Checkbox */}
                    <td
                      className="px-[18px] py-[11px] text-center"
                      onClick={(e) => handleToggleSelectRow(row.id, e)}
                    >
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => {}}
                        className="rounded-[4px] accent-ink cursor-pointer"
                      />
                    </td>

                    {/* Columns */}
                    {visibleColumns.map((colKey) => {
                      const fieldDef = fieldDefs[colKey];
                      const isRightAligned = fieldDef?.type === 'monetary' || colKey.includes('amount') || colKey.includes('price');

                      return (
                        <td
                          key={colKey}
                          className={`px-[18px] py-[11px] ${isRightAligned ? 'text-right' : 'text-left'}`}
                        >
                          {renderCellContent(row, colKey)}
                        </td>
                      );
                    })}

                    {/* Inspection Eye Icon */}
                    <td className="px-[18px] py-[11px] text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setInspectingRecord(row);
                        }}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-ctl text-mut group-hover:text-ink hover:bg-wbg transition-colors cursor-pointer"
                        title="Voir le détail de l'enregistrement"
                      >
                        <Eye className="w-4 h-4" strokeWidth={1.9} />
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-[18px] py-3 border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-mut bg-hov">

        {/* Left: Records info */}
        <div className="flex items-center gap-2">
          <span>
            Affichage de <strong className="text-ink">{processedRecords.length > 0 ? (currentPage - 1) * pageSize + 1 : 0}</strong> à{' '}
            <strong className="text-ink">{Math.min(currentPage * pageSize, processedRecords.length)}</strong> sur{' '}
            <strong className="text-ink">{processedRecords.length}</strong> résultats filtrés
          </span>
          {cacheInfo?.fromCache && (
            <span className="px-2 py-0.5 rounded-[4px] text-[10.5px] font-bold bg-wbg text-mut border border-line">
              Cache Odoo
            </span>
          )}
        </div>

        {/* Right: Page controls & Page size */}
        <div className="flex items-center gap-3">

          {/* Page size selector */}
          <div className="flex items-center gap-1.5">
            <span className="text-[11.5px] font-medium">Par page :</span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setCurrentPage(1);
              }}
              className="h-[28px] text-[12px] font-semibold rounded-ctl border border-line bg-panel px-2 text-ink focus:outline-none focus:border-ink cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>

          {/* Navigation buttons */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="w-7 h-7 flex items-center justify-center rounded-ctl border border-line bg-panel text-ink disabled:opacity-40 hover:bg-wbg transition-colors cursor-pointer"
              title="Première page"
            >
              <ChevronsLeft className="w-3.5 h-3.5" strokeWidth={1.9} />
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="w-7 h-7 flex items-center justify-center rounded-ctl border border-line bg-panel text-ink disabled:opacity-40 hover:bg-wbg transition-colors cursor-pointer"
              title="Page précédente"
            >
              <ChevronLeft className="w-3.5 h-3.5" strokeWidth={1.9} />
            </button>

            <span className="px-2 font-semibold text-ink">
              {currentPage} / {totalPages}
            </span>

            <button
              type="button"
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="w-7 h-7 flex items-center justify-center rounded-ctl border border-line bg-panel text-ink disabled:opacity-40 hover:bg-wbg transition-colors cursor-pointer"
              title="Page suivante"
            >
              <ChevronRight className="w-3.5 h-3.5" strokeWidth={1.9} />
            </button>
            <button
              type="button"
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="w-7 h-7 flex items-center justify-center rounded-ctl border border-line bg-panel text-ink disabled:opacity-40 hover:bg-wbg transition-colors cursor-pointer"
              title="Dernière page"
            >
              <ChevronsRight className="w-3.5 h-3.5" strokeWidth={1.9} />
            </button>
          </div>

        </div>

      </div>

      {/* Column Customizer Modal */}
      <ColumnCustomizerModal
        isOpen={isCustomizerModalOpen}
        onClose={() => setIsCustomizerModalOpen(false)}
        modelConfig={modelConfig}
        allAvailableFields={allAvailableFields}
        visibleColumns={visibleColumns}
        onApplyColumns={handleUpdateColumns}
        onResetColumns={handleResetColumns}
        userIdentifier={userIdentifier}
        isCustomized={isModelCustomized}
      />

      {/* Record Inspector Modal */}
      <RecordDetailModal
        isOpen={!!inspectingRecord}
        onClose={() => setInspectingRecord(null)}
        record={inspectingRecord}
        modelName={modelConfig.technicalName}
        fieldDefs={fieldDefs}
      />

    </div>
  );
};
