import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Clock,
  RefreshCw,
  Calendar,
  Search,
  FileSpreadsheet,
  Layers,
  Settings,
  Plus,
  CalendarOff,
  ChevronDown,
  X,
  Star,
  AlertCircle
} from 'lucide-react';
import {
  TimesheetAuditEmployeeItem,
  TimesheetAuditReportResponse,
  TimesheetDayEntry,
  TimesheetWorkgroup,
  TimesheetExclusion,
  TimesheetComplianceStatus,
  TimesheetDayStatusType,
  OdooConnectionCredentials
} from '../../types/odoo';
import { odooClient } from '../../services/odooClient';
import { exportTimesheetAuditToExcel } from '../../utils/exportUtils';
import { TimesheetMatrixTable } from './TimesheetMatrixTable';
import { TimesheetNonCompliantTable } from './TimesheetNonCompliantTable';
import { TimesheetDayDetailModal } from './TimesheetDayDetailModal';
import { TimesheetWorkgroupModal } from './TimesheetWorkgroupModal';
import { TimesheetExclusionModal } from './TimesheetExclusionModal';
import { TimesheetBulkAbsenceModal } from './TimesheetBulkAbsenceModal';
import { TimesheetManageExclusionsModal } from './TimesheetManageExclusionsModal';
import { ClockAuditView } from './ClockAuditView';
import {
  ClockEmployeeProfile,
  ClockImportedRecord,
  ClockJustification
} from '../../types/clockAudit';
import {
  loadClockProfiles,
  saveBulkClockProfiles,
  subscribeToClockProfiles,
  loadClockJustifications,
  saveClockJustification,
  deleteClockJustification,
  subscribeToClockJustifications,
  loadImportedClockRecords,
  loadImportedClockRecordsFromFirestore,
  saveNewImportedClockRecords,
  clearImportedClockRecords,
  subscribeToImportedClockRecords
} from '../../services/clockAuditStorageService';
import {
  loadWorkgroups,
  saveWorkgroups,
  loadExclusions,
  saveExclusions,
  subscribeToWorkgroups,
  subscribeToExclusions,
  getFavoriteWorkgroupId,
  setFavoriteWorkgroupId
} from '../../services/timesheetStorageService';

interface TimesheetAuditViewProps {
  credentials: OdooConnectionCredentials | null;
  isDemo: boolean;
}

type PeriodPreset = 'last7days' | 'currentMonth' | 'lastMonth' | 'custom';

const BASE_MIN_DATE = '2020-01-01';

export const TimesheetAuditView: React.FC<TimesheetAuditViewProps> = ({
  credentials,
  isDemo
}) => {
  // Preset calculations with flexible date bounds
  const calculatePresetDates = (preset: PeriodPreset): { start: string; end: string } => {
    const today = new Date();
    const formatDate = (d: Date) => {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const s = `${y}-${m}-${day}`;
      return s < BASE_MIN_DATE ? BASE_MIN_DATE : s;
    };

    if (preset === 'last7days') {
      const start = new Date(today);
      start.setDate(today.getDate() - 6);
      return { start: formatDate(start), end: formatDate(today) };
    }

    if (preset === 'currentMonth') {
      const start = new Date(today.getFullYear(), today.getMonth(), 1);
      return { start: formatDate(start), end: formatDate(today) };
    }

    if (preset === 'lastMonth') {
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const end = new Date(today.getFullYear(), today.getMonth(), 0);
      return { start: formatDate(start), end: formatDate(end) };
    }

    const defaultStart = new Date(today);
    defaultStart.setDate(today.getDate() - 6);
    return { start: formatDate(defaultStart), end: formatDate(today) };
  };

  // Filter States
  const [periodPreset, setPeriodPreset] = useState<PeriodPreset>('last7days');
  const [startDate, setStartDate] = useState<string>(() => calculatePresetDates('last7days').start);
  const [endDate, setEndDate] = useState<string>(() => calculatePresetDates('last7days').end);
  const [hideWeekends, setHideWeekends] = useState<boolean>(false);
  const [thresholdHours, setThresholdHours] = useState<number>(7.0);

  // Search by Name State
  const [nameSearchQuery, setNameSearchQuery] = useState<string>('');

  // Workgroups State & Saved Favorite Filter
  const [favoriteWorkgroupId, setFavoriteWorkgroupIdState] = useState<string | null>(() => getFavoriteWorkgroupId());
  const [workgroups, setWorkgroups] = useState<TimesheetWorkgroup[]>([]);
  const [activeWorkgroupId, setActiveWorkgroupId] = useState<string | null>(() => getFavoriteWorkgroupId());
  const [isWorkgroupModalOpen, setIsWorkgroupModalOpen] = useState<boolean>(false);

  // Exclusions State (SaaS Only)
  const [exclusions, setExclusions] = useState<Record<string, TimesheetExclusion>>({});
  const [isExclusionModalOpen, setIsExclusionModalOpen] = useState<boolean>(false);
  const [isBulkAbsenceModalOpen, setIsBulkAbsenceModalOpen] = useState<boolean>(false);
  const [isManageExclusionsModalOpen, setIsManageExclusionsModalOpen] = useState<boolean>(false);
  const [targetExclusionEmp, setTargetExclusionEmp] = useState<{ id: number; name: string } | null>(null);
  const [targetExclusionDate, setTargetExclusionDate] = useState<string>('');
  const [targetExclusionFormattedDate, setTargetExclusionFormattedDate] = useState<string>('');
  const [targetExclusionHours, setTargetExclusionHours] = useState<number>(0);

  // Sub-Tab State
  const [activeTab, setActiveTab] = useState<'matrix' | 'clock_audit'>('matrix');

  // Clock Audit State
  const [clockProfiles, setClockProfiles] = useState<Record<number, ClockEmployeeProfile>>({});
  const [clockJustifications, setClockJustifications] = useState<Record<string, ClockJustification>>({});
  const [importedClockRecords, setImportedClockRecords] = useState<ClockImportedRecord[]>(() => loadImportedClockRecords());

  // Data State
  const [loading, setLoading] = useState<boolean>(true);
  const [reportData, setReportData] = useState<TimesheetAuditReportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Modal Detail State
  const [selectedEmployee, setSelectedEmployee] = useState<TimesheetAuditEmployeeItem | null>(null);
  const [selectedDay, setSelectedDay] = useState<TimesheetDayEntry | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState<boolean>(false);
  const isInitialMount = useRef(true);

  useEffect(() => {
    let unsubExclusions: (() => void) | undefined;
    let unsubWorkgroups: (() => void) | undefined;
    let unsubClockProfiles: (() => void) | undefined;
    let unsubClockJustifications: (() => void) | undefined;
    let unsubClockRecords: (() => void) | undefined;
    let isStorageReady = false;

    async function initStorage() {
      try {
        const [loadedGroups, loadedExclusions, loadedProfiles, loadedJustifications, loadedClockRecords] = await Promise.all([
          loadWorkgroups(),
          loadExclusions(),
          loadClockProfiles(),
          loadClockJustifications(),
          loadImportedClockRecordsFromFirestore()
        ]);
        setWorkgroups(loadedGroups);
        setExclusions(loadedExclusions);
        setClockProfiles(loadedProfiles);
        setClockJustifications(loadedJustifications);
        if (loadedClockRecords && loadedClockRecords.length > 0) {
          setImportedClockRecords(loadedClockRecords);
        }

        const savedFav = getFavoriteWorkgroupId();
        if (savedFav && loadedGroups.some(g => g.id === savedFav)) {
          setActiveWorkgroupId(savedFav);
        }
      } catch (err) {
        console.warn('Init timesheet storage warning:', err);
      } finally {
        isStorageReady = true;
      }

      unsubExclusions = subscribeToExclusions((liveExclusions) => {
        setExclusions(liveExclusions);
      });
      unsubWorkgroups = subscribeToWorkgroups((liveWorkgroups) => {
        setWorkgroups(liveWorkgroups);
      });
      unsubClockProfiles = subscribeToClockProfiles((liveProfiles) => {
        setClockProfiles(liveProfiles);
      });
      unsubClockJustifications = subscribeToClockJustifications((liveJustifications) => {
        setClockJustifications(liveJustifications);
      });
      unsubClockRecords = subscribeToImportedClockRecords((liveRecords) => {
        if (isStorageReady) {
          setImportedClockRecords(liveRecords);
        } else if (liveRecords && liveRecords.length > 0) {
          setImportedClockRecords(liveRecords);
        }
      });
    }

    initStorage();

    return () => {
      if (unsubExclusions) unsubExclusions();
      if (unsubWorkgroups) unsubWorkgroups();
      if (unsubClockProfiles) unsubClockProfiles();
      if (unsubClockJustifications) unsubClockJustifications();
      if (unsubClockRecords) unsubClockRecords();
    };
  }, []);

  // Toggle Favorite / Pinned Workgroup
  const handleToggleFavoriteWorkgroup = (groupId: string | null) => {
    if (favoriteWorkgroupId === groupId) {
      setFavoriteWorkgroupId(null);
      setFavoriteWorkgroupIdState(null);
    } else {
      setFavoriteWorkgroupId(groupId);
      setFavoriteWorkgroupIdState(groupId);
    }
  };

  // Save Workgroups handler
  const handleSaveWorkgroups = async (updated: TimesheetWorkgroup[]) => {
    setWorkgroups(updated);
    if (activeWorkgroupId && !updated.some(g => g.id === activeWorkgroupId)) {
      setActiveWorkgroupId(null);
    }
    if (favoriteWorkgroupId && !updated.some(g => g.id === favoriteWorkgroupId)) {
      setFavoriteWorkgroupId(null);
      setFavoriteWorkgroupIdState(null);
    }
    await saveWorkgroups(updated);
  };

  // Save Single Exclusion handler
  const handleSaveExclusion = async (exclusion: TimesheetExclusion) => {
    const updated = {
      ...exclusions,
      [exclusion.id]: exclusion
    };
    setExclusions(updated);
    await saveExclusions(updated);
  };

  // Save Bulk Exclusions handler
  const handleSaveBulkExclusions = async (exclusionsToAdd: TimesheetExclusion[]) => {
    const updated = { ...exclusions };
    for (const item of exclusionsToAdd) {
      updated[item.id] = item;
    }
    setExclusions(updated);
    await saveExclusions(updated);
  };

  // CLOCK AUDIT HANDLERS
  const handleSaveClockProfiles = async (updatedProfiles: ClockEmployeeProfile[]) => {
    const updatedMap = { ...clockProfiles };
    updatedProfiles.forEach(p => {
      updatedMap[p.employeeId] = p;
    });
    setClockProfiles(updatedMap);
    await saveBulkClockProfiles(updatedProfiles);
  };

  const handleSaveClockJustification = async (justification: ClockJustification) => {
    const updated = {
      ...clockJustifications,
      [justification.id]: justification
    };
    setClockJustifications(updated);
    await saveClockJustification(justification);
  };

  const handleRemoveClockJustification = async (id: string) => {
    const updated = { ...clockJustifications };
    delete updated[id];
    setClockJustifications(updated);
    await deleteClockJustification(id);
  };

  const handleClockImportComplete = async (newRecords: ClockImportedRecord[]) => {
    try {
      const merged = await saveNewImportedClockRecords(newRecords, importedClockRecords);
      setImportedClockRecords(merged);

      let minD = '';
      let maxD = '';
      newRecords.forEach(r => {
        if (r.date) {
          if (!minD || r.date < minD) minD = r.date;
          if (!maxD || r.date > maxD) maxD = r.date;
        }
      });
      if (minD && maxD) {
        if (minD < startDate || maxD > endDate) {
          setStartDate(minD < startDate ? minD : startDate);
          setEndDate(maxD > endDate ? maxD : endDate);
          setPeriodPreset('custom');
        }
      }
    } catch (err) {
      console.error('Error saving imported clock records:', err);
    }
  };

  const handleClearImportedRecords = async () => {
    if (window.confirm('Voulez-vous vraiment effacer tous les pointages de la pointeuse enregistrés dans la base de données ?')) {
      setImportedClockRecords([]);
      await clearImportedClockRecords();
    }
  };

  // Direct 1-Click Validate Day
  const handleDirectValidateDay = async (
    emp: TimesheetAuditEmployeeItem,
    dateStr: string,
    day: TimesheetDayEntry
  ) => {
    const key = `${emp.id}_${dateStr}`;
    const newExclusion: TimesheetExclusion = {
      id: key,
      employeeId: emp.id,
      employeeName: emp.name,
      date: dateStr,
      reason: 'valide',
      comment: `Pointage validé conforme (${day.hours || 0}h)`,
      createdAt: new Date().toISOString()
    };
    const updated = {
      ...exclusions,
      [key]: newExclusion
    };
    setExclusions(updated);
    await saveExclusions(updated);
  };

  // Remove Exclusion handler
  const handleRemoveExclusion = async (employeeId: number, date: string) => {
    const key = `${employeeId}_${date}`;
    const updated = { ...exclusions };
    delete updated[key];
    setExclusions(updated);
    await saveExclusions(updated);
  };

  // Remove Range Exclusions handler
  const handleRemoveRangeExclusions = async (rangeStart: string, rangeEnd: string, employeeId?: number) => {
    const updated: Record<string, TimesheetExclusion> = {};
    (Object.entries(exclusions) as [string, TimesheetExclusion][]).forEach(([key, item]) => {
      if (!item || !item.date) return;
      const inRange = item.date >= rangeStart && item.date <= rangeEnd;
      const matchEmp = employeeId ? item.employeeId === employeeId : true;
      if (!(inRange && matchEmp)) {
        updated[key] = item;
      }
    });
    setExclusions(updated);
    await saveExclusions(updated);
  };

  // Calculate date span present in imported clock records
  const importedDatesRange = useMemo(() => {
    if (!importedClockRecords || importedClockRecords.length === 0) return null;
    let minD = '';
    let maxD = '';
    importedClockRecords.forEach(r => {
      if (r.date) {
        if (!minD || r.date < minD) minD = r.date;
        if (!maxD || r.date > maxD) maxD = r.date;
      }
    });
    return minD && maxD ? { minD, maxD } : null;
  }, [importedClockRecords]);

  // Load Audit Data from Odoo
  const loadAuditData = async (forceRefresh: boolean = false) => {
    setLoading(true);
    setError(null);

    let effectiveStart = startDate < BASE_MIN_DATE ? BASE_MIN_DATE : startDate;
    let effectiveEnd = endDate < BASE_MIN_DATE ? BASE_MIN_DATE : endDate;
    if (effectiveStart > effectiveEnd) {
      effectiveEnd = effectiveStart;
    }

    if (activeTab === 'clock_audit' && importedDatesRange) {
      if (importedDatesRange.minD >= BASE_MIN_DATE && importedDatesRange.minD < effectiveStart) {
        effectiveStart = importedDatesRange.minD;
      }
      if (importedDatesRange.maxD >= BASE_MIN_DATE && importedDatesRange.maxD > effectiveEnd) {
        effectiveEnd = importedDatesRange.maxD;
      }
    }

    try {
      const res = await odooClient.getTimesheetsAuditReport({
        startDate: effectiveStart,
        endDate: effectiveEnd,
        thresholdHours,
        hideWeekends: false,
        forceRefresh,
        credentials: credentials || undefined,
        isDemo
      });

      if (res.success) {
        setReportData(res);
      } else {
        setError(res.error || 'Erreur lors du calcul du suivi des pointages.');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur de communication avec le serveur.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      loadAuditData(true);
    } else {
      loadAuditData(false);
    }
  }, [startDate, endDate, thresholdHours, hideWeekends, isDemo, importedClockRecords.length, activeTab, credentials?.url, credentials?.db]);

  const handlePresetChange = (preset: PeriodPreset) => {
    setPeriodPreset(preset);
    if (preset !== 'custom') {
      const dates = calculatePresetDates(preset);
      if (startDate === dates.start && endDate === dates.end) {
        loadAuditData(true);
      } else {
        setStartDate(dates.start);
        setEndDate(dates.end);
      }
    }
  };

  const activeWorkgroup = useMemo(() => {
    if (!activeWorkgroupId) return null;
    return workgroups.find(g => g.id === activeWorkgroupId) || null;
  }, [workgroups, activeWorkgroupId]);

  const availableEmployeesList = useMemo(() => {
    if (!reportData?.records) return [];
    return reportData.records.map(r => ({
      id: r.id,
      name: r.name,
      departmentName: r.departmentName,
      jobTitle: r.jobTitle
    }));
  }, [reportData?.records]);

  const processedRecords: TimesheetAuditEmployeeItem[] = useMemo(() => {
    if (!reportData?.records) return [];

    let list = reportData.records;

    if (activeWorkgroup) {
      const memberIds = new Set(activeWorkgroup.employeeIds);
      list = list.filter(emp => memberIds.has(emp.id));
    }

    if (nameSearchQuery.trim()) {
      const query = nameSearchQuery.toLowerCase().trim();
      list = list.filter(emp => emp.name.toLowerCase().includes(query));
    }

    return list.map(emp => {
      const updatedDays: Record<string, TimesheetDayEntry> = {};
      let missingDaysCount = 0;
      let incompleteDaysCount = 0;
      let okDaysCount = 0;
      let businessDaysCount = 0;
      let excludedDaysCount = 0;
      const missingDates: string[] = [];
      const incompleteDates: string[] = [];
      const excludedDates: string[] = [];

      const rawDays = emp.days || {};
      const dateKeys = Object.keys(rawDays).sort();
      const todayStr = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());

      for (const d of dateKeys) {
        if (d < startDate || d > endDate) continue;
        const day = rawDays[d];
        if (!day) continue;
        const isToday = d === todayStr;
        const isFuture = d > todayStr;
        const exclusionKey = `${emp.id}_${d}`;
        const exclusion = exclusions[exclusionKey];
        const isValidated = Boolean(
          exclusion && (
            exclusion.reason === 'valide' ||
            (exclusion.reason === 'autre' && (day.hours > 0 || exclusion.comment?.toLowerCase().includes('valid')))
          )
        );
        const isExcluded = Boolean(exclusion && !isValidated);
        const isWeekend = day.isWeekend;
        const isBizDay = !isWeekend;

        let status: TimesheetDayStatusType = day.status;

        if (isValidated) {
          status = 'ok';
          okDaysCount++;
          if (isBizDay) businessDaysCount++;
        } else if (isExcluded) {
          status = 'excluded';
          excludedDaysCount++;
          excludedDates.push(d);
        } else if (isFuture) {
          status = 'future';
        } else if (isWeekend) {
          if (day.hours > 0) {
            status = 'ok';
          } else {
            status = 'weekend';
          }
        } else if (isToday) {
          if (day.hours >= thresholdHours) {
            status = 'ok';
            okDaysCount++;
            businessDaysCount++;
          } else {
            status = 'today';
          }
        } else {
          if (day.status === 'missing' || day.hours === 0) {
            status = 'missing';
            missingDaysCount++;
            missingDates.push(d);
            businessDaysCount++;
          } else if (day.status === 'incomplete' || day.hours < thresholdHours) {
            status = 'incomplete';
            incompleteDaysCount++;
            incompleteDates.push(d);
            businessDaysCount++;
          } else {
            status = 'ok';
            okDaysCount++;
            businessDaysCount++;
          }
        }

        updatedDays[d] = {
          ...day,
          status,
          isExcluded,
          isValidated,
          exclusionReason: exclusion?.reason,
          exclusionComment: exclusion?.comment
        };
      }

      const complianceStatus: TimesheetComplianceStatus = missingDaysCount > 0
        ? 'NOK'
        : incompleteDaysCount > 0
        ? 'CHECK'
        : 'OK';

      const complianceRate = businessDaysCount > 0
        ? Math.min(100, Math.round((okDaysCount / businessDaysCount) * 100))
        : 100;

      const expectedHours = Math.round(businessDaysCount * thresholdHours * 100) / 100;

      return {
        ...emp,
        days: updatedDays,
        businessDaysCount,
        expectedHours,
        missingDaysCount,
        incompleteDaysCount,
        okDaysCount,
        excludedDaysCount,
        missingDates,
        incompleteDates,
        excludedDates,
        complianceStatus,
        complianceRate
      };
    });
  }, [reportData?.records, activeWorkgroup, nameSearchQuery, exclusions, hideWeekends, thresholdHours, startDate, endDate]);

  // Handle Export to Excel
  const handleExportExcel = async () => {
    if (!processedRecords.length) return;
    setIsExporting(true);
    try {
      await exportTimesheetAuditToExcel({
        records: processedRecords,
        summary: reportData?.summary,
        startDate,
        endDate,
        thresholdHours
      });
    } catch (err) {
      console.error('Error exporting timesheets to Excel:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Open Day Detail Modal
  const handleOpenDayDetail = (emp: TimesheetAuditEmployeeItem, day?: TimesheetDayEntry) => {
    const updatedEmp = processedRecords.find(e => e.id === emp.id) || emp;
    setSelectedEmployee(updatedEmp);
    setSelectedDay(day || null);
    setIsDetailModalOpen(true);
  };

  // Open Quick Exclusion Modal
  const handleOpenQuickExclusion = (emp: TimesheetAuditEmployeeItem, dateStr: string, day: TimesheetDayEntry) => {
    setTargetExclusionEmp({ id: emp.id, name: emp.name });
    setTargetExclusionDate(dateStr);
    setTargetExclusionFormattedDate(day.formattedDate || dateStr);
    setTargetExclusionHours(day.hours || 0);
    setIsExclusionModalOpen(true);
  };

  const summary = reportData?.summary;

  const matrixDateList = useMemo(() => {
    if (!summary?.dateList) return [];
    return summary.dateList.filter(d => {
      if (d.date < startDate || d.date > endDate) return false;
      if (hideWeekends && d.isWeekend) return false;
      return true;
    });
  }, [summary?.dateList, startDate, endDate, hideWeekends]);

  return (
    <div className="space-y-4">

      {/* Top Action Bar */}
      <div className="bg-panel border border-line rounded-card px-[18px] py-[14px] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
            <Clock className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[14px] font-bold text-ink">
                Contrôle des Pointages
              </h2>
              <span className="px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                Audit RH
              </span>
            </div>
            <p className="text-[12px] font-medium text-mut mt-0.5">
              Suivi des pointages par groupe de travail, contrôle de conformité et gestion des absences justifiées
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setIsBulkAbsenceModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-ctl text-[12px] font-bold bg-acc text-accink hover:opacity-90 transition-opacity cursor-pointer"
            title="Déclarer une plage de congés ou d'absence pour un collaborateur"
          >
            <Plus className="w-4 h-4" strokeWidth={1.9} />
            <span>+ Déclarer une Absence / Congé</span>
          </button>

          <button
            onClick={() => setIsManageExclusionsModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-ctl text-[12px] font-semibold bg-panel border border-line text-ink hover:bg-hov transition-colors cursor-pointer"
            title="Consulter, filtrer ou nettoyer les justifications et congés enregistrés"
          >
            <CalendarOff className="w-4 h-4 text-mut" strokeWidth={1.9} />
            <span>Gérer justifications ({Object.keys(exclusions).length})</span>
          </button>

          <button
            onClick={() => loadAuditData(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-ctl text-[12px] font-semibold bg-panel border border-line text-ink hover:bg-hov transition-colors cursor-pointer disabled:opacity-60"
            title="Forcer le rafraîchissement depuis Odoo"
          >
            <RefreshCw className={`w-4 h-4 text-mut ${loading ? 'animate-spin' : ''}`} strokeWidth={1.9} />
            <span>Actualiser</span>
          </button>

          <button
            onClick={handleExportExcel}
            disabled={loading || isExporting || !processedRecords.length}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-ctl text-[12px] font-semibold bg-panel border border-line text-ink hover:bg-hov transition-colors cursor-pointer disabled:opacity-60"
          >
            <FileSpreadsheet className="w-4 h-4 text-ok" strokeWidth={1.9} />
            <span>{isExporting ? 'Génération...' : 'Exporter Excel Pro'}</span>
          </button>
        </div>
      </div>

      {/* Sub-navigation Tabs - Segmented Control */}
      <div className="flex items-center gap-1 p-1 bg-wbg rounded-ctl border border-line w-fit">
        <button
          type="button"
          onClick={() => setActiveTab('matrix')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-[5px] text-[12px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'matrix'
              ? 'bg-ink text-panel font-bold'
              : 'text-mut hover:text-ink'
          }`}
        >
          <Layers className="w-4 h-4" strokeWidth={1.9} />
          <span>Matrice &amp; Conformité Odoo</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('clock_audit')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-[5px] text-[12px] font-semibold transition-colors cursor-pointer ${
            activeTab === 'clock_audit'
              ? 'bg-ink text-panel font-bold'
              : 'text-mut hover:text-ink'
          }`}
        >
          <Clock className="w-4 h-4" strokeWidth={1.9} />
          <span>Audit Pointeuse (CSV)</span>
          {importedClockRecords.length > 0 ? (
            <span className={`px-1.5 py-0.5 rounded-[4px] text-[10.5px] font-bold ${
              activeTab === 'clock_audit'
                ? 'bg-panel/20 text-panel'
                : 'bg-panel text-ink border border-line'
            }`}>
              {importedClockRecords.length}
            </span>
          ) : (
            <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold bg-acc text-accink">
              Nouveau
            </span>
          )}
        </button>
      </div>

      {/* Tab 2: Audit Pointeuse (CSV) */}
      {activeTab === 'clock_audit' ? (
        <ClockAuditView
          employees={reportData?.records || []}
          startDate={startDate}
          endDate={endDate}
          periodPreset={periodPreset}
          thresholdHours={thresholdHours}
          hideWeekends={hideWeekends}
          onPeriodChange={handlePresetChange}
          onCustomDatesChange={(start, end) => {
            setStartDate(start);
            setEndDate(end);
            setPeriodPreset('custom');
          }}
          onToggleHideWeekends={setHideWeekends}
          onRefreshOdoo={() => loadAuditData(true)}
          loading={loading}
          workgroups={workgroups}
          activeWorkgroupId={activeWorkgroupId}
          onWorkgroupChange={setActiveWorkgroupId}
          importedDatesRange={importedDatesRange}
          profiles={clockProfiles}
          justifications={clockJustifications}
          importedRecords={importedClockRecords}
          onSaveProfiles={handleSaveClockProfiles}
          onSaveJustification={handleSaveClockJustification}
          onRemoveJustification={handleRemoveClockJustification}
          onImportComplete={handleClockImportComplete}
          onClearImportedRecords={handleClearImportedRecords}
        />
      ) : (
        <>
          {/* Filter Toolbar Card */}
          <div className="bg-panel px-[18px] py-4 rounded-card border border-line space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">

              {/* Workgroup Selector & Favorite Pin */}
              <div className="space-y-1.5 min-w-[280px]">
                <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span>Groupe de Travail</span>
                    {activeWorkgroupId && favoriteWorkgroupId === activeWorkgroupId && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold bg-accsoft text-accsoftink normal-case">
                        <Star className="w-3 h-3 fill-current" strokeWidth={1.9} />
                        Favori par défaut
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => setIsWorkgroupModalOpen(true)}
                    className="text-[11px] text-ink hover:underline font-semibold cursor-pointer flex items-center gap-1 normal-case"
                  >
                    <Settings className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                    <span>Gérer les groupes</span>
                  </button>
                </label>

                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <select
                      value={activeWorkgroupId || ''}
                      onChange={(e) => setActiveWorkgroupId(e.target.value || null)}
                      className="w-full pl-3 pr-8 py-2 text-[12px] font-semibold rounded-ctl bg-app border border-line text-ink focus:outline-none focus:border-ink cursor-pointer appearance-none"
                    >
                      <option value="">
                        {favoriteWorkgroupId === null ? '★ ' : ''}Tous les collaborateurs ({reportData?.records.length || 0})
                      </option>
                      {workgroups.map(group => (
                        <option key={group.id} value={group.id}>
                          {favoriteWorkgroupId === group.id ? '★ ' : ''}{group.name} ({group.employeeIds.length} coll.)
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-mut absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.9} />
                  </div>

                  {/* Favorite Star Pin */}
                  <button
                    onClick={() => handleToggleFavoriteWorkgroup(activeWorkgroupId)}
                    className={`p-2 rounded-ctl border transition-colors cursor-pointer flex items-center justify-center shrink-0 ${
                      activeWorkgroupId && favoriteWorkgroupId === activeWorkgroupId
                        ? 'bg-acc text-accink border-acc'
                        : 'bg-panel text-mut hover:text-ink border-line hover:bg-hov'
                    }`}
                    title={
                      activeWorkgroupId && favoriteWorkgroupId === activeWorkgroupId
                        ? 'Filtre favori actif (cliquer pour retirer la vue par défaut)'
                        : activeWorkgroupId
                        ? 'Figer ce groupe comme favori par défaut au démarrage'
                        : 'Figer la vue complète (Tous les collaborateurs) par défaut'
                    }
                  >
                    <Star className={`w-4 h-4 ${activeWorkgroupId && favoriteWorkgroupId === activeWorkgroupId ? 'fill-current' : ''}`} strokeWidth={1.9} />
                  </button>

                  <button
                    onClick={() => setIsWorkgroupModalOpen(true)}
                    className="p-2 rounded-ctl bg-panel hover:bg-hov text-ink border border-line cursor-pointer shrink-0 transition-colors"
                    title="Créer un nouveau groupe de travail"
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.9} />
                  </button>
                </div>
              </div>

              {/* Period Presets */}
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">
                  Période d'analyse
                </label>
                <div className="flex flex-wrap items-center gap-1 bg-wbg p-1 rounded-ctl border border-line">
                  <button
                    type="button"
                    onClick={() => handlePresetChange('last7days')}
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
                    onClick={() => handlePresetChange('currentMonth')}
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
                    onClick={() => handlePresetChange('lastMonth')}
                    className={`px-3 py-1 text-[11.5px] font-semibold rounded-[5px] transition-colors cursor-pointer ${
                      periodPreset === 'lastMonth'
                        ? 'bg-ink text-panel font-bold'
                        : 'text-mut hover:text-ink'
                    }`}
                  >
                    Mois dernier
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePresetChange('custom')}
                    className={`px-3 py-1 text-[11.5px] font-semibold rounded-[5px] transition-colors cursor-pointer ${
                      periodPreset === 'custom'
                        ? 'bg-ink text-panel font-bold'
                        : 'text-mut hover:text-ink'
                    }`}
                  >
                    Personnalisé
                  </button>
                </div>
              </div>

              {/* Custom Date Pickers */}
              <div className="flex items-center gap-2">
                <div className="space-y-1.5">
                  <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">
                    Du
                  </label>
                  <input
                    type="date"
                    min={BASE_MIN_DATE}
                    value={startDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) {
                        setStartDate(val);
                        setPeriodPreset('custom');
                      }
                    }}
                    className="px-3 py-1.5 text-[12px] font-semibold rounded-ctl bg-app border border-line text-ink focus:outline-none focus:border-ink"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">
                    Au
                  </label>
                  <input
                    type="date"
                    min={BASE_MIN_DATE}
                    value={endDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) {
                        setEndDate(val);
                        setPeriodPreset('custom');
                      }
                    }}
                    className="px-3 py-1.5 text-[12px] font-semibold rounded-ctl bg-app border border-line text-ink focus:outline-none focus:border-ink"
                  />
                </div>
              </div>

              {/* Daily Threshold */}
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">
                  Seuil (h/jour)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="1"
                    max="12"
                    step="0.5"
                    value={thresholdHours}
                    onChange={(e) => setThresholdHours(Math.max(1, Number(e.target.value) || 7))}
                    className="w-18 px-3 py-1.5 text-[12px] font-bold rounded-ctl bg-app border border-line text-ink text-center focus:outline-none focus:border-ink"
                  />
                  <span className="text-[12px] text-mut font-medium">h</span>
                </div>
              </div>

              {/* Weekends toggle */}
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">
                  Weekends
                </label>
                <label className="flex items-center gap-2 text-[12px] font-medium text-ink cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={hideWeekends}
                    onChange={(e) => setHideWeekends(e.target.checked)}
                    className="w-4 h-4 rounded-[4px] border-line accent-[var(--ink)] cursor-pointer"
                  />
                  <span>Masquer Sam/Dim</span>
                </label>
              </div>
            </div>
          </div>

          {/* Name Search Bar */}
          <div className="flex items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-mut absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.9} />
              <input
                type="text"
                placeholder="Filtrer par nom de collaborateur..."
                value={nameSearchQuery}
                onChange={(e) => setNameSearchQuery(e.target.value)}
                className="w-full pl-9 pr-9 py-2 text-[12px] rounded-ctl bg-panel border border-line text-ink placeholder-mut focus:outline-none focus:border-ink"
              />
              {nameSearchQuery && (
                <button
                  onClick={() => setNameSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-mut hover:text-ink cursor-pointer"
                >
                  <X className="w-4 h-4" strokeWidth={1.9} />
                </button>
              )}
            </div>

            <div className="text-[12px] text-mut font-medium">
              Affichage de <span className="font-bold text-ink">{processedRecords.length}</span> collaborateur(s)
              {activeWorkgroup && ` dans « ${activeWorkgroup.name} »`}
            </div>
          </div>

          {/* Error Display */}
          {error && (
            <div className="p-4 rounded-card bg-kobg border border-ko/30 text-ko flex items-start gap-3">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.9} />
              <div className="space-y-1">
                <h4 className="text-[12px] font-bold">Erreur de chargement des pointages Odoo</h4>
                <p className="text-[12px]">{error}</p>
              </div>
            </div>
          )}

          {/* Loading Skeleton */}
          {loading && !reportData ? (
            <div className="p-12 rounded-card bg-panel border border-line text-center space-y-3">
              <RefreshCw className="w-6 h-6 text-mut animate-spin mx-auto" strokeWidth={1.9} />
              <p className="text-[13px] font-semibold text-ink">
                Analyse des feuilles de temps Odoo en cours...
              </p>
              <p className="text-[12px] text-mut">
                Chargement de la matrice journalière pour la période sélectionnée.
              </p>
            </div>
          ) : (
            <>
              {/* 1. Matrice Journalière */}
              <TimesheetMatrixTable
                records={processedRecords}
                dateList={matrixDateList}
                thresholdHours={thresholdHours}
                onSelectEmployeeDay={handleOpenDayDetail}
                onQuickExclusion={handleOpenQuickExclusion}
              />

              {/* 2. Détail des Journées Non Conformes */}
              <TimesheetNonCompliantTable
                employees={processedRecords}
                thresholdHours={thresholdHours}
                onOpenDetailModal={handleOpenDayDetail}
                onQuickExclusion={handleOpenQuickExclusion}
                onDirectValidateDay={handleDirectValidateDay}
                exclusions={exclusions}
              />
            </>
          )}
        </>
      )}

      {/* Day / Employee Detail Modal */}
      <TimesheetDayDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        employee={selectedEmployee}
        selectedDay={selectedDay}
        thresholdHours={thresholdHours}
        onOpenExclusionModal={(emp, date, day) => {
          setIsDetailModalOpen(false);
          handleOpenQuickExclusion(emp, date, day);
        }}
        onDirectValidateDay={handleDirectValidateDay}
        exclusions={exclusions}
      />

      {/* Workgroups Management Modal */}
      <TimesheetWorkgroupModal
        isOpen={isWorkgroupModalOpen}
        onClose={() => setIsWorkgroupModalOpen(false)}
        workgroups={workgroups}
        onSaveWorkgroups={handleSaveWorkgroups}
        availableEmployees={availableEmployeesList}
        activeWorkgroupId={activeWorkgroupId}
        onSelectWorkgroup={(id) => setActiveWorkgroupId(id)}
        favoriteWorkgroupId={favoriteWorkgroupId}
        onSetFavoriteWorkgroup={handleToggleFavoriteWorkgroup}
      />

      {/* Day Exclusion Modal */}
      <TimesheetExclusionModal
        isOpen={isExclusionModalOpen}
        onClose={() => setIsExclusionModalOpen(false)}
        employeeId={targetExclusionEmp?.id || null}
        employeeName={targetExclusionEmp?.name || ''}
        date={targetExclusionDate}
        formattedDate={targetExclusionFormattedDate}
        currentHours={targetExclusionHours}
        existingExclusion={targetExclusionEmp ? exclusions[`${targetExclusionEmp.id}_${targetExclusionDate}`] : null}
        onSaveExclusion={handleSaveExclusion}
        onRemoveExclusion={handleRemoveExclusion}
      />

      {/* Bulk Absence / Leave Modal */}
      <TimesheetBulkAbsenceModal
        isOpen={isBulkAbsenceModalOpen}
        onClose={() => setIsBulkAbsenceModalOpen(false)}
        availableEmployees={availableEmployeesList}
        workgroups={workgroups}
        activeWorkgroupId={activeWorkgroupId}
        currentStartDate={startDate}
        currentEndDate={endDate}
        onSaveBulkExclusions={handleSaveBulkExclusions}
      />

      {/* Manage & Clean Exclusions Modal */}
      <TimesheetManageExclusionsModal
        isOpen={isManageExclusionsModalOpen}
        onClose={() => setIsManageExclusionsModalOpen(false)}
        exclusions={exclusions}
        onRemoveExclusion={handleRemoveExclusion}
        onRemoveRangeExclusions={handleRemoveRangeExclusions}
      />

    </div>
  );
};
