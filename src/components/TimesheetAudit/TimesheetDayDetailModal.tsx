import React from 'react';
import { 
  X, 
  Clock, 
  Calendar, 
  AlertCircle,
  CalendarOff,
  Check
} from 'lucide-react';
import { TimesheetAuditEmployeeItem, TimesheetDayEntry, TimesheetExclusion } from '../../types/odoo';

interface TimesheetDayDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  employee: TimesheetAuditEmployeeItem | null;
  selectedDay?: TimesheetDayEntry | null;
  thresholdHours: number;
  onOpenExclusionModal: (employee: TimesheetAuditEmployeeItem, date: string, day: TimesheetDayEntry) => void;
  onDirectValidateDay?: (employee: TimesheetAuditEmployeeItem, date: string, day: TimesheetDayEntry) => void;
  exclusions: Record<string, TimesheetExclusion>;
}

export const TimesheetDayDetailModal: React.FC<TimesheetDayDetailModalProps> = ({
  isOpen,
  onClose,
  employee,
  selectedDay,
  thresholdHours,
  onOpenExclusionModal,
  onDirectValidateDay
}) => {
  if (!isOpen || !employee) return null;

  // If a specific day was clicked, show that day's lines; otherwise show all recorded lines for the period
  const dayEntries: TimesheetDayEntry[] = selectedDay 
    ? [selectedDay]
    : (Object.values(employee.days || {}) as TimesheetDayEntry[]).sort((a, b) => b.date.localeCompare(a.date));

  const isNok = employee.complianceStatus === 'NOK';
  const isCheck = employee.complianceStatus === 'CHECK';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 flex items-center justify-center p-4">
      <div className="bg-panel rounded-card border border-line w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-ink">
        
        {/* Modal Header */}
        <div className="px-[18px] py-4 border-b border-line bg-hov flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-ctl bg-acc text-accink flex items-center justify-center font-bold text-[13px] shrink-0">
              {employee.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[14px] font-bold text-ink">
                  {employee.name}
                </h3>
                {isNok ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-kobg text-ko">
                    <span className="w-1.5 h-1.5 rounded-full bg-ko" />
                    Statut : NOK
                  </span>
                ) : isCheck ? (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-ink border border-line">
                    <span className="w-1.5 h-1.5 rounded-full bg-acc" />
                    Statut : CHECK
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok">
                    <span className="w-1.5 h-1.5 rounded-full bg-ok" />
                    Statut : OK
                  </span>
                )}
              </div>
              <p className="text-[11.5px] text-mut mt-0.5 flex items-center gap-2">
                <span>{employee.jobTitle || 'Collaborateur'}</span>
                {employee.workEmail && <span>• {employee.workEmail}</span>}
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

        {/* Modal Body */}
        <div className="p-[18px] max-h-[70vh] overflow-y-auto space-y-5">
          
          {/* Missing Dates Alert Box if any */}
          {employee.missingDates.length > 0 && (
            <div className="p-3.5 rounded-card bg-kobg border border-line flex items-start gap-3 text-ko">
              <AlertCircle className="w-4 h-4 text-ko shrink-0 mt-0.5" strokeWidth={1.9} />
              <div className="flex-1">
                <h4 className="text-[12px] font-bold">Jours ouvrés sans aucun pointage (0h) :</h4>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {employee.missingDates.map(dateStr => {
                    const dayEntry = employee.days?.[dateStr];
                    return (
                      <button
                        key={dateStr}
                        onClick={() => dayEntry && onOpenExclusionModal(employee, dateStr, dayEntry)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] text-[11.5px] font-bold bg-panel hover:bg-hov text-ko border border-line cursor-pointer transition-colors"
                        title="Cliquer pour justifier (Congé / Maladie / Férié)"
                      >
                        <span>{dateStr}</span>
                        <CalendarOff className="w-3 h-3 text-ko" strokeWidth={1.9} />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Timesheet Entries by Day */}
          <div>
            <h4 className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut mb-3 flex items-center justify-between">
              <span>Détail des Journées & Imputations Analytiques</span>
              <span className="text-[11.5px] normal-case tracking-normal text-mut font-medium">
                {selectedDay ? `Jour sélectionné : ${selectedDay.formattedDate}` : `Période complète (${dayEntries.length} jours)`}
              </span>
            </h4>

            <div className="space-y-3">
              {dayEntries.map(day => {
                const todayStr = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());
                const isToday = day.date === todayStr || day.status === 'today';
                const isExcluded = day.isExcluded;
                const isValidated = day.isValidated;
                const reason = day.exclusionReason;
                const comment = day.exclusionComment;
                const isMissing = day.status === 'missing';
                const isIncomplete = day.status === 'incomplete';
                const isOk = day.status === 'ok';
                const isWeekend = day.isWeekend;

                return (
                  <div
                    key={day.date}
                    className={`rounded-card border border-line p-4 transition-colors ${
                      isValidated || isOk
                        ? 'bg-panel'
                        : isExcluded
                        ? 'bg-wbg'
                        : isMissing
                        ? 'bg-kobg/40'
                        : 'bg-panel'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-7 h-7 rounded-ctl flex items-center justify-center shrink-0 ${
                          isValidated || isOk
                            ? 'bg-okbg text-ok'
                            : isMissing
                            ? 'bg-kobg text-ko'
                            : isIncomplete
                            ? 'bg-accsoft text-accsoftink'
                            : 'bg-wbg text-mut'
                        }`}>
                          <Calendar className="w-4 h-4" strokeWidth={1.9} />
                        </div>
                        <div>
                          <span className="text-[12.5px] font-bold text-ink">
                            {day.formattedDate}
                          </span>
                          <span className="text-[11.5px] text-mut ml-2">
                            ({day.date})
                          </span>
                        </div>
                      </div>

                      {/* Status & Actions */}
                      <div className="flex items-center gap-2 flex-wrap">
                        {isValidated ? (
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok">
                              <span className="w-1.5 h-1.5 rounded-full bg-ok" />
                              <span>Validé conforme ({day.hours}h)</span>
                            </span>
                            <button
                              onClick={() => onOpenExclusionModal(employee, day.date, day)}
                              className="px-2.5 py-1 rounded-ctl text-[11.5px] font-semibold text-ink bg-panel hover:bg-hov border border-line cursor-pointer transition-colors"
                            >
                              Modifier
                            </button>
                          </div>
                        ) : isExcluded ? (
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut border border-line">
                              <CalendarOff className="w-3 h-3" strokeWidth={1.9} />
                              <span>Exclu : {reason === 'conge' ? 'Congé' : reason === 'maladie' ? 'Maladie' : reason === 'ferie' ? 'Férié' : 'Absence'}</span>
                            </span>
                            <button
                              onClick={() => onOpenExclusionModal(employee, day.date, day)}
                              className="px-2.5 py-1 rounded-ctl text-[11.5px] font-semibold text-ink bg-panel hover:bg-hov border border-line cursor-pointer transition-colors"
                            >
                              Modifier
                            </button>
                          </div>
                        ) : (
                          <>
                            {isToday && !isOk && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-accsoft text-accsoftink">
                                <Clock className="w-3 h-3" strokeWidth={1.9} />
                                <span>JOURNÉE EN COURS ({day.hours}h saisies)</span>
                              </span>
                            )}
                            {isMissing && !isToday && !isWeekend && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-kobg text-ko">
                                <span className="w-1.5 h-1.5 rounded-full bg-ko" />
                                NON POINTÉ (0h)
                              </span>
                            )}
                            {isIncomplete && !isToday && !isWeekend && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-ink border border-line">
                                <span className="w-1.5 h-1.5 rounded-full bg-acc" />
                                INCOMPLET ({day.hours}h / {thresholdHours}h)
                              </span>
                            )}
                            {isOk && !isWeekend && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok">
                                <span className="w-1.5 h-1.5 rounded-full bg-ok" />
                                OK ({day.hours}h)
                              </span>
                            )}
                            {isWeekend && day.hours > 0 && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok">
                                <span className="w-1.5 h-1.5 rounded-full bg-ok" />
                                Supplément Weekend ({day.hours}h)
                              </span>
                            )}
                            {isWeekend && day.hours === 0 && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                                Weekend (Repos)
                              </span>
                            )}

                            {/* Quick justify & Direct validate buttons */}
                            {!isWeekend && (
                              <div className="flex items-center gap-1.5">
                                {onDirectValidateDay && (isMissing || isIncomplete) && (
                                  <button
                                    onClick={() => onDirectValidateDay(employee, day.date, day)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-bold rounded-ctl bg-ok hover:opacity-90 text-panel transition-opacity cursor-pointer"
                                    title="Valider immédiatement ce pointage comme conforme"
                                  >
                                    <Check className="w-3.5 h-3.5" strokeWidth={1.9} />
                                    <span>Valider</span>
                                  </button>
                                )}

                                <button
                                  onClick={() => onOpenExclusionModal(employee, day.date, day)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold rounded-ctl bg-panel hover:bg-hov text-ink transition-colors cursor-pointer border border-line"
                                >
                                  <CalendarOff className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                                  <span>Justifier / Valider</span>
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* If validated or excluded, display comment if any */}
                    {isValidated && comment && (
                      <p className="mt-2.5 text-[12px] text-ok bg-okbg p-2.5 rounded-ctl border border-line">
                        Validation : « {comment} »
                      </p>
                    )}
                    {isExcluded && comment && (
                      <p className="mt-2.5 text-[12px] text-mut bg-panel p-2.5 rounded-ctl border border-line">
                        Justification : « {comment} »
                      </p>
                    )}

                    {/* Lines for this day */}
                    {day.lines && day.lines.length > 0 ? (
                      <div className="mt-3 pt-3 border-t border-line space-y-2">
                        {day.lines.map((line, idx) => (
                          <div 
                            key={line.id || idx}
                            className="flex items-center justify-between text-[12px] bg-wbg p-2.5 rounded-ctl border border-line"
                          >
                            <div className="space-y-0.5">
                              <div className="font-semibold text-ink">
                                {line.name || 'Feuille de temps'}
                              </div>
                              <div className="text-[11px] text-mut flex items-center gap-2">
                                {line.projectName && <span>Projet : <strong className="text-ink">{line.projectName}</strong></span>}
                                {line.taskName && <span>• Tâche : <strong className="text-ink">{line.taskName}</strong></span>}
                              </div>
                            </div>
                            <div className="font-bold text-ink px-2.5 py-1 bg-panel border border-line rounded-[5px]">
                              {line.unitAmount} h
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      isMissing && !isExcluded && (
                        <p className="mt-2 text-[12px] text-ko">
                          Aucune feuille de temps ou écriture analytique trouvée dans Odoo pour cette date.
                        </p>
                      )
                    )}
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="px-[18px] py-3.5 border-t border-line bg-hov flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-[12px] font-bold rounded-ctl bg-ink text-panel hover:opacity-90 transition-opacity cursor-pointer"
          >
            Fermer
          </button>
        </div>

      </div>
    </div>
  );
};
