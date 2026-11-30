import React from 'react';
import {
  Calendar,
  CalendarOff,
  Check,
  Clock,
  Users
} from 'lucide-react';
import { TimesheetAuditEmployeeItem, TimesheetDayEntry } from '../../types/odoo';

interface TimesheetMatrixTableProps {
  records: TimesheetAuditEmployeeItem[];
  dateList: { date: string; formattedDate: string; isWeekend: boolean; dayOfWeek: number }[];
  thresholdHours: number;
  onSelectEmployeeDay: (employee: TimesheetAuditEmployeeItem, day?: TimesheetDayEntry) => void;
  onQuickExclusion?: (employee: TimesheetAuditEmployeeItem, date: string, day: TimesheetDayEntry) => void;
}

export const TimesheetMatrixTable: React.FC<TimesheetMatrixTableProps> = ({
  records = [],
  dateList = [],
  thresholdHours,
  onSelectEmployeeDay
}) => {
  const todayStr = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date());

  return (
    <div className="bg-panel rounded-card border border-line overflow-hidden">

      {/* Legend & Help bar */}
      <div className="px-[18px] py-[14px] bg-panel border-b border-line flex flex-wrap items-center justify-between gap-3 text-[12px]">
        <div className="flex items-center gap-2 text-mut font-medium">
          <Calendar className="w-4 h-4 text-mut" strokeWidth={1.9} />
          <span>Matrice Journalière — Cliquez sur une case pour inspecter les heures ou justifier/exclure une date</span>
        </div>

        {/* Legend items */}
        <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-medium">
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-ok" />
            <span className="text-ink">Conforme (&ge; {thresholdHours}h)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-acc" />
            <span className="text-ink">Incomplet (&lt; {thresholdHours}h)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-ko" />
            <span className="text-ink">Non Pointé (0h)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-ink" />
            <span className="text-mut">Aujourd'hui (En cours)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-mut" />
            <span className="text-mut">Exclu / Justifié</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-line" />
            <span className="text-mut">Weekend (repos)</span>
          </div>
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-hov border-b border-line text-mut text-[10.5px] uppercase tracking-[0.06em] font-bold select-none">
              <th className="py-[11px] px-[18px] sticky left-0 z-20 bg-hov text-mut min-w-[220px]">
                Collaborateur
              </th>
              {dateList.map(d => {
                const isToday = d.date === todayStr;
                return (
                  <th
                    key={d.date}
                    className={`py-2.5 px-2 text-center min-w-[90px] border-l border-line ${
                      isToday
                        ? 'bg-accsoft text-accsoftink'
                        : d.isWeekend
                        ? 'bg-wbg text-mut'
                        : 'text-mut'
                    }`}
                  >
                    <div className="font-bold flex items-center justify-center gap-1">
                      <span>{d.formattedDate}</span>
                      {isToday && (
                        <span className="px-1.5 py-0.5 rounded-[4px] text-[9.5px] font-bold bg-acc text-accink normal-case">
                          Aujourd'hui
                        </span>
                      )}
                    </div>
                    <div className="text-[10.5px] font-medium mt-0.5 opacity-80 normal-case">
                      {isToday ? 'En cours' : d.isWeekend ? 'Weekend' : `${thresholdHours}h`}
                    </div>
                  </th>
                );
              })}
              <th className="py-[11px] px-[18px] text-center min-w-[110px] bg-hov text-mut border-l border-line">
                Conformité
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-line text-[13px]">
            {records.length === 0 ? (
              <tr>
                <td colSpan={dateList.length + 2} className="py-14 text-center">
                  <div className="max-w-md mx-auto space-y-2">
                    <Users className="w-8 h-8 text-mut mx-auto" strokeWidth={1.9} />
                    <p className="text-[14px] font-bold text-ink">
                      Aucune feuille de temps à afficher
                    </p>
                    <p className="text-[12px] text-mut">
                      Aucun collaborateur ou pointage ne correspond à la période et aux filtres sélectionnés.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              records.map((emp) => {
                const isNok = emp.complianceStatus === 'NOK';
                const isCheck = emp.complianceStatus === 'CHECK';

                return (
                  <tr
                    key={emp.id}
                    className="hover:bg-hov transition-colors"
                  >
                    {/* Sticky Employee Name Column */}
                    <td className="py-[11px] px-[18px] sticky left-0 z-10 bg-panel border-r border-line">
                      <div
                        onClick={() => onSelectEmployeeDay(emp)}
                        className="flex items-center gap-2.5 cursor-pointer group"
                      >
                        <div className="w-7 h-7 rounded-ctl flex items-center justify-center font-bold text-[11px] shrink-0 bg-accsoft text-accsoftink">
                          {emp.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <span className="font-bold text-ink group-hover:underline block text-[13px]">
                            {emp.name}
                          </span>
                          <span className="text-[11px] text-mut block font-medium">
                            {emp.jobTitle || 'Collaborateur'}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Date Grid Cells */}
                    {dateList.map(d => {
                      const dayEntry = emp.days?.[d.date];
                      const hours = dayEntry ? dayEntry.hours : 0;
                      const isExcluded = dayEntry?.isExcluded;
                      const isValidated = dayEntry?.isValidated;
                      const reason = dayEntry?.exclusionReason;
                      const status = dayEntry?.status;
                      const isToday = d.date === todayStr;

                      const isMissing = status === 'missing';
                      const isIncomplete = status === 'incomplete';
                      const isCellOk = status === 'ok';

                      return (
                        <td
                          key={d.date}
                          onClick={() => onSelectEmployeeDay(emp, dayEntry)}
                          className={`py-2 px-2 text-center border-l border-line cursor-pointer transition-colors ${
                            d.isWeekend && hours === 0
                              ? 'bg-wbg/60'
                              : isExcluded
                              ? 'bg-wbg'
                              : ''
                          }`}
                          title={
                            isValidated
                              ? `${emp.name} - ${d.formattedDate} : ${hours}h (Pointage validé conforme). Cliquer pour modifier.`
                              : isExcluded
                              ? `${emp.name} - ${d.formattedDate} : Exclu (${reason || 'Justifié'}). Cliquer pour modifier.`
                              : isToday
                              ? `${emp.name} - ${d.formattedDate} : Journée en cours (${hours}h saisies). Pointage final attendu en fin de journée.`
                              : d.isWeekend && hours === 0
                              ? `${emp.name} - ${d.formattedDate} : Weekend (repos normal).`
                              : d.isWeekend && hours > 0
                              ? `${emp.name} - ${d.formattedDate} : ${hours}h (supplément weekend).`
                              : `${emp.name} - ${d.formattedDate} : ${hours}h pointées. Cliquer pour inspecter/exclure.`
                          }
                        >
                          {isExcluded ? (
                            <span className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                              <CalendarOff className="w-3 h-3 text-mut" strokeWidth={1.9} />
                              <span>
                                {reason === 'conge' ? 'Congé' : reason === 'maladie' ? 'Maladie' : reason === 'ferie' ? 'Férié' : 'Exclu'}
                              </span>
                            </span>
                          ) : isToday && hours < thresholdHours ? (
                            <span className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-accsoft text-accsoftink">
                              <Clock className="w-3 h-3 shrink-0" strokeWidth={1.9} />
                              <span>{hours > 0 ? `${hours.toFixed(1)} h` : 'En cours'}</span>
                            </span>
                          ) : isMissing ? (
                            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-kobg text-ko">
                              0.0 h
                            </span>
                          ) : isIncomplete ? (
                            <span className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-ink border border-line">
                              <span className="w-1.5 h-1.5 rounded-full bg-acc shrink-0" />
                              <span>{hours.toFixed(1)} h</span>
                            </span>
                          ) : isCellOk ? (
                            <span className="inline-flex items-center justify-center gap-1 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok">
                              {isValidated && <Check className="w-3 h-3 shrink-0" strokeWidth={2} />}
                              <span>{hours.toFixed(1)} h</span>
                            </span>
                          ) : d.isWeekend ? (
                            <span className="text-mut text-[11.5px]">
                              {hours > 0 ? `${hours.toFixed(1)} h` : '—'}
                            </span>
                          ) : (
                            <span className="text-mut text-[11.5px]">
                              {hours.toFixed(1)} h
                            </span>
                          )}
                        </td>
                      );
                    })}

                    {/* Compliance Badge Column */}
                    <td className="py-[11px] px-[18px] text-center border-l border-line">
                      {isNok ? (
                        <span className="inline-flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-kobg text-ko">
                          <span className="w-1.5 h-1.5 rounded-full bg-ko shrink-0" />
                          <span>NOK</span>
                        </span>
                      ) : isCheck ? (
                        <span className="inline-flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-ink border border-line">
                          <span className="w-1.5 h-1.5 rounded-full bg-acc shrink-0" />
                          <span>CHECK</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok">
                          <span className="w-1.5 h-1.5 rounded-full bg-ok shrink-0" />
                          <span>OK</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

    </div>
  );
};
