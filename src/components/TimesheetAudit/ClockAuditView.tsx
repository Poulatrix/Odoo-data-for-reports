import React, { useState, useMemo } from 'react';
import {
  UploadCloud,
  Settings,
  Download,
  Trash2,
  Filter,
  Search,
  Clock,
  Calendar,
  Users,
  RefreshCw,
  ChevronDown,
  Sparkles
} from 'lucide-react';
import {
  ClockEmployeeProfile,
  ClockImportedRecord,
  ClockJustification,
  ClockDiscrepancyRow
} from '../../types/clockAudit';
import { TimesheetAuditEmployeeItem, TimesheetWorkgroup } from '../../types/odoo';
import { buildClockDiscrepancies } from '../../utils/clockAuditEngine';
import { ClockImportModal } from './ClockImportModal';
import { ClockProfilesModal } from './ClockProfilesModal';
import { ClockDayDetailModal } from './ClockDayDetailModal';

export type ClockPeriodPreset = 'last7days' | 'currentMonth' | 'lastMonth' | 'custom';

interface ClockAuditViewProps {
  employees: TimesheetAuditEmployeeItem[];
  startDate: string;
  endDate: string;
  periodPreset?: ClockPeriodPreset;
  thresholdHours?: number;
  hideWeekends?: boolean;
  onPeriodChange?: (preset: ClockPeriodPreset) => void;
  onCustomDatesChange?: (start: string, end: string) => void;
  onToggleHideWeekends?: (hide: boolean) => void;
  onRefreshOdoo?: () => Promise<void>;
  loading?: boolean;
  workgroups?: TimesheetWorkgroup[];
  activeWorkgroupId?: string | null;
  onWorkgroupChange?: (id: string | null) => void;
  importedDatesRange?: { minD: string; maxD: string } | null;
  profiles: Record<number, ClockEmployeeProfile>;
  justifications: Record<string, ClockJustification>;
  importedRecords: ClockImportedRecord[];
  onSaveProfiles: (profiles: ClockEmployeeProfile[]) => Promise<void>;
  onSaveJustification: (justification: ClockJustification) => Promise<void>;
  onRemoveJustification: (id: string) => Promise<void>;
  onImportComplete: (records: ClockImportedRecord[]) => void;
  onClearImportedRecords: () => void;
}

interface MatrixDateColumn {
  dateStr: string;
  label: string;
  dayOfWeek: number;
  isWeekend: boolean;
}

interface MatrixRow {
  employeeId: number;
  employeeName: string;
  statusType?: string;
  contractType?: string;
  has30minTable: boolean;
  isContractor: boolean;
  totalOdoo: number;
  totalClock: number;
  totalNetClock: number;
  totalDiscrepancy: number;
  hasDiscrepancy: boolean;
  days: Map<string, ClockDiscrepancyRow>;
}

const BASE_MIN_DATE = '2020-01-01';

export const ClockAuditView: React.FC<ClockAuditViewProps> = ({
  employees,
  startDate,
  endDate,
  periodPreset = 'custom',
  hideWeekends = true,
  onPeriodChange,
  onCustomDatesChange,
  onToggleHideWeekends,
  onRefreshOdoo,
  loading = false,
  workgroups = [],
  activeWorkgroupId = null,
  onWorkgroupChange,
  importedDatesRange,
  profiles,
  justifications,
  importedRecords,
  onSaveProfiles,
  onImportComplete,
  onClearImportedRecords
}) => {
  // Modals state
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isProfilesModalOpen, setIsProfilesModalOpen] = useState(false);

  // Selected day detail modal state
  const [selectedDayDetail, setSelectedDayDetail] = useState<{
    row?: ClockDiscrepancyRow;
    employeeName: string;
    dateStr: string;
    dateLabel: string;
  } | null>(null);

  // Local table filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [filterDiscrepanciesOnly, setFilterDiscrepanciesOnly] = useState<boolean>(false);

  // 1. Build all discrepancy data
  const { rows } = useMemo(() => {
    return buildClockDiscrepancies({
      importedRecords,
      odooEmployees: employees,
      profiles,
      justifications,
      startDate,
      endDate,
      hideWeekends: false
    });
  }, [importedRecords, employees, profiles, justifications, startDate, endDate]);

  // 2. Extract unique dates list
  const dateColumns = useMemo<MatrixDateColumn[]>(() => {
    const map = new Map<string, MatrixDateColumn>();

    rows.forEach(r => {
      if (!map.has(r.date)) {
        map.set(r.date, {
          dateStr: r.date,
          label: r.formattedDate,
          dayOfWeek: r.dayOfWeek,
          isWeekend: r.isWeekend
        });
      }
    });

    if (map.size === 0 && startDate && endDate) {
      const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
      const cur = new Date(startDate);
      const end = new Date(endDate);
      while (cur <= end) {
        const dateStr = cur.toISOString().slice(0, 10);
        const dayOfWeek = cur.getDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        const day = cur.getDate().toString().padStart(2, '0');
        const month = (cur.getMonth() + 1).toString().padStart(2, '0');
        map.set(dateStr, {
          dateStr,
          label: `${dayNames[dayOfWeek]} ${day}/${month}`,
          dayOfWeek,
          isWeekend
        });
        cur.setDate(cur.getDate() + 1);
      }
    }

    const list = Array.from(map.values()).sort((a, b) => a.dateStr.localeCompare(b.dateStr));
    if (hideWeekends) {
      return list.filter(d => !d.isWeekend);
    }
    return list;
  }, [rows, startDate, endDate, hideWeekends]);

  // 3. Build Collaborator Matrix Rows
  const matrixRows = useMemo<MatrixRow[]>(() => {
    const empMap = new Map<number, MatrixRow>();

    rows.forEach(r => {
      if (!empMap.has(r.employeeId)) {
        const prof = profiles[r.employeeId];
        const has30min = prof ? prof.deductLunch !== false : true;
        const isContractor = r.statusType === 'contractor' || r.contractType === 'contractor' || prof?.status === 'contractor';

        empMap.set(r.employeeId, {
          employeeId: r.employeeId,
          employeeName: r.employeeName,
          statusType: r.statusType,
          contractType: r.contractType,
          has30minTable: has30min,
          isContractor: !!isContractor,
          totalOdoo: 0,
          totalClock: 0,
          totalNetClock: 0,
          totalDiscrepancy: 0,
          hasDiscrepancy: false,
          days: new Map()
        });
      }

      const emp = empMap.get(r.employeeId)!;
      emp.days.set(r.date, r);

      if (!hideWeekends || !r.isWeekend) {
        const totalBadgeuse = r.rawClockHours > 0 ? r.rawClockHours : r.adjustedClockHours;
        emp.totalOdoo += r.odooHours;
        emp.totalClock += totalBadgeuse;
        emp.totalNetClock += r.adjustedClockHours;
        emp.totalDiscrepancy += (totalBadgeuse - r.odooHours);

        const diffBadgeuseOdoo = Math.round((totalBadgeuse - r.odooHours) * 100) / 100;
        const isOdooGreater = r.odooHours > totalBadgeuse && Math.abs(diffBadgeuseOdoo) > 0.05;
        const isEqual = Math.abs(diffBadgeuseOdoo) <= 0.05 && r.odooHours > 0;
        const isOrangeAlert = isEqual && (emp.has30minTable || emp.isContractor);

        if (isOdooGreater || isOrangeAlert) {
          emp.hasDiscrepancy = true;
        }
      }
    });

    empMap.forEach(emp => {
      emp.totalOdoo = Math.round(emp.totalOdoo * 100) / 100;
      emp.totalClock = Math.round(emp.totalClock * 100) / 100;
      emp.totalNetClock = Math.round(emp.totalNetClock * 100) / 100;
      emp.totalDiscrepancy = Math.round(emp.totalDiscrepancy * 100) / 100;
    });

    return Array.from(empMap.values()).sort((a, b) => a.employeeName.localeCompare(b.employeeName));
  }, [rows, hideWeekends, profiles]);

  // 4. Filtered matrix rows
  const filteredMatrixRows = useMemo(() => {
    let baseList = matrixRows;
    if (activeWorkgroupId && workgroups.length > 0) {
      const activeGroup = workgroups.find(g => g.id === activeWorkgroupId);
      if (activeGroup) {
        baseList = baseList.filter(emp => activeGroup.employeeIds.includes(emp.employeeId));
      }
    }

    return baseList.filter(emp => {
      if (filterDiscrepanciesOnly && !emp.hasDiscrepancy) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        if (!emp.employeeName.toLowerCase().includes(q)) {
          return false;
        }
      }
      return true;
    });
  }, [matrixRows, activeWorkgroupId, workgroups, filterDiscrepanciesOnly, searchQuery]);

  // 5. Team Totals per Date Column
  const teamDateTotals = useMemo(() => {
    const map = new Map<string, { odoo: number; clock: number }>();
    dateColumns.forEach(d => {
      let odooSum = 0;
      let clockSum = 0;
      filteredMatrixRows.forEach(emp => {
        const dayRow = emp.days.get(d.dateStr);
        if (dayRow) {
          const totalBadgeuse = dayRow.rawClockHours > 0 ? dayRow.rawClockHours : dayRow.adjustedClockHours;
          odooSum += dayRow.odooHours;
          clockSum += totalBadgeuse;
        }
      });
      map.set(d.dateStr, {
        odoo: Math.round(odooSum * 100) / 100,
        clock: Math.round(clockSum * 100) / 100
      });
    });
    return map;
  }, [dateColumns, filteredMatrixRows]);

  // 6. Overall KPI Totals
  const overallTotals = useMemo(() => {
    let odoo = 0;
    let clock = 0;
    let greenCount = 0;
    let orangeCount = 0;
    let redCount = 0;
    let justifiedCount = 0;

    filteredMatrixRows.forEach(emp => {
      odoo += emp.totalOdoo;
      clock += emp.totalClock;

      dateColumns.forEach(col => {
        const dayRow = emp.days.get(col.dateStr);
        if (!dayRow) return;

        const odooH = dayRow.odooHours;
        const totalBadgeuse = dayRow.rawClockHours > 0 ? dayRow.rawClockHours : dayRow.adjustedClockHours;
        const diff = Math.round((totalBadgeuse - odooH) * 100) / 100;
        const isEqual = Math.abs(diff) <= 0.05 && odooH > 0;

        if (dayRow.justification && dayRow.justification.status === 'justified') {
          justifiedCount++;
        } else if (odooH === 0 && totalBadgeuse === 0) {
          // Neutral
        } else if (odooH > totalBadgeuse && Math.abs(diff) > 0.05) {
          redCount++;
        } else if (isEqual) {
          if (emp.has30minTable || emp.isContractor) {
            orangeCount++;
          } else {
            greenCount++;
          }
        } else if (diff > 0.05) {
          greenCount++;
        }
      });
    });

    odoo = Math.round(odoo * 100) / 100;
    clock = Math.round(clock * 100) / 100;
    const diff = Math.round((clock - odoo) * 100) / 100;

    return { odoo, clock, diff, greenCount, orangeCount, redCount, justifiedCount };
  }, [filteredMatrixRows, dateColumns]);

  // Export Matrix to CSV
  const handleExportCsv = () => {
    const headerRow: string[] = ['Collaborateur', 'Total Odoo (h)', 'Total Pointeuse (h)', 'Écart Global (h)'];
    dateColumns.forEach(d => {
      headerRow.push(`${d.label} [Odoo]`, `${d.label} [Badgeuse]`);
    });

    const csvLines: string[] = [headerRow.join(';')];

    filteredMatrixRows.forEach(emp => {
      const line: string[] = [
        `"${emp.employeeName}"`,
        emp.totalOdoo.toFixed(2),
        emp.totalClock.toFixed(2),
        emp.totalDiscrepancy.toFixed(2)
      ];

      dateColumns.forEach(d => {
        const dayRow = emp.days.get(d.dateStr);
        const odooH = dayRow ? dayRow.odooHours.toFixed(2) : '0.00';
        const totalBadgeuse = dayRow ? (dayRow.rawClockHours > 0 ? dayRow.rawClockHours : dayRow.adjustedClockHours).toFixed(2) : '0.00';
        line.push(odooH, totalBadgeuse);
      });

      csvLines.push(line.join(';'));
    });

    const blob = new Blob(['\uFEFF' + csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Synthese_Matrice_Pointages_${startDate}_au_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">

      {/* Top Header Card */}
      <div className="bg-panel border border-line rounded-card px-[18px] py-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[14px] font-bold text-ink">
                  Contrôle des Pointages — Matrice Croisée
                </h2>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-[5px] bg-wbg text-mut">
                  Odoo vs Badgeuse
                </span>
              </div>
              <p className="text-[12px] font-medium text-mut mt-0.5">
                Vue synthétique journalière : Total Odoo vs Total Badgeuse avec détection automatique des écarts
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setIsImportModalOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-ctl text-[12px] font-bold bg-acc text-accink hover:opacity-90 transition-opacity cursor-pointer"
            >
              <UploadCloud className="w-4 h-4" strokeWidth={1.9} />
              <span>Importer Relevé (Excel/CSV)</span>
            </button>

            <button
              type="button"
              onClick={() => setIsProfilesModalOpen(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-ctl text-[12px] font-semibold bg-panel hover:bg-hov text-ink border border-line transition-colors cursor-pointer"
            >
              <Settings className="w-4 h-4 text-mut" strokeWidth={1.9} />
              <span>Règles &amp; Tolérances</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredMatrixRows.length === 0}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-ctl text-[12px] font-semibold bg-panel hover:bg-hov text-ink border border-line disabled:opacity-50 transition-colors cursor-pointer"
              title="Exporter la matrice en CSV"
            >
              <Download className="w-4 h-4 text-mut" strokeWidth={1.9} />
              <span>Exporter CSV</span>
            </button>

            {importedRecords.length > 0 && (
              <button
                type="button"
                onClick={onClearImportedRecords}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-ctl text-[12px] font-semibold text-ko bg-kobg hover:opacity-90 transition-opacity cursor-pointer"
                title="Effacer les pointages importés"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.9} />
                <span>Vider pointages</span>
              </button>
            )}
          </div>
        </div>

        {/* Persisted Pointages Banner */}
        {importedRecords.length > 0 && importedDatesRange && (
          <div className="py-2.5 px-4 rounded-ctl bg-hov border border-line flex flex-wrap items-center justify-between gap-3 text-[12px]">
            <div className="flex items-center gap-2.5 text-ink">
              <span className="w-1.5 h-1.5 rounded-full bg-ok shrink-0" />
              <span>
                <strong>{importedRecords.length} pointage{importedRecords.length > 1 ? 's' : ''} enregistré{importedRecords.length > 1 ? 's' : ''} en base de données</strong> couvrant la période du <strong>{importedDatesRange.minD}</strong> au <strong>{importedDatesRange.maxD}</strong>.
              </span>
            </div>
            {(startDate > importedDatesRange.minD || endDate < importedDatesRange.maxD) && (
              <button
                type="button"
                onClick={() => onCustomDatesChange?.(importedDatesRange.minD, importedDatesRange.maxD)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-ctl text-[11.5px] font-bold bg-ink text-panel hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>Afficher cette période ({importedDatesRange.minD} → {importedDatesRange.maxD})</span>
              </button>
            )}
          </div>
        )}

        {/* Global KPI Stats - 7 neutral cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-4 border-t border-line">
          <div className="bg-panel rounded-card px-4 py-3.5 border border-line flex flex-col justify-between">
            <div className="text-[11px] font-semibold text-mut truncate">Collaborateurs</div>
            <div className="text-[22px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-2">
              {filteredMatrixRows.length} <span className="text-[12px] font-medium text-mut">/ {matrixRows.length}</span>
            </div>
            <div className="text-[11px] text-mut mt-2 truncate">
              {activeWorkgroupId ? 'Groupe filtré' : 'Équipe complète'}
            </div>
          </div>

          <div className="bg-panel rounded-card px-4 py-3.5 border border-line flex flex-col justify-between">
            <div className="text-[11px] font-semibold text-mut truncate">Cumul Odoo</div>
            <div className="text-[22px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-2">
              {overallTotals.odoo.toFixed(1)} <span className="text-[12px] font-medium text-mut">h</span>
            </div>
            <div className="text-[11px] text-mut mt-2">Feuilles de temps</div>
          </div>

          <div className="bg-panel rounded-card px-4 py-3.5 border border-line flex flex-col justify-between">
            <div className="text-[11px] font-semibold text-mut truncate">Cumul Badgeuse</div>
            <div className="text-[22px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-2">
              {overallTotals.clock.toFixed(1)} <span className="text-[12px] font-medium text-mut">h</span>
            </div>
            <div className="text-[11px] text-mut mt-2">Présence physique</div>
          </div>

          <div className="bg-panel rounded-card px-4 py-3.5 border border-line flex flex-col justify-between">
            <div className="text-[11px] font-semibold text-mut truncate">Écart (Badgeuse - Odoo)</div>
            <div className={`text-[22px] font-extrabold tracking-[-0.03em] leading-none mt-2 ${
              overallTotals.diff > 0 ? 'text-ok' : overallTotals.diff < 0 ? 'text-ko' : 'text-ink'
            }`}>
              {overallTotals.diff > 0 ? `+${overallTotals.diff.toFixed(1)}` : overallTotals.diff.toFixed(1)} <span className="text-[12px] font-medium text-mut">h</span>
            </div>
            <div className="text-[11px] text-mut mt-2 truncate">
              {overallTotals.diff > 0 ? 'Badgeuse > Odoo (OK)' : overallTotals.diff < 0 ? 'Odoo > Badgeuse (Alerte)' : 'Équilibre exact'}
            </div>
          </div>

          <div className="bg-panel rounded-card px-4 py-3.5 border border-line flex flex-col justify-between">
            <div className="text-[11px] font-semibold text-mut flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-ok shrink-0" />
              <span>Corrects</span>
            </div>
            <div className="text-[22px] font-extrabold tracking-[-0.03em] text-ok leading-none mt-2">
              {overallTotals.greenCount}
            </div>
            <div className="text-[11px] text-mut mt-2 truncate">Badgeuse &ge; Odoo</div>
          </div>

          <div className="bg-panel rounded-card px-4 py-3.5 border border-line flex flex-col justify-between">
            <div className="text-[11px] font-semibold text-mut flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-acc shrink-0" />
              <span>À Contrôler</span>
            </div>
            <div className="text-[22px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-2">
              {overallTotals.orangeCount}
            </div>
            <div className="text-[11px] text-mut mt-2 truncate">Pause 30m / Indép.</div>
          </div>

          <div className="bg-panel rounded-card px-4 py-3.5 border border-line flex flex-col justify-between">
            <div className="text-[11px] font-semibold text-mut flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-ko shrink-0" />
              <span>Pas correct</span>
            </div>
            <div className="text-[22px] font-extrabold tracking-[-0.03em] text-ko leading-none mt-2">
              {overallTotals.redCount}
            </div>
            <div className="text-[11px] text-mut mt-2 truncate">Odoo &gt; Badgeuse</div>
          </div>
        </div>
      </div>

      {/* TIME FILTER TOOLBAR */}
      <div className="bg-panel px-[18px] py-4 rounded-card border border-line space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">

          {/* Workgroup Selector */}
          <div className="space-y-1.5 min-w-[240px]">
            <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
              <span>Groupe de Travail</span>
            </label>
            <div className="relative">
              <select
                value={activeWorkgroupId || ''}
                onChange={(e) => onWorkgroupChange?.(e.target.value || null)}
                className="w-full pl-3 pr-8 py-1.5 text-[12px] font-semibold rounded-ctl bg-app border border-line text-ink focus:outline-none focus:border-ink cursor-pointer appearance-none"
              >
                <option value="">
                  Tous les collaborateurs ({employees.length})
                </option>
                {workgroups.map(group => (
                  <option key={group.id} value={group.id}>
                    {group.name} ({group.employeeIds.length} coll.)
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-mut absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.9} />
            </div>
          </div>

          {/* Period Presets */}
          <div className="space-y-1.5">
            <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
              <span>Période d'analyse</span>
            </label>
            <div className="flex flex-wrap items-center gap-1 bg-wbg p-1 rounded-ctl border border-line">
              <button
                type="button"
                onClick={() => onPeriodChange?.('last7days')}
                className={`px-3 py-1 text-[11.5px] font-semibold rounded-[5px] transition-colors cursor-pointer ${
                  periodPreset === 'last7days'
                    ? 'bg-ink text-panel font-bold'
                    : 'text-mut hover:text-ink'
                }`}
              >
                7 derniers jours
              </button>
              <button
                type="button"
                onClick={() => onPeriodChange?.('currentMonth')}
                className={`px-3 py-1 text-[11.5px] font-semibold rounded-[5px] transition-colors cursor-pointer ${
                  periodPreset === 'currentMonth'
                    ? 'bg-ink text-panel font-bold'
                    : 'text-mut hover:text-ink'
                }`}
              >
                Ce mois-ci
              </button>
              <button
                type="button"
                onClick={() => onPeriodChange?.('lastMonth')}
                className={`px-3 py-1 text-[11.5px] font-semibold rounded-[5px] transition-colors cursor-pointer ${
                  periodPreset === 'lastMonth'
                    ? 'bg-ink text-panel font-bold'
                    : 'text-mut hover:text-ink'
                }`}
              >
                Mois dernier
              </button>

              {importedDatesRange && (
                <button
                  type="button"
                  onClick={() => onCustomDatesChange?.(importedDatesRange.minD, importedDatesRange.maxD)}
                  className={`px-3 py-1 text-[11.5px] font-semibold rounded-[5px] transition-colors cursor-pointer flex items-center gap-1.5 ${
                    startDate === importedDatesRange.minD && endDate === importedDatesRange.maxD
                      ? 'bg-ink text-panel font-bold'
                      : 'text-mut hover:text-ink'
                  }`}
                  title={`Aligner la période sur les dates du fichier importé (${importedDatesRange.minD} au ${importedDatesRange.maxD})`}
                >
                  <Sparkles className="w-3.5 h-3.5" strokeWidth={1.9} />
                  <span>Période importée ({importedDatesRange.minD.slice(5)} au {importedDatesRange.maxD.slice(5)})</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onPeriodChange?.('custom')}
                className={`px-3 py-1 text-[11.5px] font-semibold rounded-[5px] transition-colors cursor-pointer ${
                  periodPreset === 'custom' && !(importedDatesRange && startDate === importedDatesRange.minD && endDate === importedDatesRange.maxD)
                    ? 'bg-ink text-panel font-bold'
                    : 'text-mut hover:text-ink'
                }`}
              >
                Personnalisé
              </button>
            </div>
          </div>

          {/* Custom Date Pickers */}
          <div className="flex items-center gap-2.5">
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">Du</label>
              <input
                type="date"
                min={BASE_MIN_DATE}
                value={startDate}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val) onCustomDatesChange?.(val, endDate);
                }}
                className="px-2.5 py-1.5 text-[12px] font-semibold rounded-ctl bg-app border border-line text-ink focus:outline-none focus:border-ink"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">Au</label>
              <input
                type="date"
                min={BASE_MIN_DATE}
                value={endDate}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val) onCustomDatesChange?.(startDate, val);
                }}
                className="px-2.5 py-1.5 text-[12px] font-semibold rounded-ctl bg-app border border-line text-ink focus:outline-none focus:border-ink"
              />
            </div>
          </div>

          {/* Hide Weekends toggle & Refresh Button */}
          <div className="flex items-center gap-2.5 pt-4 sm:pt-0">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-ctl bg-app border border-line text-[12px] font-medium text-ink cursor-pointer hover:bg-hov transition-colors">
              <input
                type="checkbox"
                checked={hideWeekends}
                onChange={e => onToggleHideWeekends?.(e.target.checked)}
                className="rounded-[4px] border-line accent-[var(--ink)] cursor-pointer"
              />
              <span>Masquer Sam/Dim</span>
            </label>

            {onRefreshOdoo && (
              <button
                type="button"
                onClick={onRefreshOdoo}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ctl text-[12px] font-semibold bg-panel hover:bg-hov text-ink border border-line transition-colors cursor-pointer disabled:opacity-50"
                title="Actualiser les données Odoo pour cette période"
              >
                <RefreshCw className={`w-4 h-4 text-mut ${loading ? 'animate-spin' : ''}`} strokeWidth={1.9} />
                <span>{loading ? 'Chargement...' : 'Actualiser Odoo'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Row 2: Visual Legend & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-line">
          <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut mr-1">
              Règles :
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold text-ok bg-okbg"
              title="Temps total badgeuse supérieur au temps Odoo, OU pointage égal quand la personne ne prend pas de temps de table"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-ok" />
              Correct (Badgeuse &gt; Odoo ou Sans table)
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold text-ink bg-wbg border border-line"
              title="Temps Odoo égal au temps badgeuse avec pause 30 min activée, ou statut indépendant"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-acc" />
              À vérifier (Odoo = Badgeuse + 30m table / Indép.)
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold text-ko bg-kobg"
              title="Heures imputées dans Odoo supérieures au temps de présence physique à la badgeuse"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-ko" />
              Pas correct (Odoo &gt; Badgeuse)
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold text-mut bg-wbg"
              title="Écart validé et documenté par le responsable"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-mut" />
              Justifié
            </span>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-medium text-mut">
              <span className="w-1.5 h-1.5 rounded-full bg-line" />
              0.0 h / Repos
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setFilterDiscrepanciesOnly(!filterDiscrepanciesOnly)}
              className={`px-3 py-1.5 rounded-ctl text-[12px] font-semibold transition-colors cursor-pointer flex items-center gap-1.5 border ${
                filterDiscrepanciesOnly
                  ? 'bg-ko text-panel border-ko font-bold'
                  : 'bg-panel hover:bg-hov text-ink border-line'
              }`}
            >
              <Filter className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>Écarts uniquement ({matrixRows.filter(r => r.hasDiscrepancy).length})</span>
            </button>

            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Filtrer collaborateur..."
                className="w-48 pl-8 pr-3 py-1.5 rounded-ctl text-[12px] bg-app border border-line focus:outline-none focus:border-ink text-ink placeholder-mut"
              />
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-mut" strokeWidth={1.9} />
            </div>
          </div>
        </div>
      </div>

      {/* Main Cross-Matrix Table */}
      <div className="bg-panel border border-line rounded-card overflow-hidden">
        <div className="overflow-x-auto max-h-[72vh]">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 z-30 bg-hov text-mut border-b border-line select-none">
              <tr>
                <th
                  rowSpan={2}
                  className="sticky left-0 z-40 bg-hov py-[11px] px-[18px] font-bold uppercase tracking-[0.06em] text-[10.5px] text-mut border-r border-line min-w-[210px]"
                >
                  Collaborateur
                </th>

                <th
                  rowSpan={2}
                  className="py-[11px] px-3 text-center font-bold uppercase tracking-[0.06em] text-[10.5px] text-mut border-r border-line min-w-[80px]"
                  title="Total des heures imputées dans Odoo sur la période sélectionnée"
                >
                  Tot. Odoo
                </th>

                <th
                  rowSpan={2}
                  className="py-[11px] px-3 text-center font-bold uppercase tracking-[0.06em] text-[10.5px] text-mut border-r border-line min-w-[80px]"
                  title="Total des heures de présence physique enregistrées à la badgeuse"
                >
                  Tot. Badgé
                </th>

                <th
                  rowSpan={2}
                  className="py-[11px] px-3 text-center font-bold uppercase tracking-[0.06em] text-[10.5px] text-mut border-r border-line min-w-[80px]"
                  title="Écart net : Total Badgeuse - Total Odoo"
                >
                  Écart (Δ)
                </th>

                {dateColumns.map(col => (
                  <th
                    key={col.dateStr}
                    colSpan={2}
                    className={`py-2 px-2 text-center font-bold text-[11px] border-r border-line min-w-[108px] ${
                      col.isWeekend ? 'bg-wbg text-mut' : 'bg-hov text-ink'
                    }`}
                  >
                    <div className="whitespace-nowrap">{col.label}</div>
                  </th>
                ))}
              </tr>

              <tr>
                {dateColumns.map(col => (
                  <React.Fragment key={`sub_${col.dateStr}`}>
                    <th
                      className="py-1 px-1 text-center font-bold text-[10px] uppercase tracking-[0.06em] text-mut bg-panel border-r border-line"
                      title="Total des heures imputées dans Odoo"
                    >
                      Odoo
                    </th>
                    <th
                      className="py-1 px-1 text-center font-bold text-[10px] uppercase tracking-[0.06em] text-mut bg-panel border-r border-line"
                      title="Total des heures badgées"
                    >
                      Badgeuse
                    </th>
                  </React.Fragment>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-line bg-panel text-[13px]">
              {filteredMatrixRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={4 + dateColumns.length * 2}
                    className="py-16 text-center text-mut text-[13px]"
                  >
                    <div className="flex flex-col items-center justify-center space-y-3">
                      <div className="w-10 h-10 rounded-ctl bg-wbg flex items-center justify-center text-mut">
                        <Users className="w-5 h-5" strokeWidth={1.9} />
                      </div>
                      <div className="font-bold text-ink">
                        Aucun collaborateur à afficher
                      </div>
                      <p className="text-[12px] max-w-md text-mut">
                        {importedRecords.length === 0
                          ? "Aucun relevé de pointeuse n'a encore été importé. Cliquez sur le bouton [Importer Relevé (Excel/CSV)] ci-dessus pour charger votre fichier."
                          : "Aucun résultat ne correspond aux filtres actuels (recherche ou filtre d'écarts)."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredMatrixRows.map((emp) => {
                  const isGlobalExcessOdoo = emp.totalOdoo > emp.totalClock && Math.abs(emp.totalOdoo - emp.totalClock) > 0.1;
                  const isGlobalBadgeuseGreater = emp.totalClock > emp.totalOdoo && Math.abs(emp.totalClock - emp.totalOdoo) > 0.1;
                  const isGlobalEqual = Math.abs(emp.totalClock - emp.totalOdoo) <= 0.1 && emp.totalOdoo > 0;
                  const isGlobalWarning = isGlobalEqual && (emp.has30minTable || emp.isContractor);

                  return (
                    <tr
                      key={emp.employeeId}
                      className="hover:bg-hov transition-colors"
                    >
                      {/* Collaborator Name */}
                      <td className="sticky left-0 z-20 bg-panel py-[11px] px-[18px] font-bold text-ink border-r border-line">
                        <div className="flex items-center gap-2">
                          <span className="truncate max-w-[170px]" title={emp.employeeName}>
                            {emp.employeeName}
                          </span>
                          {emp.isContractor ? (
                            <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold text-mut bg-wbg uppercase shrink-0" title="Profil Indépendant">
                              Indép.
                            </span>
                          ) : !emp.has30minTable ? (
                            <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold text-mut bg-wbg shrink-0" title="Pas de déduction repas">
                              Sans table
                            </span>
                          ) : null}
                        </div>
                      </td>

                      {/* Period Total Odoo */}
                      <td className="py-[11px] px-2 text-center font-semibold text-ink border-r border-line whitespace-nowrap">
                        {emp.totalOdoo.toFixed(1)} h
                      </td>

                      {/* Period Total Badgeuse */}
                      <td className="py-[11px] px-2 text-center font-semibold text-ink border-r border-line whitespace-nowrap">
                        {emp.totalClock.toFixed(1)} h
                      </td>

                      {/* Period Total Écart */}
                      <td className={`py-[11px] px-2 text-center font-bold border-r border-line whitespace-nowrap ${
                        isGlobalExcessOdoo
                          ? 'text-ko'
                          : isGlobalWarning
                          ? 'text-ink'
                          : isGlobalBadgeuseGreater
                          ? 'text-ok'
                          : 'text-mut'
                      }`}>
                        {emp.totalDiscrepancy > 0 ? `+${emp.totalDiscrepancy.toFixed(1)}` : emp.totalDiscrepancy.toFixed(1)} h
                      </td>

                      {/* Day Columns */}
                      {dateColumns.map(col => {
                        const dayRow = emp.days.get(col.dateStr);
                        const odooH = dayRow ? dayRow.odooHours : 0;
                        const rawClockH = dayRow ? dayRow.rawClockHours : 0;
                        const clockH = dayRow ? dayRow.adjustedClockHours : 0;
                        const totalBadgeuse = rawClockH > 0 ? rawClockH : clockH;

                        const isZero = odooH === 0 && totalBadgeuse === 0;
                        const diffBadgeuseOdoo = Math.round((totalBadgeuse - odooH) * 100) / 100;
                        const isOdooGreater = odooH > totalBadgeuse && Math.abs(diffBadgeuseOdoo) > 0.05;
                        const isEqual = Math.abs(diffBadgeuseOdoo) <= 0.05 && odooH > 0;
                        const isBadgeuseGreater = diffBadgeuseOdoo > 0.05;
                        const isJustified = dayRow?.justification && dayRow.justification.status === 'justified';

                        let odooChipClass = 'text-mut';
                        let clockChipClass = 'text-mut';
                        let cellTitle = `${emp.employeeName} — ${col.label}`;

                        if (isJustified) {
                          odooChipClass = 'bg-wbg text-ink font-semibold';
                          clockChipClass = 'bg-wbg text-ink font-semibold';
                          cellTitle = `Justifié : ${dayRow?.justification?.reasonLabel || 'Validé par le responsable'}`;
                        } else if (isZero) {
                          cellTitle = col.isWeekend ? 'Week-end' : 'Repos / 0h';
                        } else if (isOdooGreater) {
                          odooChipClass = 'bg-kobg text-ko font-bold';
                          clockChipClass = 'bg-kobg text-ko font-semibold';
                          cellTitle = `Pas correct : Heures Odoo (${odooH.toFixed(1)}h) supérieures au total badgeuse (${totalBadgeuse.toFixed(1)}h)`;
                        } else if (isEqual) {
                          if (emp.has30minTable || emp.isContractor) {
                            odooChipClass = 'bg-wbg text-ink border border-line font-bold';
                            clockChipClass = 'bg-wbg text-ink border border-line font-bold';
                            cellTitle = emp.isContractor
                              ? `Alerte Indépendant : Pointage égal (${odooH.toFixed(1)}h), contrôle requis`
                              : `Alerte Pause 30 min : Temps Odoo égal au total badgeuse (${odooH.toFixed(1)}h) avec pause 30m activée`;
                          } else {
                            odooChipClass = 'bg-okbg text-ok font-bold';
                            clockChipClass = 'bg-okbg text-ok font-bold';
                            cellTitle = `Conforme : Pas de temps de table, pointage égal (${odooH.toFixed(1)}h)`;
                          }
                        } else if (isBadgeuseGreater) {
                          if (odooH > 0) {
                            odooChipClass = 'bg-okbg text-ok font-bold';
                            clockChipClass = 'bg-okbg text-ok font-bold';
                            cellTitle = `Correct : Temps total badgeuse (${totalBadgeuse.toFixed(1)}h) supérieur aux heures Odoo (${odooH.toFixed(1)}h)`;
                          } else {
                            odooChipClass = 'text-mut';
                            clockChipClass = 'bg-okbg text-ok font-bold';
                            cellTitle = `Pointage badgé (${totalBadgeuse.toFixed(1)}h) sans imputation Odoo (0.0h)`;
                          }
                        }

                        const handleCellClick = () => {
                          setSelectedDayDetail({
                            row: dayRow,
                            employeeName: emp.employeeName,
                            dateStr: col.dateStr,
                            dateLabel: col.label
                          });
                        };

                        return (
                          <React.Fragment key={`${emp.employeeId}_${col.dateStr}`}>
                            <td
                              onClick={handleCellClick}
                              className={`py-2 px-1 text-center border-r border-line cursor-pointer hover:opacity-80 transition-opacity ${
                                col.isWeekend ? 'bg-wbg/60' : ''
                              }`}
                              title={`${cellTitle} (Cliquer pour ouvrir le détail)`}
                            >
                              <span className={`inline-block px-1.5 py-0.5 rounded-[5px] text-[11px] min-w-[46px] text-center ${odooChipClass}`}>
                                {odooH > 0 ? `${odooH.toFixed(1)} h` : col.isWeekend ? '-' : '0.0 h'}
                              </span>
                            </td>

                            <td
                              onClick={handleCellClick}
                              className={`py-2 px-1 text-center border-r border-line cursor-pointer hover:opacity-80 transition-opacity ${
                                col.isWeekend ? 'bg-wbg/60' : ''
                              }`}
                              title={`${cellTitle} (Cliquer pour ouvrir le détail)`}
                            >
                              <span className={`inline-block px-1.5 py-0.5 rounded-[5px] text-[11px] min-w-[46px] text-center ${clockChipClass}`}>
                                {totalBadgeuse > 0 ? `${totalBadgeuse.toFixed(1)} h` : col.isWeekend ? '-' : '0.0 h'}
                              </span>
                            </td>
                          </React.Fragment>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>

            {/* Matrix Footer */}
            {filteredMatrixRows.length > 0 && (
              <tfoot className="sticky bottom-0 z-20 bg-hov font-bold border-t border-line text-ink text-[12px]">
                <tr>
                  <td className="sticky left-0 z-30 bg-hov px-[18px] py-3 border-r border-line uppercase tracking-[0.04em] text-[11px]">
                    Total Équipe
                  </td>
                  <td className="py-3 px-2 text-center text-ink border-r border-line">
                    {overallTotals.odoo.toFixed(1)} h
                  </td>
                  <td className="py-3 px-2 text-center text-ink border-r border-line">
                    {overallTotals.clock.toFixed(1)} h
                  </td>
                  <td className={`py-3 px-2 text-center border-r border-line ${
                    overallTotals.diff > 0.5
                      ? 'text-ok'
                      : overallTotals.diff < -0.5
                      ? 'text-ko'
                      : 'text-ink'
                  }`}>
                    {overallTotals.diff > 0 ? `+${overallTotals.diff.toFixed(1)}` : overallTotals.diff.toFixed(1)} h
                  </td>

                  {dateColumns.map(col => {
                    const totals = teamDateTotals.get(col.dateStr) || { odoo: 0, clock: 0 };
                    return (
                      <React.Fragment key={`tot_${col.dateStr}`}>
                        <td className="py-3 px-1 text-center text-[11px] text-mut border-r border-line font-semibold">
                          {totals.odoo > 0 ? `${totals.odoo.toFixed(1)} h` : '-'}
                        </td>
                        <td className="py-3 px-1 text-center text-[11px] text-mut border-r border-line font-semibold">
                          {totals.clock > 0 ? `${totals.clock.toFixed(1)} h` : '-'}
                        </td>
                      </React.Fragment>
                    );
                  })}
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        {/* Footer Instruction */}
        <div className="bg-hov border-t border-line px-[18px] py-3 flex flex-wrap items-center justify-between text-[12px] text-mut">
          <span>
            Affichage de <strong className="text-ink">{filteredMatrixRows.length}</strong> collaborateur{filteredMatrixRows.length > 1 ? 's' : ''} sur <strong className="text-ink">{dateColumns.length}</strong> jours ouvrés.
          </span>
          <span className="text-[11.5px] text-mut">
            Astuce : Cliquez sur une cellule de la matrice pour consulter le détail des imputations et des pointages.
          </span>
        </div>
      </div>

      {/* Modals */}
      <ClockImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        availableEmployees={employees}
        startDate={startDate}
        endDate={endDate}
        onImportComplete={onImportComplete}
      />

      <ClockProfilesModal
        isOpen={isProfilesModalOpen}
        onClose={() => setIsProfilesModalOpen(false)}
        employees={employees}
        profiles={profiles}
        onSaveProfiles={onSaveProfiles}
      />

      <ClockDayDetailModal
        isOpen={!!selectedDayDetail}
        onClose={() => setSelectedDayDetail(null)}
        row={selectedDayDetail?.row}
        employeeName={selectedDayDetail?.employeeName || ''}
        dateStr={selectedDayDetail?.dateStr || ''}
        dateLabel={selectedDayDetail?.dateLabel || ''}
      />

    </div>
  );
};
