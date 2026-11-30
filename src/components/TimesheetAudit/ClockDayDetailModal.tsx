import React from 'react';
import {
  X,
  Clock,
  Briefcase,
  AlertTriangle,
  CheckCircle2,
  AlertCircle,
  Calendar,
  User,
  ArrowRight
} from 'lucide-react';
import { ClockDiscrepancyRow } from '../../types/clockAudit';

interface ClockDayDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  row?: ClockDiscrepancyRow | null;
  employeeName: string;
  dateStr: string;
  dateLabel: string;
}

export const ClockDayDetailModal: React.FC<ClockDayDetailModalProps> = ({
  isOpen,
  onClose,
  row,
  employeeName,
  dateStr,
  dateLabel
}) => {
  if (!isOpen) return null;

  const odooHours = row ? row.odooHours : 0;
  const rawClockHours = row ? row.rawClockHours : 0;
  const clockHours = row ? row.adjustedClockHours : 0;
  const totalBadgeuseHours = rawClockHours > 0 ? rawClockHours : clockHours;
  const lunchDeduction = row ? row.lunchDeductionHours : 0;
  const has30MinLunch = row ? row.lunchDeductionType !== 'none' : true;
  const isContractor = row ? (row.statusType === 'contractor' || row.contractType === 'contractor') : false;

  const diffBadgeuseOdoo = Math.round((totalBadgeuseHours - odooHours) * 100) / 100;
  const isHoursEqual = Math.abs(diffBadgeuseOdoo) <= 0.05 && odooHours > 0;
  const isBadgeuseGreater = diffBadgeuseOdoo > 0.05;
  const isOdooGreater = odooHours > totalBadgeuseHours && Math.abs(diffBadgeuseOdoo) > 0.05;

  let ruleStatus: 'green' | 'orange' | 'red' | 'neutral' = 'neutral';
  let ruleBadgeText = 'Neutre';
  let ruleExplanation = 'Aucune heure enregistrée.';

  if (row?.justification && row.justification.status === 'justified') {
    ruleStatus = 'green';
    ruleBadgeText = 'Justifié / Validé';
    ruleExplanation = `Justifié : ${row.justification.reasonLabel || row.justification.comment || 'Validé par le responsable'}`;
  } else if (odooHours === 0 && totalBadgeuseHours === 0) {
    ruleStatus = 'neutral';
    ruleBadgeText = 'Repos / 0h';
    ruleExplanation = 'Aucun pointage ni imputation sur cette journée.';
  } else if (isOdooGreater) {
    ruleStatus = 'red';
    ruleBadgeText = 'Pas correct (Odoo > Badgeuse)';
    ruleExplanation = `Non conforme : Les heures déclarées dans Odoo (${odooHours.toFixed(1)}h) dépassent le temps total badgeuse (${totalBadgeuseHours.toFixed(1)}h).`;
  } else if (isHoursEqual) {
    if (has30MinLunch || isContractor) {
      ruleStatus = 'orange';
      ruleBadgeText = isContractor ? 'Alerte Indépendant' : 'Alerte Pause 30 min';
      ruleExplanation = isContractor
        ? `Temps égal (${odooHours.toFixed(1)}h) : contrôle requis pour indépendant / prestation.`
        : `Temps Odoo égal au total badgeuse (${odooHours.toFixed(1)}h). La pause déjeuner de 30 min (${(lunchDeduction * 60 || 30).toFixed(0)} min) devrait normalement être déduite.`;
    } else {
      ruleStatus = 'green';
      ruleBadgeText = 'Conforme (Sans table)';
      ruleExplanation = `Conforme : La personne ne prend pas de temps de table, pointages égaux (${odooHours.toFixed(1)}h).`;
    }
  } else if (isBadgeuseGreater) {
    if (odooHours > 0) {
      ruleStatus = 'green';
      ruleBadgeText = 'Correct (Badgeuse > Odoo)';
      ruleExplanation = `Correct : Le temps total badgeuse (${totalBadgeuseHours.toFixed(1)}h) est supérieur au temps déclaré dans Odoo (${odooHours.toFixed(1)}h).`;
    } else {
      ruleStatus = 'orange';
      ruleBadgeText = 'Présence sans Odoo';
      ruleExplanation = `Pointage de ${totalBadgeuseHours.toFixed(1)}h enregistré à la badgeuse, mais aucune imputation Odoo (0.0 h).`;
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-150" onClick={onClose}>
      <div 
        className="bg-panel border border-line rounded-card w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] text-ink"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-[18px] py-3.5 border-b border-line bg-hov">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <User className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <h3 className="text-[14px] font-bold text-ink flex items-center gap-2 flex-wrap">
                <span>{employeeName}</span>
                <span className="text-mut">·</span>
                <span className="text-[12px] font-semibold text-mut flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" strokeWidth={1.9} />
                  {dateLabel || dateStr}
                </span>
              </h3>
              <p className="text-[11.5px] text-mut mt-0.5">
                Inspection comparative des heures imputées Odoo vs relevé de badgeuse
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-ctl text-mut hover:text-ink hover:bg-wbg flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.9} />
          </button>
        </div>

        {/* Content */}
        <div className="p-[18px] overflow-y-auto space-y-5">
          
          {/* Comparison Cards */}
          <div className="grid grid-cols-3 gap-3">
            
            {/* Odoo */}
            <div className="bg-panel border border-line rounded-card p-4 text-center">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut">
                Imputé Odoo
              </div>
              <div className="text-[24px] font-extrabold tracking-[-0.02em] text-ink mt-1">
                {odooHours.toFixed(2)} <span className="text-[12px] font-semibold text-mut">h</span>
              </div>
              <div className="text-[11px] text-mut mt-0.5">
                {row?.odooLinesCount || 0} {(row?.odooLinesCount || 0) > 1 ? 'imputations' : 'imputation'}
              </div>
            </div>

            {/* Badgeuse Total */}
            <div className="bg-panel border border-line rounded-card p-4 text-center">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut">
                Total Badgeuse
              </div>
              <div className="text-[24px] font-extrabold tracking-[-0.02em] text-ink mt-1">
                {totalBadgeuseHours.toFixed(2)} <span className="text-[12px] font-semibold text-mut">h</span>
              </div>
              <div className="text-[11px] text-mut mt-0.5">
                {lunchDeduction > 0 ? `Net : ${clockHours.toFixed(2)}h (-${(lunchDeduction * 60).toFixed(0)}m table)` : 'Sans déduction table'}
              </div>
            </div>

            {/* Statut / Règle */}
            <div className="bg-panel border border-line rounded-card p-4 text-center">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut">
                Écart (Badgeuse - Odoo)
              </div>
              <div className={`text-[24px] font-extrabold tracking-[-0.02em] mt-1 ${
                ruleStatus === 'green'
                  ? 'text-ok'
                  : ruleStatus === 'orange'
                  ? 'text-ink'
                  : ruleStatus === 'red'
                  ? 'text-ko'
                  : 'text-mut'
              }`}>
                {diffBadgeuseOdoo > 0 ? `+${diffBadgeuseOdoo.toFixed(2)}` : diffBadgeuseOdoo.toFixed(2)} <span className="text-[12px] font-semibold text-mut">h</span>
              </div>
              <div className="text-[11px] font-bold mt-0.5">
                {ruleStatus === 'green' ? (
                  <span className="text-ok flex items-center justify-center gap-1">
                    <CheckCircle2 className="w-3 h-3" strokeWidth={1.9} /> {ruleBadgeText}
                  </span>
                ) : ruleStatus === 'orange' ? (
                  <span className="text-ink flex items-center justify-center gap-1">
                    <AlertTriangle className="w-3 h-3 text-acc" strokeWidth={1.9} /> {ruleBadgeText}
                  </span>
                ) : ruleStatus === 'red' ? (
                  <span className="text-ko flex items-center justify-center gap-1">
                    <AlertCircle className="w-3 h-3" strokeWidth={1.9} /> {ruleBadgeText}
                  </span>
                ) : (
                  <span className="text-mut">
                    {ruleBadgeText}
                  </span>
                )}
              </div>
            </div>

          </div>

          {/* Règle appliquée explicative */}
          <div className={`p-3.5 rounded-ctl border border-line text-[12px] flex items-center gap-3 ${
            ruleStatus === 'green'
              ? 'bg-okbg text-ok'
              : ruleStatus === 'orange'
              ? 'bg-accsoft text-accsoftink'
              : ruleStatus === 'red'
              ? 'bg-kobg text-ko'
              : 'bg-wbg text-mut'
          }`}>
            {ruleStatus === 'green' ? (
              <CheckCircle2 className="w-4 h-4 text-ok shrink-0" strokeWidth={1.9} />
            ) : ruleStatus === 'orange' ? (
              <AlertTriangle className="w-4 h-4 text-accsoftink shrink-0" strokeWidth={1.9} />
            ) : ruleStatus === 'red' ? (
              <AlertCircle className="w-4 h-4 text-ko shrink-0" strokeWidth={1.9} />
            ) : (
              <Calendar className="w-4 h-4 text-mut shrink-0" strokeWidth={1.9} />
            )}
            <div className="font-semibold">
              {ruleExplanation}
            </div>
          </div>

          {/* Section 1: Imputations Odoo */}
          <div className="space-y-2">
            <h4 className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut flex items-center gap-2">
              <Briefcase className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
              <span>Détail des feuilles de temps Odoo</span>
            </h4>

            {row?.odooDayDetail?.lines && row.odooDayDetail.lines.length > 0 ? (
              <div className="border border-line rounded-card overflow-hidden bg-panel">
                <table className="w-full text-left text-[12.5px]">
                  <thead className="bg-hov text-mut text-[10.5px] font-bold uppercase tracking-[0.06em] border-b border-line">
                    <tr>
                      <th className="py-2.5 px-3">Projet / Affaire</th>
                      <th className="py-2.5 px-3">Tâche</th>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3 text-right">Durée</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line bg-panel">
                    {row.odooDayDetail.lines.map((line: any) => (
                      <tr key={line.id} className="hover:bg-hov transition-colors">
                        <td className="py-2.5 px-3 font-semibold text-ink">
                          {line.projectName}
                        </td>
                        <td className="py-2.5 px-3 text-ink">
                          {line.taskName || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-mut max-w-xs truncate">
                          {line.name || '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-ink">
                          {line.unitAmount.toFixed(2)} h
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-3.5 rounded-ctl bg-wbg border border-line text-[12px] text-mut flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-mut shrink-0" strokeWidth={1.9} />
                <span>Aucune imputation Odoo enregistrée sur cette journée.</span>
              </div>
            )}
          </div>

          {/* Section 2: Relevé Badgeuse */}
          <div className="space-y-2">
            <h4 className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
              <span>Pointages bruts de la badgeuse</span>
            </h4>

            {row?.rawClockRecord ? (
              <div className="border border-line rounded-card p-4 bg-wbg space-y-3">
                <div className="flex flex-wrap items-center justify-between text-[12px]">
                  <span className="text-mut">Nom brut dans le fichier :</span>
                  <span className="font-bold text-ink">{row.rawClockRecord.employeeNameRaw}</span>
                </div>

                {/* Pointages chronologiques */}
                <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-line">
                  <div className="bg-panel p-2.5 rounded-ctl border border-line text-center">
                    <div className="text-[10px] font-bold text-mut uppercase tracking-[0.06em]">Créneau 1</div>
                    <div className="text-[12px] font-bold text-ink mt-0.5">
                      {row.rawClockRecord.in1 || '—'} <ArrowRight className="w-3 h-3 inline mx-0.5 text-mut" strokeWidth={1.9} /> {row.rawClockRecord.out1 || '—'}
                    </div>
                  </div>

                  <div className="bg-panel p-2.5 rounded-ctl border border-line text-center">
                    <div className="text-[10px] font-bold text-mut uppercase tracking-[0.06em]">Créneau 2</div>
                    <div className="text-[12px] font-bold text-ink mt-0.5">
                      {row.rawClockRecord.in2 || '—'} <ArrowRight className="w-3 h-3 inline mx-0.5 text-mut" strokeWidth={1.9} /> {row.rawClockRecord.out2 || '—'}
                    </div>
                  </div>

                  <div className="bg-panel p-2.5 rounded-ctl border border-line text-center">
                    <div className="text-[10px] font-bold text-mut uppercase tracking-[0.06em]">Créneau 3</div>
                    <div className="text-[12px] font-bold text-ink mt-0.5">
                      {row.rawClockRecord.in3 || '—'} <ArrowRight className="w-3 h-3 inline mx-0.5 text-mut" strokeWidth={1.9} /> {row.rawClockRecord.out3 || '—'}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between text-[12px] pt-2 text-mut border-t border-line">
                  <span>Temps brut : <strong className="text-ink">{row.rawClockHours.toFixed(2)} h</strong></span>
                  {lunchDeduction > 0 && (
                    <span className="text-ink font-semibold">
                      Déduction pause midi : -{(lunchDeduction * 60).toFixed(0)} min
                    </span>
                  )}
                  <span>Temps retenu : <strong className="text-ink">{clockHours.toFixed(2)} h</strong></span>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-ctl bg-wbg border border-line text-[12px] text-mut flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-mut shrink-0" strokeWidth={1.9} />
                <span>Aucun pointage badgeuse enregistré pour ce collaborateur à cette date.</span>
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="px-[18px] py-3.5 border-t border-line bg-hov flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-ctl text-[12px] font-bold bg-ink text-panel hover:opacity-90 transition-opacity cursor-pointer"
          >
            Fermer
          </button>
        </div>

      </div>
    </div>
  );
};
