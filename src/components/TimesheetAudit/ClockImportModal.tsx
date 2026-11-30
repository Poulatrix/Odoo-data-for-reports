import React, { useState, useRef, useMemo } from 'react';
import {
  X,
  UploadCloud,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle2,
  Download,
  Play,
  Info,
  Trash2,
  Search,
  RotateCcw,
  CheckSquare,
  Square,
  Loader2
} from 'lucide-react';
import { ClockImportedRecord } from '../../types/clockAudit';
import { TimesheetAuditEmployeeItem } from '../../types/odoo';
import {
  parsePointeuseFile,
  ParsePointeuseResult,
  generateSamplePointeuseXlsxBlob
} from '../../utils/clockSpreadsheetParser';

interface ClockImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableEmployees: TimesheetAuditEmployeeItem[];
  onImportComplete: (records: ClockImportedRecord[]) => void;
  startDate?: string;
  endDate?: string;
}

export const ClockImportModal: React.FC<ClockImportModalProps> = ({
  isOpen,
  onClose,
  availableEmployees,
  onImportComplete
}) => {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [parseResult, setParseResult] = useState<ParsePointeuseResult | null>(null);

  // Active editable records (user can delete lines before finalizing)
  const [activeRecords, setActiveRecords] = useState<ClockImportedRecord[]>([]);
  const [initialRecords, setInitialRecords] = useState<ClockImportedRecord[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [searchFilter, setSearchFilter] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const initRecordsFromParse = (res: ParsePointeuseResult, name: string) => {
    const sanitized = res.records.map((r, idx) => ({
      ...r,
      id: r.id || `row_${idx}_${r.date}_${r.employeeNameRaw}`
    }));
    setParseResult(res);
    setActiveRecords(sanitized);
    setInitialRecords(sanitized);
    setSelectedIds(new Set());
    setSearchFilter('');
    setFileName(name);
  };

  const handleFile = async (file: File) => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const res = await parsePointeuseFile(file, availableEmployees, file.name);
      initRecordsFromParse(res, file.name);
    } catch (err) {
      console.error('Error parsing file:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleLoadSample = async () => {
    setIsProcessing(true);
    try {
      const blob = generateSamplePointeuseXlsxBlob(availableEmployees, 2026);
      const arrayBuffer = await blob.arrayBuffer();
      const res = await parsePointeuseFile(
        arrayBuffer,
        availableEmployees,
        'releve_pointeuse_exemple.xlsx',
        2026
      );
      initRecordsFromParse(res, 'releve_pointeuse_exemple.xlsx (Échantillon)');
    } catch (err) {
      console.error('Error loading sample:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDownloadXlsxTemplate = () => {
    const blob = generateSamplePointeuseXlsxBlob(availableEmployees, 2026);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'modele_releve_pointeuse.xlsx';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDeleteRow = (recordId: string) => {
    setActiveRecords(prev => prev.filter(r => r.id !== recordId));
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.delete(recordId);
      return next;
    });
  };

  const handleDeleteSelected = () => {
    if (selectedIds.size === 0) return;
    setActiveRecords(prev => prev.filter(r => !selectedIds.has(r.id)));
    setSelectedIds(new Set());
  };

  const handleToggleSelect = (recordId: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(recordId)) {
        next.delete(recordId);
      } else {
        next.add(recordId);
      }
      return next;
    });
  };

  const handleToggleSelectAll = (visibleIds: string[]) => {
    const allSelected = visibleIds.length > 0 && visibleIds.every(id => selectedIds.has(id));
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (allSelected) {
        visibleIds.forEach(id => next.delete(id));
      } else {
        visibleIds.forEach(id => next.add(id));
      }
      return next;
    });
  };

  const handleResetRecords = () => {
    setActiveRecords(initialRecords);
    setSelectedIds(new Set());
  };

  const filteredRecords = useMemo(() => {
    if (!searchFilter.trim()) return activeRecords;
    const q = searchFilter.toLowerCase().trim();
    return activeRecords.filter(r =>
      r.employeeNameRaw.toLowerCase().includes(q) ||
      (r.matchedEmployeeName && r.matchedEmployeeName.toLowerCase().includes(q)) ||
      r.date.includes(q)
    );
  }, [activeRecords, searchFilter]);

  const dynamicStats = useMemo(() => {
    const totalHours = activeRecords.reduce((acc, r) => acc + r.rawHours, 0);
    const uniqueEmployees = new Set(activeRecords.map(r => r.employeeNameRaw)).size;
    let minD = '';
    let maxD = '';
    activeRecords.forEach(r => {
      if (r.date) {
        if (!minD || r.date < minD) minD = r.date;
        if (!maxD || r.date > maxD) maxD = r.date;
      }
    });
    return {
      count: activeRecords.length,
      deletedCount: initialRecords.length - activeRecords.length,
      totalHours: totalHours.toFixed(2),
      uniqueEmployees,
      dateRange: minD && maxD ? `${minD} → ${maxD}` : 'Non détectée'
    };
  }, [activeRecords, initialRecords]);

  const handleConfirmImport = async () => {
    if (!activeRecords.length || isProcessing) return;
    setIsProcessing(true);
    try {
      await onImportComplete(activeRecords);
      onClose();
    } catch (err) {
      console.error('Erreur lors de la validation de l\'import:', err);
    } finally {
      setIsProcessing(false);
    }
  };

  const visibleIds = useMemo(() => filteredRecords.map(r => r.id), [filteredRecords]);
  const isAllVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => selectedIds.has(id));

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 animate-in fade-in duration-150">
      <div className="bg-panel rounded-card border border-line w-full max-w-5xl max-h-[94vh] flex flex-col overflow-hidden text-ink">
        
        {/* Header */}
        <div className="flex items-center justify-between px-[18px] py-3.5 border-b border-line bg-hov">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[14px] font-bold text-ink">
                  Importer Relevé Pointeuse (Excel / CSV)
                </h2>
                <span className="px-2 py-0.5 rounded-[5px] text-[10.5px] font-bold bg-wbg text-mut border border-line">
                  .xlsx & .csv
                </span>
              </div>
              <p className="text-[11.5px] text-mut mt-0.5">
                Supporte la structure : [Opérateur, Date, Entrée 1, Sortie 1, Entrée 2, Sortie 2, Entrée 3, Sortie 3, Temps Effectif]
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-7 h-7 rounded-ctl text-mut hover:text-ink hover:bg-wbg flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.9} />
          </button>
        </div>

        {/* Body */}
        <div className="p-[18px] space-y-4 overflow-y-auto flex-1">
          
          {/* Top helper actions */}
          <div className="flex items-center justify-between flex-wrap gap-2 text-[12px]">
            <div className="flex items-center gap-1.5 text-mut">
              <Info className="w-4 h-4 text-mut shrink-0" strokeWidth={1.9} />
              <span>Priorité : Colonne <strong className="text-ink">Sortie_3</strong> (si valide) ou cumul <strong className="text-ink">(Sortie_1 - Entrée_1) + (Sortie_2 - Entrée_2)</strong></span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadXlsxTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ctl border border-line bg-panel text-ink hover:bg-hov font-semibold cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                <span>Modèle Excel (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={handleLoadSample}
                disabled={isProcessing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ctl border border-line bg-wbg text-ink hover:bg-hov font-semibold cursor-pointer transition-colors"
              >
                <Play className="w-3.5 h-3.5 text-ink" strokeWidth={1.9} />
                <span>Charger un exemple d'essai</span>
              </button>
            </div>
          </div>

          {/* Upload Drop Zone */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-card p-7 text-center transition-colors cursor-pointer ${
              dragActive
                ? 'border-ink bg-hov'
                : 'border-line hover:border-ink bg-wbg'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv,.txt"
              onChange={handleInputChange}
              className="hidden"
            />
            <div className="w-10 h-10 mx-auto mb-2.5 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center">
              <UploadCloud className="w-5 h-5" strokeWidth={1.9} />
            </div>
            <p className="text-[13px] font-bold text-ink">
              Glissez-déposez votre relevé Excel (.xlsx) ou CSV ici
            </p>
            <p className="text-[11.5px] text-mut mt-1">
              ou cliquez pour parcourir vos documents
            </p>
            {fileName && (
              <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-[5px] text-[11.5px] font-bold bg-panel text-ink border border-line">
                <FileSpreadsheet className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                <span>Fichier : {fileName}</span>
              </div>
            )}
          </div>

          {/* Parse Results Preview */}
          {parseResult && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {parseResult.errors.length > 0 ? (
                <div className="p-4 rounded-card bg-kobg border border-line text-ko text-[12px] flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.9} />
                  <div>
                    <div className="font-bold">Erreur de lecture du fichier :</div>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-ink">
                      {parseResult.errors.map((err, idx) => (
                        <li key={idx}>{err}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <>
                  {/* Dynamic Summary Badges */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-4 rounded-card bg-panel border border-line">
                      <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut">Lignes Conservées</div>
                      <div className="text-[22px] font-extrabold tracking-[-0.02em] text-ink mt-1 flex items-baseline gap-1.5">
                        <span>{dynamicStats.count}</span>
                        {dynamicStats.deletedCount > 0 && (
                          <span className="text-[12px] font-bold text-ko">
                            (-{dynamicStats.deletedCount})
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-4 rounded-card bg-panel border border-line">
                      <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut">
                        Collaborateurs
                      </div>
                      <div className="text-[22px] font-extrabold tracking-[-0.02em] text-ink mt-1">
                        {dynamicStats.uniqueEmployees}
                      </div>
                    </div>

                    <div className="p-4 rounded-card bg-panel border border-line">
                      <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut">
                        Cumul Badgé
                      </div>
                      <div className="text-[22px] font-extrabold tracking-[-0.02em] text-ink mt-1">
                        {dynamicStats.totalHours} <span className="text-[12px] font-semibold text-mut">h</span>
                      </div>
                    </div>

                    <div className="p-4 rounded-card bg-panel border border-line">
                      <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut">
                        Période
                      </div>
                      <div className="text-[12.5px] font-bold text-ink mt-2 truncate">
                        {dynamicStats.dateRange}
                      </div>
                    </div>
                  </div>

                  {/* Rows Table with Individual & Bulk Delete Controls */}
                  <div className="border border-line rounded-card overflow-hidden bg-panel">
                    
                    {/* Table Toolbar */}
                    <div className="bg-hov px-4 py-2.5 border-b border-line flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
                        <div className="relative flex-1 max-w-xs">
                          <Search className="w-3.5 h-3.5 text-mut absolute left-2.5 top-2.5" strokeWidth={1.9} />
                          <input
                            type="text"
                            value={searchFilter}
                            onChange={(e) => setSearchFilter(e.target.value)}
                            placeholder="Filtrer collaborateur, date..."
                            className="w-full pl-8 pr-3 py-1.5 text-[12px] rounded-ctl border border-line bg-panel text-ink placeholder:text-mut focus:outline-none focus:border-ink"
                          />
                        </div>
                        <span className="text-[11.5px] text-mut">
                          {filteredRecords.length} affichée(s) sur {activeRecords.length}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        {selectedIds.size > 0 && (
                          <button
                            type="button"
                            onClick={handleDeleteSelected}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ctl text-[12px] font-bold bg-ko hover:opacity-90 text-panel transition-opacity cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.9} />
                            <span>Supprimer la sélection ({selectedIds.size})</span>
                          </button>
                        )}

                        {dynamicStats.deletedCount > 0 && (
                          <button
                            type="button"
                            onClick={handleResetRecords}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-ctl text-[12px] font-semibold bg-panel text-ink hover:bg-wbg border border-line transition-colors cursor-pointer"
                            title="Rétablir toutes les lignes initialement détectées dans le fichier"
                          >
                            <RotateCcw className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                            <span>Rétablir ({initialRecords.length})</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Scrollable Rows Table */}
                    <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
                      <table className="w-full text-left text-[12.5px] whitespace-nowrap">
                        <thead className="bg-hov text-mut text-[10.5px] uppercase tracking-[0.06em] font-bold sticky top-0 z-10 border-b border-line">
                          <tr>
                            <th className="py-2.5 px-3 w-8 text-center">
                              <button
                                type="button"
                                onClick={() => handleToggleSelectAll(visibleIds)}
                                className="text-mut hover:text-ink cursor-pointer"
                                title={isAllVisibleSelected ? "Tout désélectionner" : "Tout sélectionner"}
                              >
                                {isAllVisibleSelected ? (
                                  <CheckSquare className="w-4 h-4 text-ink" strokeWidth={1.9} />
                                ) : (
                                  <Square className="w-4 h-4" strokeWidth={1.9} />
                                )}
                              </button>
                            </th>
                            <th className="py-2.5 px-3">Collaborateur / Opérateur</th>
                            <th className="py-2.5 px-3">Date</th>
                            <th className="py-2.5 px-3 text-center">Entrée 1 → Sortie 1</th>
                            <th className="py-2.5 px-3 text-center">Entrée 2 → Sortie 2</th>
                            <th className="py-2.5 px-3 text-center">Sortie 3 (Prioritaire)</th>
                            <th className="py-2.5 px-3 text-right">Temps Retenu</th>
                            <th className="py-2.5 px-3 text-center w-12">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {filteredRecords.length === 0 ? (
                            <tr>
                              <td colSpan={8} className="py-8 text-center text-[12px] text-mut">
                                Aucune ligne ne correspond au filtre ou toutes les lignes ont été supprimées.
                              </td>
                            </tr>
                          ) : (
                            filteredRecords.map((r, idx) => {
                              const isSelected = selectedIds.has(r.id);
                              return (
                                <tr
                                  key={r.id || idx}
                                  className={`transition-colors ${
                                    isSelected
                                      ? 'bg-wbg'
                                      : 'hover:bg-hov'
                                  }`}
                                >
                                  <td className="py-2.5 px-3 text-center">
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onChange={() => handleToggleSelect(r.id)}
                                      className="rounded border-line accent-[var(--ink)] cursor-pointer"
                                    />
                                  </td>
                                  <td className="py-2.5 px-3 font-semibold text-ink">
                                    <div className="flex flex-col">
                                      <span>{r.employeeNameRaw}</span>
                                      {r.matchedEmployeeName && r.matchedEmployeeName !== r.employeeNameRaw && (
                                        <span className="text-[11px] text-mut font-normal">
                                          → {r.matchedEmployeeName}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 text-mut text-[12px]">
                                    {r.date}
                                  </td>
                                  <td className="py-2.5 px-3 text-center text-mut text-[12px]">
                                    {r.entree1 || r.sortie1 ? `${r.entree1 || '—'} → ${r.sortie1 || '—'}` : '—'}
                                  </td>
                                  <td className="py-2.5 px-3 text-center text-mut text-[12px]">
                                    {r.entree2 || r.sortie2 ? `${r.entree2 || '—'} → ${r.sortie2 || '—'}` : '—'}
                                  </td>
                                  <td className="py-2.5 px-3 text-center text-[12px]">
                                    {r.sortie3 ? (
                                      <span className="text-ink font-semibold bg-wbg px-2 py-0.5 rounded-[5px] border border-line">
                                        {r.sortie3}
                                      </span>
                                    ) : (
                                      <span className="text-mut">Non renseigné</span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-right font-bold text-ink">
                                    <span className="inline-flex items-center gap-1.5">
                                      <span>{r.rawHours.toFixed(2)} h</span>
                                      {r.calculationMethod === 'sortie_3' && (
                                        <span className="text-[10px] font-semibold text-mut bg-wbg border border-line px-1.5 py-0.5 rounded-[4px]">
                                          Sortie_3
                                        </span>
                                      )}
                                      {r.calculationMethod === 'creneaux' && (
                                        <span className="text-[10px] font-semibold text-mut bg-wbg border border-line px-1.5 py-0.5 rounded-[4px]">
                                          Créneaux
                                        </span>
                                      )}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteRow(r.id)}
                                      className="p-1.5 rounded-ctl text-mut hover:text-ko hover:bg-kobg transition-colors cursor-pointer"
                                      title="Supprimer cette ligne avant l'import"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.9} />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-[18px] py-3.5 border-t border-line bg-hov flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-ctl text-[12px] font-semibold bg-panel border border-line text-mut hover:text-ink hover:bg-wbg transition-colors cursor-pointer"
          >
            Fermer
          </button>

          <button
            type="button"
            onClick={handleConfirmImport}
            disabled={!activeRecords.length || isProcessing}
            className="flex items-center gap-2 px-4 py-2 rounded-ctl text-[12px] font-bold bg-acc hover:opacity-90 text-accink transition-opacity cursor-pointer disabled:opacity-50"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.9} />
                <span>Enregistrement dans la base...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" strokeWidth={1.9} />
                <span>Valider et enregistrer ({activeRecords.length} lignes)</span>
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
};
