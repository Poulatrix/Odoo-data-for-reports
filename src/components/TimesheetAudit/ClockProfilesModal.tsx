import React, { useState, useEffect } from 'react';
import {
  X,
  Settings,
  Shield,
  Coffee,
  AlertTriangle,
  Save,
  CheckCircle2,
  Sparkles,
  Search,
  UserCheck
} from 'lucide-react';
import {
  ClockEmployeeProfile,
  ClockEmployeeStatus
} from '../../types/clockAudit';
import { TimesheetAuditEmployeeItem } from '../../types/odoo';
import { createDefaultProfile, normalizeClockProfile } from '../../services/clockAuditStorageService';

interface ClockProfilesModalProps {
  isOpen: boolean;
  onClose: () => void;
  employees: TimesheetAuditEmployeeItem[];
  profiles: Record<number, ClockEmployeeProfile>;
  onSaveProfiles: (updatedProfiles: ClockEmployeeProfile[]) => Promise<void>;
}

export const ClockProfilesModal: React.FC<ClockProfilesModalProps> = ({
  isOpen,
  onClose,
  employees,
  profiles,
  onSaveProfiles
}) => {
  const [localProfiles, setLocalProfiles] = useState<Record<number, ClockEmployeeProfile>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | ClockEmployeeStatus>('all');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const initial: Record<number, ClockEmployeeProfile> = {};
      employees.forEach(emp => {
        if (profiles[emp.id]) {
          initial[emp.id] = normalizeClockProfile({ ...profiles[emp.id] });
        } else {
          initial[emp.id] = createDefaultProfile(emp.id, emp.name);
        }
      });
      setLocalProfiles(initial);
      setSaveSuccess(false);
    }
  }, [isOpen, employees, profiles]);

  const handleStatusChange = (empId: number, status: ClockEmployeeStatus) => {
    setLocalProfiles(prev => {
      const existing = prev[empId] || createDefaultProfile(empId, employees.find(e => e.id === empId)?.name || '');
      const requireValidationAlert = status === 'contractor' ? true : existing.requireValidationAlert;

      return {
        ...prev,
        [empId]: {
          ...existing,
          status,
          contractType: status,
          requireValidationAlert,
          alertOnContractorEqual: requireValidationAlert
        }
      };
    });
  };

  const handleRuleToggle = (empId: number, rule: 'deductLunch' | 'requireValidationAlert', value: boolean) => {
    setLocalProfiles(prev => {
      const existing = prev[empId] || createDefaultProfile(empId, employees.find(e => e.id === empId)?.name || '');
      return {
        ...prev,
        [empId]: {
          ...existing,
          [rule]: value,
          lunchDeduction: rule === 'deductLunch' ? (value ? '30m' : 'none') : existing.lunchDeduction,
          alertOnContractorEqual: rule === 'requireValidationAlert' ? value : existing.alertOnContractorEqual
        }
      };
    });
  };

  const handleBulkSetLunch = (enabled: boolean) => {
    setLocalProfiles(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        const id = Number(key);
        updated[id] = {
          ...updated[id],
          deductLunch: enabled,
          lunchDeduction: enabled ? '30m' : 'none'
        };
      });
      return updated;
    });
  };

  const handleBulkSetStatus = (status: ClockEmployeeStatus) => {
    setLocalProfiles(prev => {
      const updated = { ...prev };
      Object.keys(updated).forEach(key => {
        const id = Number(key);
        updated[id] = {
          ...updated[id],
          status,
          contractType: status,
          requireValidationAlert: status === 'contractor' ? true : updated[id].requireValidationAlert
        };
      });
      return updated;
    });
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      const list = Object.values(localProfiles);
      await onSaveProfiles(list);
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 800);
    } catch (err) {
      console.error('Error saving clock profiles:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const filteredEmployees = employees.filter(emp => {
    const p = localProfiles[emp.id];
    if (filterStatus !== 'all' && p?.status !== filterStatus) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return emp.name.toLowerCase().includes(q) || emp.departmentName?.toLowerCase().includes(q);
    }
    return true;
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 animate-in fade-in duration-150">
      <div className="bg-panel rounded-card border border-line w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden text-ink">
        
        {/* Header */}
        <div className="flex items-center justify-between px-[18px] py-3.5 border-b border-line bg-hov">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[14px] font-bold text-ink">
                  Matrice Personnel & Profils Pointeuse
                </h2>
                <span className="px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut border border-line">
                  {employees.length} collaborateurs
                </span>
              </div>
              <p className="text-[11.5px] text-mut mt-0.5">
                Grille de permissions : statuts contractuels (dispenses d'heures) et règles de calcul (pause midi 30 min, alerte de validation requise).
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

        {/* Bulk Action Toolbar */}
        <div className="px-[18px] py-3 bg-wbg border-b border-line flex flex-wrap items-center justify-between gap-3 text-[12px]">
          <div className="flex items-center gap-2 font-semibold text-mut">
            <Sparkles className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
            <span>Actions groupées :</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleBulkSetLunch(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ctl border border-line bg-panel text-ink hover:bg-hov font-semibold transition-colors cursor-pointer"
            >
              <Coffee className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
              <span>Cocher Pause Midi (30 min) pour tous</span>
            </button>

            <button
              type="button"
              onClick={() => handleBulkSetStatus('standard')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ctl border border-line bg-panel text-ink hover:bg-hov font-semibold transition-colors cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
              <span>Tous en Salarié Standard</span>
            </button>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="px-[18px] py-3 border-b border-line flex flex-wrap items-center justify-between gap-3 bg-panel">
          <div className="relative flex-1 min-w-[240px]">
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Rechercher un collaborateur par nom ou service..."
              className="w-full pl-9 pr-8 py-1.5 rounded-ctl text-[12px] bg-wbg border border-line text-ink placeholder:text-mut focus:outline-none focus:border-ink"
            />
            <Search className="w-3.5 h-3.5 text-mut absolute left-3 top-2.5" strokeWidth={1.9} />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-mut hover:text-ink cursor-pointer"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.9} />
              </button>
            )}
          </div>

          {/* Quick status filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            <span className="text-[11.5px] text-mut font-semibold mr-1">Filtrer :</span>
            <div className="flex items-center gap-0.5 bg-wbg p-0.5 rounded-ctl border border-line">
              {(['all', 'standard', 'contractor', 'student', 'sick', 'other'] as const).map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-2.5 py-1 rounded-[5px] text-[11.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    filterStatus === st
                      ? 'bg-ink text-panel'
                      : 'text-mut hover:text-ink'
                  }`}
                >
                  {st === 'all' && 'Tous'}
                  {st === 'standard' && 'Salariés'}
                  {st === 'contractor' && 'Indépendants'}
                  {st === 'student' && 'Étudiants'}
                  {st === 'sick' && 'Malades'}
                  {st === 'other' && 'Autres'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Matrix Permissions Grid */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-[18px]">
          <div className="border border-line rounded-card overflow-hidden bg-panel">
            <table className="w-full text-left text-[12.5px] border-collapse">
              
              {/* Grouped Header */}
              <thead>
                <tr className="bg-hov text-mut font-bold border-b border-line">
                  <th className="py-2.5 px-4 w-[240px]">
                    Collaborateur
                  </th>
                  <th colSpan={5} className="py-2.5 px-4 text-center border-l border-r border-line bg-wbg">
                    <span className="text-[10.5px] uppercase tracking-[0.06em] text-mut font-bold">
                      Colonnes Statuts (Sélection exclusive)
                    </span>
                  </th>
                  <th colSpan={2} className="py-2.5 px-4 text-center bg-wbg">
                    <span className="text-[10.5px] uppercase tracking-[0.06em] text-mut font-bold">
                      Colonnes Règles de Calcul & Contrôle
                    </span>
                  </th>
                </tr>

                {/* Sub-headers */}
                <tr className="bg-hov text-mut font-bold text-[10.5px] uppercase tracking-[0.06em] border-b border-line">
                  <th className="py-2 px-4">Nom & Prénom</th>
                  
                  <th className="py-2 px-3 text-center border-l border-line">
                    Salarié Standard
                  </th>
                  <th className="py-2 px-3 text-center">
                    Indépendant / Prestataire
                  </th>
                  <th className="py-2 px-3 text-center">
                    Étudiant
                  </th>
                  <th className="py-2 px-3 text-center">
                    Malade
                  </th>
                  <th className="py-2 px-3 text-center border-r border-line">
                    Autre
                  </th>

                  <th className="py-2 px-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <Coffee className="w-3 h-3 text-mut" strokeWidth={1.9} />
                      <span>Déduire Pause Midi (30 min)</span>
                    </div>
                  </th>
                  <th className="py-2 px-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <AlertTriangle className="w-3 h-3 text-mut" strokeWidth={1.9} />
                      <span>Alerte Validation Requis</span>
                    </div>
                  </th>
                </tr>
              </thead>

              {/* Body */}
              <tbody className="divide-y divide-line bg-panel">
                {filteredEmployees.map(emp => {
                  const p = localProfiles[emp.id] || createDefaultProfile(emp.id, emp.name);

                  return (
                    <tr
                      key={emp.id}
                      className="hover:bg-hov transition-colors"
                    >
                      {/* Name & Dept */}
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-7 h-7 rounded-ctl flex items-center justify-center font-bold text-[11.5px] border border-line shrink-0 ${
                            p.status === 'contractor'
                              ? 'bg-accsoft text-accsoftink'
                              : p.status === 'sick'
                              ? 'bg-kobg text-ko'
                              : 'bg-wbg text-ink'
                          }`}>
                            {emp.name.charAt(0)}
                          </div>
                          <div>
                            <div className="font-semibold text-ink text-[12.5px]">
                              {emp.name}
                            </div>
                            <div className="text-[11px] text-mut">
                              {emp.departmentName || 'Atelier'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Status 1: Salarié Standard */}
                      <td className="py-2.5 px-3 text-center border-l border-line">
                        <label className="inline-flex items-center justify-center cursor-pointer p-1">
                          <input
                            type="radio"
                            name={`status_${emp.id}`}
                            checked={p.status === 'standard'}
                            onChange={() => handleStatusChange(emp.id, 'standard')}
                            className="w-4 h-4 accent-[var(--ink)] border-line cursor-pointer"
                          />
                        </label>
                      </td>

                      {/* Status 2: Indépendant / Prestataire */}
                      <td className="py-2.5 px-3 text-center">
                        <label className="inline-flex items-center justify-center cursor-pointer p-1">
                          <input
                            type="radio"
                            name={`status_${emp.id}`}
                            checked={p.status === 'contractor'}
                            onChange={() => handleStatusChange(emp.id, 'contractor')}
                            className="w-4 h-4 accent-[var(--ink)] border-line cursor-pointer"
                          />
                        </label>
                      </td>

                      {/* Status 3: Étudiant */}
                      <td className="py-2.5 px-3 text-center">
                        <label className="inline-flex items-center justify-center cursor-pointer p-1">
                          <input
                            type="radio"
                            name={`status_${emp.id}`}
                            checked={p.status === 'student'}
                            onChange={() => handleStatusChange(emp.id, 'student')}
                            className="w-4 h-4 accent-[var(--ink)] border-line cursor-pointer"
                          />
                        </label>
                      </td>

                      {/* Status 4: Malade */}
                      <td className="py-2.5 px-3 text-center">
                        <label className="inline-flex items-center justify-center cursor-pointer p-1">
                          <input
                            type="radio"
                            name={`status_${emp.id}`}
                            checked={p.status === 'sick'}
                            onChange={() => handleStatusChange(emp.id, 'sick')}
                            className="w-4 h-4 accent-[var(--ink)] border-line cursor-pointer"
                          />
                        </label>
                      </td>

                      {/* Status 5: Autre */}
                      <td className="py-2.5 px-3 text-center border-r border-line">
                        <label className="inline-flex items-center justify-center cursor-pointer p-1">
                          <input
                            type="radio"
                            name={`status_${emp.id}`}
                            checked={p.status === 'other'}
                            onChange={() => handleStatusChange(emp.id, 'other')}
                            className="w-4 h-4 accent-[var(--ink)] border-line cursor-pointer"
                          />
                        </label>
                      </td>

                      {/* Rule 1: Déduire Pause Midi (30 min) */}
                      <td className="py-2.5 px-3 text-center">
                        <label className="inline-flex items-center justify-center gap-1.5 cursor-pointer p-1">
                          <input
                            type="checkbox"
                            checked={p.deductLunch}
                            onChange={e => handleRuleToggle(emp.id, 'deductLunch', e.target.checked)}
                            className="w-4 h-4 rounded border-line accent-[var(--ink)] cursor-pointer"
                          />
                          <span className={`text-[11.5px] font-semibold ${p.deductLunch ? 'text-ink' : 'text-mut'}`}>
                            -30 min
                          </span>
                        </label>
                      </td>

                      {/* Rule 2: Alerte Validation Requis */}
                      <td className="py-2.5 px-3 text-center">
                        <label className="inline-flex items-center justify-center gap-1.5 cursor-pointer p-1">
                          <input
                            type="checkbox"
                            checked={p.requireValidationAlert}
                            onChange={e => handleRuleToggle(emp.id, 'requireValidationAlert', e.target.checked)}
                            className="w-4 h-4 rounded border-line accent-[var(--ink)] cursor-pointer"
                          />
                          <span className={`text-[11.5px] font-semibold ${p.requireValidationAlert ? 'text-ink' : 'text-mut'}`}>
                            {p.requireValidationAlert ? 'Requis' : 'Non'}
                          </span>
                        </label>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="px-[18px] py-3.5 border-t border-line bg-hov flex flex-wrap items-center justify-between gap-3">
          <div className="text-[12px] text-mut">
            {saveSuccess ? (
              <span className="text-ok font-bold flex items-center gap-1.5 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4" strokeWidth={1.9} /> Matrice enregistrée et synchronisée avec succès !
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-mut" strokeWidth={1.9} />
                <span>Les statuts et règles configurés s'appliquent immédiatement au comparatif Pointeuse vs Odoo.</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-ctl text-[12px] font-semibold bg-panel border border-line text-mut hover:text-ink hover:bg-wbg transition-colors cursor-pointer"
            >
              Fermer
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={isSaving}
              className="flex items-center gap-1.5 px-4 py-2 rounded-ctl text-[12px] font-bold bg-acc hover:opacity-90 text-accink transition-opacity cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>{isSaving ? 'Enregistrement...' : 'Enregistrer la Matrice'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
