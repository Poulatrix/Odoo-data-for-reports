import React, { useState, useMemo, useRef, useEffect } from 'react';
import { 
  X, 
  Calendar, 
  CalendarOff, 
  Check, 
  Users, 
  User, 
  Palmtree, 
  HeartPulse, 
  Sparkles, 
  HelpCircle, 
  Search, 
  CheckSquare, 
  Square, 
  ShieldCheck, 
  ArrowRight, 
  ArrowLeft, 
  Trash2, 
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  UserCheck
} from 'lucide-react';
import { 
  TimesheetExclusion, 
  TimesheetExclusionReason, 
  TimesheetWorkgroup 
} from '../../types/odoo';

export interface BulkAbsenceEmployeeItem {
  id: number;
  name: string;
  departmentName?: string;
  jobTitle?: string;
}

interface TimesheetBulkAbsenceModalProps {
  isOpen: boolean;
  onClose: () => void;
  availableEmployees?: BulkAbsenceEmployeeItem[];
  employees?: BulkAbsenceEmployeeItem[];
  workgroups?: TimesheetWorkgroup[];
  activeWorkgroupId?: string | null;
  currentStartDate?: string;
  currentEndDate?: string;
  onSaveBulkExclusions: (exclusionsToAdd: TimesheetExclusion[]) => void;
}

const BASE_MIN_DATE = '2020-01-01';

const FRENCH_DAYS_SHORT = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
const FRENCH_MONTHS_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

function formatFrenchDateShort(isoDate: string): string {
  const d = new Date(isoDate);
  const dayName = FRENCH_DAYS_SHORT[d.getDay()];
  const dayNum = String(d.getDate()).padStart(2, '0');
  const monthName = FRENCH_MONTHS_SHORT[d.getMonth()];
  return `${dayName} ${dayNum} ${monthName}`;
}

export const TimesheetBulkAbsenceModal: React.FC<TimesheetBulkAbsenceModalProps> = ({
  isOpen,
  onClose,
  availableEmployees = [],
  employees = [],
  workgroups = [],
  currentStartDate = '',
  currentEndDate = '',
  onSaveBulkExclusions
}) => {
  // Extract all valid distinct employees present in real Odoo list
  const allEmployees = useMemo(() => {
    const raw = availableEmployees && availableEmployees.length > 0 ? availableEmployees : employees;
    if (!raw || raw.length === 0) return [];
    
    const seen = new Set<number>();
    const valid: BulkAbsenceEmployeeItem[] = [];
    for (const emp of raw) {
      if (emp && typeof emp.id === 'number' && emp.name && !seen.has(emp.id)) {
        seen.add(emp.id);
        valid.push(emp);
      }
    }
    return valid;
  }, [availableEmployees, employees]);

  const [step, setStep] = useState<1 | 2>(1);

  const [selectedReason, setSelectedReason] = useState<TimesheetExclusionReason>('conge');
  const [startDate, setStartDate] = useState<string>(
    currentStartDate && currentStartDate >= BASE_MIN_DATE ? currentStartDate : new Date().toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState<string>(
    currentEndDate && currentEndDate >= BASE_MIN_DATE ? currentEndDate : new Date().toISOString().slice(0, 10)
  );
  const [excludeBusinessDaysOnly, setExcludeBusinessDaysOnly] = useState<boolean>(true);
  const [comment, setComment] = useState<string>('');
  
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [employeeSearch, setEmployeeSearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  
  // Selected employee IDs set - STRICTLY EMPTY BY DEFAULT AS REQUESTED
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<number[]>([]);

  useEffect(() => {
    if (isOpen) {
      setStep(1);
      setSelectedEmployeeIds([]);
      setIsDropdownOpen(false);
      setEmployeeSearch('');
    }
  }, [isOpen]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDropdownOpen]);

  const filteredEmployees = useMemo(() => {
    if (!allEmployees || allEmployees.length === 0) return [];
    if (!employeeSearch.trim()) return allEmployees;
    const q = employeeSearch.toLowerCase().trim();
    return allEmployees.filter(e => 
      e.name.toLowerCase().includes(q) || 
      (e.jobTitle && e.jobTitle.toLowerCase().includes(q)) ||
      (e.departmentName && e.departmentName.toLowerCase().includes(q))
    );
  }, [allEmployees, employeeSearch]);

  const generatedDates = useMemo(() => {
    if (!startDate || !endDate) return [];
    const dStart = new Date(startDate);
    const dEnd = new Date(endDate);
    if (dStart > dEnd) return [];

    const dates: string[] = [];
    const current = new Date(dStart);

    while (current <= dEnd) {
      const dayOfWeek = current.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

      if (!excludeBusinessDaysOnly || !isWeekend) {
        const iso = current.toISOString().slice(0, 10);
        if (iso >= BASE_MIN_DATE) {
          dates.push(iso);
        }
      }
      current.setDate(current.getDate() + 1);
    }
    return dates;
  }, [startDate, endDate, excludeBusinessDaysOnly]);

  const totalExclusionsCount = selectedEmployeeIds.length * generatedDates.length;

  const toggleEmployee = (empId: number) => {
    setSelectedEmployeeIds(prev => 
      prev.includes(empId) ? prev.filter(id => id !== empId) : [...prev, empId]
    );
  };

  const handleRemoveEmployee = (empId: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedEmployeeIds(prev => prev.filter(id => id !== empId));
  };

  const handleSelectAllFiltered = () => {
    const allFilteredIds = filteredEmployees.map(e => e.id);
    const isAllSelected = allFilteredIds.length > 0 && allFilteredIds.every(id => selectedEmployeeIds.includes(id));
    if (isAllSelected) {
      setSelectedEmployeeIds(prev => prev.filter(id => !allFilteredIds.includes(id)));
    } else {
      setSelectedEmployeeIds(prev => Array.from(new Set([...prev, ...allFilteredIds])));
    }
  };

  const handleClearAll = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setSelectedEmployeeIds([]);
  };

  const handleSelectWorkgroup = (wg: TimesheetWorkgroup) => {
    const validWgIds = wg.employeeIds.filter(id => allEmployees.some(e => e.id === id));
    setSelectedEmployeeIds(prev => Array.from(new Set([...prev, ...validWgIds])));
  };

  const handleSave = () => {
    if (selectedEmployeeIds.length === 0 || generatedDates.length === 0) return;

    const newExclusions: TimesheetExclusion[] = [];
    const now = new Date().toISOString();

    for (const empId of selectedEmployeeIds) {
      const emp = allEmployees.find(e => e.id === empId);
      if (!emp) continue;
      const empName = emp.name;

      for (const d of generatedDates) {
        newExclusions.push({
          id: `${empId}_${d}`,
          employeeId: empId,
          employeeName: empName,
          date: d,
          reason: selectedReason,
          comment: comment.trim() || undefined,
          createdAt: now
        });
      }
    }

    onSaveBulkExclusions(newExclusions);
    onClose();
  };

  const REASONS_LIST: {
    id: TimesheetExclusionReason;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    colorClass: string;
    badgeClass: string;
  }[] = [
    {
      id: 'conge',
      label: 'Congé / RTT',
      description: 'Congés payés, RTT, congés sans solde, pont',
      icon: Palmtree,
      colorClass: 'text-accsoftink bg-accsoft',
      badgeClass: 'bg-accsoft text-accsoftink border-line'
    },
    {
      id: 'maladie',
      label: 'Maladie / Arrêt',
      description: 'Arrêt de travail, maladie, accident du travail',
      icon: HeartPulse,
      colorClass: 'text-ko bg-kobg',
      badgeClass: 'bg-kobg text-ko border-line'
    },
    {
      id: 'ferie',
      label: 'Jour Férié',
      description: 'Férié légal, fermeture annuelle ou chômé',
      icon: Sparkles,
      colorClass: 'text-accsoftink bg-accsoft',
      badgeClass: 'bg-accsoft text-accsoftink border-line'
    },
    {
      id: 'autre',
      label: 'Autre / Validation',
      description: 'Formation, déplacement, tolérance ou validation',
      icon: HelpCircle,
      colorClass: 'text-mut bg-wbg',
      badgeClass: 'bg-wbg text-mut border-line'
    }
  ];

  const selectedReasonObj = REASONS_LIST.find(r => r.id === selectedReason) || REASONS_LIST[0];
  const SelectedReasonIcon = selectedReasonObj.icon;

  const selectedEmployees = useMemo(() => {
    return selectedEmployeeIds
      .map(id => allEmployees.find(e => e.id === id))
      .filter((e): e is BulkAbsenceEmployeeItem => e !== undefined);
  }, [selectedEmployeeIds, allEmployees]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 flex items-center justify-center p-4">
      <div className="bg-panel rounded-card border border-line w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh] text-ink">
        
        {/* Header */}
        <div className="px-[18px] py-3.5 border-b border-line bg-hov flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <CalendarOff className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[14px] font-bold text-ink">
                  Déclarer une Absence / Congé par Plage de Dates
                </h3>
                <span className={`px-2 py-0.5 rounded-[5px] text-[10.5px] font-bold uppercase tracking-[0.04em] border border-line ${
                  step === 1 
                    ? 'bg-wbg text-mut'
                    : 'bg-okbg text-ok'
                }`}>
                  Étape {step} / 2 : {step === 1 ? 'Saisie' : 'Validation par personne'}
                </span>
              </div>
              <p className="text-[11.5px] text-mut mt-0.5">
                {step === 1 
                  ? 'Choisissez les opérateurs dans la liste déroulante et définissez la période d\'absence' 
                  : 'Vérifiez le résumé par personne avant de valider définitivement'}
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-7 h-7 rounded-ctl text-mut hover:text-ink hover:bg-wbg flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={1.9} />
          </button>
        </div>

        {/* Body */}
        <div className="p-[18px] overflow-y-auto space-y-4 flex-1">
          
          {step === 1 ? (
            /* ================= STEP 1: CONFIGURATION ================= */
            <>
              {/* 1. Collaborators Selection: Compact Multi-Select Dropdown */}
              <div className="space-y-2" ref={dropdownRef}>
                <div className="flex items-center justify-between">
                  <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                    <span>Opérateur(s) concerné(s) *</span>
                    <span className={`font-bold text-[11px] normal-case tracking-normal ${selectedEmployeeIds.length > 0 ? 'text-ink' : 'text-mut'}`}>
                      ({selectedEmployeeIds.length} sélectionné{selectedEmployeeIds.length > 1 ? 's' : ''})
                    </span>
                  </label>

                  {selectedEmployeeIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="text-[11.5px] font-semibold text-ko hover:underline cursor-pointer"
                    >
                      Désélectionner tout
                    </button>
                  )}
                </div>

                {/* Dropdown Selector Trigger */}
                <div className="relative">
                  <div
                    onClick={() => setIsDropdownOpen(prev => !prev)}
                    className={`w-full min-h-[42px] px-3.5 py-2 rounded-ctl border transition-colors cursor-pointer flex items-center justify-between gap-2 bg-wbg ${
                      isDropdownOpen 
                        ? 'border-ink' 
                        : 'border-line hover:border-ink'
                    }`}
                  >
                    <div className="flex items-center gap-2 flex-wrap flex-1 min-w-0">
                      {selectedEmployeeIds.length === 0 ? (
                        <div className="flex items-center text-mut text-[12px] gap-2">
                          <User className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                          <span>Cliquez pour choisir les opérateurs dans la liste...</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="px-2 py-0.5 rounded-[4px] text-[11px] font-bold bg-ink text-panel">
                            {selectedEmployeeIds.length} opérateur{selectedEmployeeIds.length > 1 ? 's' : ''}
                          </span>
                          {selectedEmployees.slice(0, 3).map(emp => (
                            <span 
                              key={emp.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] text-[11px] font-semibold bg-panel text-ink border border-line"
                            >
                              {emp.name}
                              <button
                                type="button"
                                onClick={(e) => handleRemoveEmployee(emp.id, e)}
                                className="text-mut hover:text-ko cursor-pointer"
                              >
                                <X className="w-3 h-3" strokeWidth={1.9} />
                              </button>
                            </span>
                          ))}
                          {selectedEmployees.length > 3 && (
                            <span className="text-[11px] font-semibold text-mut px-1">
                              +{selectedEmployees.length - 3} autre{selectedEmployees.length - 3 > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1 text-mut shrink-0">
                      {isDropdownOpen ? <ChevronUp className="w-4 h-4" strokeWidth={1.9} /> : <ChevronDown className="w-4 h-4" strokeWidth={1.9} />}
                    </div>
                  </div>

                  {/* Dropdown Floating Menu Overlay */}
                  {isDropdownOpen && (
                    <div className="absolute top-full left-0 right-0 mt-1.5 z-50 bg-panel rounded-card border border-line overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150">
                      
                      {/* Search Bar inside dropdown */}
                      <div className="p-2.5 border-b border-line bg-hov">
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-mut absolute left-2.5 top-2.5" strokeWidth={1.9} />
                          <input
                            type="text"
                            autoFocus
                            placeholder="Rechercher un opérateur par nom, métier ou département..."
                            value={employeeSearch}
                            onChange={(e) => setEmployeeSearch(e.target.value)}
                            className="w-full pl-8 pr-7 py-1.5 text-[12px] rounded-ctl bg-panel border border-line text-ink placeholder:text-mut focus:outline-none focus:border-ink"
                          />
                          {employeeSearch && (
                            <button
                              type="button"
                              onClick={() => setEmployeeSearch('')}
                              className="absolute right-2 top-2 text-mut hover:text-ink cursor-pointer"
                            >
                              <X className="w-3 h-3" strokeWidth={1.9} />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Quick Action Toolbar & Groups */}
                      <div className="px-3 py-2 bg-wbg border-b border-line flex items-center justify-between text-[12px] gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={handleSelectAllFiltered}
                            className="text-[12px] font-semibold text-ink hover:underline cursor-pointer flex items-center gap-1"
                          >
                            <UserCheck className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                            <span>
                              {filteredEmployees.length > 0 && filteredEmployees.every(e => selectedEmployeeIds.includes(e.id))
                                ? 'Tout désélectionner' 
                                : `Tout cocher (${filteredEmployees.length})`}
                            </span>
                          </button>
                        </div>

                        {/* Quick Workgroup Selection Chips */}
                        {workgroups && workgroups.length > 0 && (
                          <div className="flex items-center gap-1 flex-wrap">
                            <span className="text-[10.5px] font-semibold text-mut">Groupes:</span>
                            {workgroups.map(wg => (
                              <button
                                key={wg.id}
                                type="button"
                                onClick={() => handleSelectWorkgroup(wg)}
                                className="px-2 py-0.5 text-[10.5px] font-semibold rounded-[5px] bg-panel text-ink hover:bg-hov border border-line transition-colors cursor-pointer"
                              >
                                + {wg.name}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Operators Checkboxes List */}
                      <div className="max-h-56 overflow-y-auto p-1.5 divide-y divide-line">
                        {filteredEmployees.length === 0 ? (
                          <div className="py-6 text-center text-[12px] text-mut">
                            Aucun opérateur trouvé dans la liste Odoo
                          </div>
                        ) : (
                          filteredEmployees.map(emp => {
                            const isSelected = selectedEmployeeIds.includes(emp.id);
                            return (
                              <div
                                key={emp.id}
                                onClick={() => toggleEmployee(emp.id)}
                                className={`flex items-center justify-between p-2 rounded-ctl cursor-pointer transition-colors ${
                                  isSelected 
                                    ? 'bg-wbg text-ink font-semibold' 
                                    : 'hover:bg-hov text-ink'
                                }`}
                              >
                                <div className="flex items-center gap-2.5">
                                  {isSelected ? (
                                    <CheckSquare className="w-4 h-4 text-ink shrink-0" strokeWidth={1.9} />
                                  ) : (
                                    <Square className="w-4 h-4 text-mut shrink-0" strokeWidth={1.9} />
                                  )}
                                  <div>
                                    <span className="text-[12px] font-semibold block">{emp.name}</span>
                                    <span className="text-[10.5px] text-mut block font-normal">{emp.jobTitle || 'Collaborateur'}</span>
                                  </div>
                                </div>
                                {emp.departmentName && (
                                  <span className="text-[10.5px] px-2 py-0.5 rounded-[5px] bg-wbg text-mut border border-line">
                                    {emp.departmentName}
                                  </span>
                                )}
                              </div>
                            );
                          })
                        )}
                      </div>

                      {/* Dropdown Footer */}
                      <div className="p-2 border-t border-line bg-hov flex items-center justify-between text-[12px]">
                        <span className="text-mut text-[11px]">
                          {selectedEmployeeIds.length} opérateur(s) sélectionné(s)
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsDropdownOpen(false)}
                          className="px-3 py-1 text-[11.5px] font-bold rounded-ctl bg-ink text-panel hover:opacity-90 cursor-pointer"
                        >
                          Fermer la liste
                        </button>
                      </div>

                    </div>
                  )}
                </div>
              </div>

              {/* 2. Motif Selection */}
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">
                  Motif de l'absence *
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {REASONS_LIST.map(r => {
                    const Icon = r.icon;
                    const isSelected = selectedReason === r.id;
                    return (
                      <div
                        key={r.id}
                        onClick={() => setSelectedReason(r.id)}
                        className={`p-3 rounded-ctl border cursor-pointer transition-colors flex flex-col items-center text-center space-y-1.5 ${
                          isSelected
                            ? 'border-ink bg-wbg'
                            : 'border-line bg-panel hover:bg-hov'
                        }`}
                      >
                        <div className={`w-7 h-7 rounded-ctl flex items-center justify-center ${r.colorClass}`}>
                          <Icon className="w-4 h-4" strokeWidth={1.9} />
                        </div>
                        <span className="text-[12px] font-bold text-ink">
                          {r.label}
                        </span>
                        <span className="text-[10.5px] text-mut line-clamp-1">
                          {r.description}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 3. Date Range & Weekends Option */}
              <div className="p-4 rounded-card bg-wbg border border-line space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-semibold text-ink flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                      <span>Date de début *</span>
                    </label>
                    <input
                      type="date"
                      min={BASE_MIN_DATE}
                      value={startDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) {
                          setStartDate(val);
                          if (val > endDate) setEndDate(val);
                        }
                      }}
                      className="w-full px-3 py-2 text-[12px] rounded-ctl bg-panel border border-line text-ink focus:outline-none focus:border-ink"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[12px] font-semibold text-ink flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                      <span>Date de fin *</span>
                    </label>
                    <input
                      type="date"
                      min={startDate >= BASE_MIN_DATE ? startDate : BASE_MIN_DATE}
                      value={endDate}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val) setEndDate(val);
                      }}
                      className="w-full px-3 py-2 text-[12px] rounded-ctl bg-panel border border-line text-ink focus:outline-none focus:border-ink"
                    />
                  </div>
                </div>

                {/* Business days only toggle */}
                <div className="pt-2.5 border-t border-line flex items-center justify-between gap-2 flex-wrap">
                  <label className="flex items-center gap-2 text-[12px] font-medium text-ink cursor-pointer">
                    <input
                      type="checkbox"
                      checked={excludeBusinessDaysOnly}
                      onChange={(e) => setExcludeBusinessDaysOnly(e.target.checked)}
                      className="w-4 h-4 rounded accent-[var(--ink)] border-line cursor-pointer"
                    />
                    <span>Exclure uniquement les jours ouvrés (du lundi au vendredi)</span>
                  </label>
                  <span className="text-[11.5px] font-bold text-ink">
                    {generatedDates.length} jour(s) par opérateur
                  </span>
                </div>
              </div>

              {/* 4. Optional Comment */}
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold text-ink block">
                  Commentaire ou référence RH (facultatif)
                </label>
                <input
                  type="text"
                  placeholder="ex: Congés d'été validés / Arrêt maladie N°4490"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  className="w-full px-3 py-2 text-[12px] rounded-ctl bg-wbg border border-line text-ink placeholder:text-mut focus:outline-none focus:border-ink"
                />
              </div>

              {/* Summary Pre-check Box */}
              <div className="p-3.5 rounded-ctl bg-wbg border border-line flex items-center justify-between text-[12px] text-ink">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-mut shrink-0" strokeWidth={1.9} />
                  <span>
                    Prévision : <strong>{selectedEmployeeIds.length}</strong> opérateur(s) × <strong>{generatedDates.length}</strong> jour(s) = <strong>{totalExclusionsCount}</strong> absence(s).
                  </span>
                </div>
              </div>
            </>
          ) : (
            /* ================= STEP 2: PERSON-BY-PERSON REVIEW & VALIDATION ================= */
            <div className="space-y-4">
              
              {/* Alert notice */}
              <div className="p-3.5 rounded-ctl bg-accsoft border border-line text-accsoftink flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.9} />
                <div className="space-y-0.5">
                  <span className="text-[12px] font-bold block">
                    Vérification avant enregistrement définitif
                  </span>
                  <p className="text-[12px] text-ink">
                    Veuillez contrôler ci-dessous le détail pour chaque collaborateur concerné. Vous pouvez retirer un collaborateur ou revenir en arrière pour modifier les dates.
                  </p>
                </div>
              </div>

              {/* Global Key Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="p-3 rounded-ctl bg-wbg border border-line">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">Motif</span>
                  <div className="flex items-center gap-1.5 mt-1">
                    <SelectedReasonIcon className="w-3.5 h-3.5 text-ink" strokeWidth={1.9} />
                    <span className="text-[12px] font-bold text-ink">{selectedReasonObj.label}</span>
                  </div>
                </div>

                <div className="p-3 rounded-ctl bg-wbg border border-line">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">Période</span>
                  <span className="text-[12px] font-bold text-ink mt-1 block">
                    {startDate} → {endDate}
                  </span>
                </div>

                <div className="p-3 rounded-ctl bg-wbg border border-line">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">Par personne</span>
                  <span className="text-[12px] font-bold text-ink mt-1 block">
                    {generatedDates.length} jour(s) ouvré(s)
                  </span>
                </div>

                <div className="p-3 rounded-ctl bg-wbg border border-line">
                  <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">Total général</span>
                  <span className="text-[12px] font-bold text-ink mt-1 block">
                    {totalExclusionsCount} absence(s)
                  </span>
                </div>
              </div>

              {/* List of dates preview */}
              <div className="space-y-1.5">
                <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">
                  Dates concernées ({generatedDates.length} jours) :
                </label>
                <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto p-2 bg-wbg rounded-ctl border border-line">
                  {generatedDates.map(d => (
                    <span
                      key={d}
                      className="px-2 py-0.5 rounded-[4px] text-[11px] font-semibold bg-panel border border-line text-ink"
                    >
                      {formatFrenchDateShort(d)}
                    </span>
                  ))}
                </div>
              </div>

              {/* Breakdown Person by Person */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                    <span>Détail par collaborateur ({selectedEmployeeIds.length})</span>
                  </label>
                  <span className="text-[11px] text-mut">
                    Cliquez sur l'icône poubelle pour retirer une personne
                  </span>
                </div>

                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {selectedEmployeeIds.length === 0 ? (
                    <div className="p-6 text-center text-[12px] font-semibold text-ko bg-kobg rounded-card border border-line">
                      Aucun collaborateur sélectionné. Veuillez revenir en arrière pour en ajouter.
                    </div>
                  ) : (
                    selectedEmployeeIds.map(empId => {
                      const emp = allEmployees.find(e => e.id === empId);
                      const name = emp?.name || `Collaborateur #${empId}`;
                      return (
                        <div
                          key={empId}
                          className="p-3 rounded-ctl border border-line bg-panel flex items-center justify-between hover:bg-hov transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-ctl bg-wbg text-ink flex items-center justify-center font-bold text-[12px] border border-line shrink-0">
                              {name.slice(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-[12.5px] font-bold text-ink">
                                  {name}
                                </span>
                                {emp?.departmentName && (
                                  <span className="text-[10.5px] px-2 py-0.5 rounded-[5px] bg-wbg text-mut border border-line font-semibold">
                                    {emp.departmentName}
                                  </span>
                                )}
                              </div>
                              <span className="text-[11.5px] text-mut block">
                                {emp?.jobTitle || 'Collaborateur'} • <strong className="text-ink font-semibold">{generatedDates.length} jour(s)</strong> de {selectedReasonObj.label}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-0.5 rounded-[5px] text-[11px] font-bold border ${selectedReasonObj.badgeClass}`}>
                              {selectedReasonObj.label}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveEmployee(empId)}
                              title="Retirer cette personne de cet encodage"
                              className="p-1.5 rounded-ctl text-mut hover:text-ko hover:bg-kobg transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" strokeWidth={1.9} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {comment && (
                <div className="p-3 rounded-ctl bg-wbg border border-line text-[12px]">
                  <span className="font-bold text-ink block mb-0.5">Commentaire RH joint :</span>
                  <span className="text-mut">« {comment} »</span>
                </div>
              )}

            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-[18px] py-3.5 border-t border-line bg-hov flex items-center justify-between">
          {step === 1 ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-[12px] font-semibold text-mut hover:text-ink cursor-pointer"
              >
                Annuler
              </button>

              <button
                type="button"
                onClick={() => setStep(2)}
                disabled={selectedEmployeeIds.length === 0 || generatedDates.length === 0}
                className="flex items-center gap-2 px-4 py-2 text-[12px] font-bold rounded-ctl bg-acc text-accink hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
              >
                <span>Vérifier le résumé par personne</span>
                <ArrowRight className="w-4 h-4" strokeWidth={1.9} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setStep(1)}
                className="flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-semibold text-ink bg-panel border border-line hover:bg-wbg rounded-ctl cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" strokeWidth={1.9} />
                <span>← Modifier les paramètres</span>
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={selectedEmployeeIds.length === 0 || generatedDates.length === 0}
                className="flex items-center gap-2 px-4 py-2 text-[12px] font-bold rounded-ctl bg-ok hover:opacity-90 text-panel transition-opacity cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" strokeWidth={1.9} />
                <span>✓ Confirmer et Enregistrer ({totalExclusionsCount} absences)</span>
              </button>
            </>
          )}
        </div>

      </div>
    </div>
  );
};
