import React from 'react';
import {
  AlertTriangle,
  CalendarOff,
  ChevronRight,
  ShieldCheck,
  Check
} from 'lucide-react';
import { TimesheetAuditEmployeeItem, TimesheetDayEntry, TimesheetExclusion } from '../../types/odoo';

interface TimesheetNonCompliantTableProps {
  employees: TimesheetAuditEmployeeItem[];
  thresholdHours: number;
  onOpenDetailModal: (employee: TimesheetAuditEmployeeItem, selectedDay?: TimesheetDayEntry | null) => void;
  onQuickExclusion: (employee: TimesheetAuditEmployeeItem, date: string, day: TimesheetDayEntry) => void;
  onDirectValidateDay?: (employee: TimesheetAuditEmployeeItem, date: string, day: TimesheetDayEntry) => void;
  exclusions: Record<string, TimesheetExclusion>;
}

export const TimesheetNonCompliantTable: React.FC<TimesheetNonCompliantTableProps> = ({
  employees = [],
  thresholdHours,
  onOpenDetailModal,
  onQuickExclusion,
  onDirectValidateDay
}) => {
  const todayStr = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());

  const nonCompliantEmployees = (employees || []).filter(emp => {
    if (emp.complianceStatus !== 'NOK' && emp.complianceStatus !== 'CHECK') return false;
    const dayEntries = Object.values(emp.days || {}) as TimesheetDayEntry[];
    return dayEntries.some(day => !day.isWeekend && !day.isExcluded && day.date < todayStr && (day.status === 'missing' || day.status === 'incomplete'));
  });

  return (
    <div className="bg-panel rounded-card border border-line overflow-hidden">
      {/* Header */}
      <div className="px-[18px] py-[14px] border-b border-line flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[14px] font-bold text-ink">
                Détail des Journées Non Conformes par Collaborateur
              </h3>
              <span className="px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                {nonCompliantEmployees.length} collaborateur(s)
              </span>
            </div>
            <p className="text-[11.5px] font-medium text-mut mt-0.5">
              Récapitulatif des jours ouvrés passés à 0h (Non pointés) ou incomplets (&lt; {thresholdHours}h), hors weekends, exclusions et jour en cours
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      {nonCompliantEmployees.length === 0 ? (
        <div className="p-8 text-center space-y-3">
          <div className="w-9 h-9 rounded-ctl bg-okbg text-ok flex items-center justify-center mx-auto">
            <ShieldCheck className="w-5 h-5" strokeWidth={1.9} />
          </div>
          <div className="space-y-1">
            <h4 className="text-[13px] font-bold text-ink">
              Aucune anomalie détectée sur la période !
            </h4>
            <p className="text-[12px] text-mut max-w-md mx-auto">
              Tous les collaborateurs affichés ont atteint le seuil requis de {thresholdHours}h par jour ouvré ou ont leurs absences justifiées.
            </p>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line bg-hov text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut">
                <th className="py-[11px] px-[18px]">Collaborateur</th>
                <th className="py-[11px] px-[18px] text-center">Statut</th>
                <th className="py-[11px] px-[18px]">Liste des dates en anomalie (avec heures saisies)</th>
                <th className="py-[11px] px-[18px] text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-[13px]">
              {nonCompliantEmployees.map((emp) => {
                const dayEntries = Object.values(emp.days || {}) as TimesheetDayEntry[];

                const anomalyDays = dayEntries.filter(day => {
                  if (day.isWeekend) return false;
                  if (day.isExcluded) return false;
                  if (day.date >= todayStr) return false;
                  if (day.status === 'missing' || day.status === 'incomplete') return true;
                  return false;
                }).sort((a, b) => a.date.localeCompare(b.date));

                const isNok = emp.complianceStatus === 'NOK';
                const isCheck = emp.complianceStatus === 'CHECK';

                return (
                  <tr
                    key={emp.id}
                    className="hover:bg-hov transition-colors"
                  >
                    {/* Collaborateur */}
                    <td className="py-[11px] px-[18px]">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-ctl bg-wbg text-ink font-bold flex items-center justify-center text-[11px] shrink-0 border border-line">
                          {emp.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <span className="font-bold text-ink block text-[13px]">
                            {emp.name}
                          </span>
                          <span className="text-[11px] text-mut block font-medium">
                            {emp.jobTitle || 'Collaborateur'}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Statut Badge */}
                    <td className="py-[11px] px-[18px] text-center">
                      {isNok ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-kobg text-ko">
                          <span className="w-1.5 h-1.5 rounded-full bg-ko shrink-0" />
                          <span>NOK</span>
                        </span>
                      ) : isCheck ? (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-ink border border-line">
                          <span className="w-1.5 h-1.5 rounded-full bg-acc shrink-0" />
                          <span>CHECK</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok">
                          <span className="w-1.5 h-1.5 rounded-full bg-ok shrink-0" />
                          <span>OK</span>
                        </span>
                      )}
                    </td>

                    {/* Anomalous Dates List with Hours */}
                    <td className="py-[11px] px-[18px]">
                      <div className="flex flex-wrap gap-1.5 items-center">
                        {anomalyDays.map(day => {
                          const isZero = day.hours === 0;
                          return (
                            <div
                              key={day.date}
                              className={`inline-flex items-center rounded-[5px] border text-[11px] font-semibold overflow-hidden ${
                                isZero
                                  ? 'bg-kobg border-ko/30 text-ko'
                                  : 'bg-wbg border-line text-ink'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => onQuickExclusion(emp, day.date, day)}
                                title={`Cliquer pour justifier (Congé / Maladie / Autre) pour le ${day.formattedDate}`}
                                className="inline-flex items-center gap-1.5 px-2 py-1 hover:opacity-80 transition-opacity cursor-pointer"
                              >
                                <span>{day.formattedDate.replace(/^([a-zéû]+)\s/i, '')}</span>
                                <span className="font-bold">({day.hours}h)</span>
                                <CalendarOff className="w-3 h-3 opacity-70" strokeWidth={1.9} />
                              </button>

                              {onDirectValidateDay && (
                                <button
                                  type="button"
                                  onClick={() => onDirectValidateDay(emp, day.date, day)}
                                  title={`Valider immédiatement cette journée (${day.hours}h) comme conforme`}
                                  className="px-1.5 py-1 bg-ok text-panel hover:opacity-90 transition-opacity cursor-pointer flex items-center justify-center"
                                >
                                  <Check className="w-3 h-3" strokeWidth={2} />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </td>

                    {/* Action */}
                    <td className="py-[11px] px-[18px] text-right">
                      <div className="flex items-center justify-end gap-2">
                        {isCheck && onDirectValidateDay && anomalyDays.length > 0 && (
                          <button
                            onClick={() => {
                              anomalyDays.forEach(day => onDirectValidateDay(emp, day.date, day));
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11.5px] font-bold rounded-ctl bg-okbg text-ok hover:opacity-90 transition-opacity cursor-pointer"
                            title="Valider toutes les journées incomplètes de ce collaborateur"
                          >
                            <Check className="w-3.5 h-3.5" strokeWidth={2} />
                            <span>Valider CHECK</span>
                          </button>
                        )}

                        <button
                          onClick={() => onOpenDetailModal(emp)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold rounded-ctl bg-panel hover:bg-hov text-ink border border-line transition-colors cursor-pointer"
                        >
                          <span>Détail</span>
                          <ChevronRight className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
