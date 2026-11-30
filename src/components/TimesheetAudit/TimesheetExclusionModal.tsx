import React, { useState } from 'react';
import { 
  X, 
  CalendarOff, 
  Check, 
  CheckCircle2,
  Trash2, 
  Palmtree, 
  HeartPulse, 
  Sparkles, 
  HelpCircle,
  User,
  Calendar,
  AlertCircle
} from 'lucide-react';
import { TimesheetExclusion, TimesheetExclusionReason } from '../../types/odoo';

interface TimesheetExclusionModalProps {
  isOpen: boolean;
  onClose: () => void;
  employeeId: number | null;
  employeeName: string;
  date: string; // 'YYYY-MM-DD'
  formattedDate?: string;
  currentHours?: number;
  existingExclusion?: TimesheetExclusion | null;
  onSaveExclusion: (exclusion: TimesheetExclusion) => void;
  onRemoveExclusion: (employeeId: number, date: string) => void;
}

export const TimesheetExclusionModal: React.FC<TimesheetExclusionModalProps> = ({
  isOpen,
  onClose,
  employeeId,
  employeeName,
  date,
  formattedDate,
  currentHours = 0,
  existingExclusion,
  onSaveExclusion,
  onRemoveExclusion
}) => {
  const [selectedReason, setSelectedReason] = useState<TimesheetExclusionReason>(
    existingExclusion?.reason || (currentHours > 0 ? 'valide' : 'conge')
  );
  const [comment, setComment] = useState<string>(existingExclusion?.comment || '');

  if (!isOpen || !employeeId || !date) return null;

  const handleSave = () => {
    const defaultComment = selectedReason === 'valide' && !comment.trim()
      ? `Pointage validé conforme (${currentHours}h)`
      : comment.trim();

    const newExclusion: TimesheetExclusion = {
      id: `${employeeId}_${date}`,
      employeeId,
      employeeName,
      date,
      reason: selectedReason,
      comment: defaultComment,
      createdAt: new Date().toISOString()
    };
    onSaveExclusion(newExclusion);
    onClose();
  };

  const handleRemove = () => {
    onRemoveExclusion(employeeId, date);
    onClose();
  };

  const REASONS_LIST: {
    id: TimesheetExclusionReason;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    colorClass: string;
  }[] = [
    {
      id: 'valide',
      label: 'Valider le pointage comme conforme (< 7h)',
      description: 'Le pointage passe simplement en vert avec ses heures (statut OK / conforme, non exclu)',
      icon: CheckCircle2,
      colorClass: 'text-ok bg-okbg'
    },
    {
      id: 'conge',
      label: 'Congé / RTT (Absence)',
      description: 'Congés payés, RTT, récupération ou absence autorisée',
      icon: Palmtree,
      colorClass: 'text-accsoftink bg-accsoft'
    },
    {
      id: 'maladie',
      label: 'Maladie / Arrêt de travail (Absence)',
      description: 'Arrêt maladie, accident du travail ou rendez-vous médical',
      icon: HeartPulse,
      colorClass: 'text-ko bg-kobg'
    },
    {
      id: 'ferie',
      label: 'Jour Férié / Chômé (Absence)',
      description: 'Jour férié légal ou fermeture exceptionnelle du site',
      icon: Sparkles,
      colorClass: 'text-accsoftink bg-accsoft'
    },
    {
      id: 'autre',
      label: 'Autre motif d\'absence',
      description: 'Formation, déplacement extérieur ou motif divers d\'absence',
      icon: HelpCircle,
      colorClass: 'text-mut bg-wbg'
    }
  ];

  const handleQuickValidate = () => {
    const newExclusion: TimesheetExclusion = {
      id: `${employeeId}_${date}`,
      employeeId,
      employeeName,
      date,
      reason: 'valide',
      comment: `Pointage validé conforme (${currentHours}h)`,
      createdAt: new Date().toISOString()
    };
    onSaveExclusion(newExclusion);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 flex items-center justify-center p-4">
      <div className="bg-panel rounded-card border border-line w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-ink">
        
        {/* Header */}
        <div className="px-[18px] py-3.5 border-b border-line bg-hov flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <CalendarOff className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <h3 className="text-[14px] font-bold text-ink">
                {existingExclusion ? 'Modifier l\'exclusion de date' : 'Justifier / Exclure cette journée'}
              </h3>
              <p className="text-[11.5px] text-mut">
                La journée ne sera plus comptée comme anomalie (NOK / CHECK)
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
        <div className="p-[18px] space-y-4">
          
          {/* Target employee and date card */}
          <div className="p-3 rounded-ctl bg-wbg border border-line flex items-center justify-between text-[12px]">
            <div className="flex items-center gap-2">
              <User className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
              <span className="font-bold text-ink">
                {employeeName}
              </span>
            </div>
            <div className="flex items-center gap-2 text-mut">
              <Calendar className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
              <span className="font-semibold text-ink">{formattedDate || date}</span>
              <span className="text-[11px]">({currentHours}h saisies)</span>
            </div>
          </div>

          {/* Quick 1-click validation action button */}
          <div className="p-3 rounded-ctl bg-okbg border border-line flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <span className="text-[12px] font-bold text-ok block">
                Validation directe (Statut CHECK / Incomplet)
              </span>
              <span className="text-[11px] text-ink block">
                Valider immédiatement ce pointage comme conforme ({currentHours}h).
              </span>
            </div>
            <button
              type="button"
              onClick={handleQuickValidate}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-ctl text-[12px] font-bold bg-ok hover:opacity-90 text-panel transition-opacity cursor-pointer shrink-0"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>Valider le pointage</span>
            </button>
          </div>

          {/* Reasons Radio / Buttons */}
          <div className="space-y-1.5">
            <label className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block">
              Motif de l'exclusion *
            </label>
            
            <div className="grid grid-cols-1 gap-2">
              {REASONS_LIST.map((r) => {
                const Icon = r.icon;
                const isSelected = selectedReason === r.id;

                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedReason(r.id)}
                    className={`p-3 rounded-ctl border cursor-pointer transition-colors flex items-start gap-3 ${
                      isSelected
                        ? 'border-ink bg-wbg'
                        : 'border-line bg-panel hover:bg-hov'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-ctl flex items-center justify-center shrink-0 ${r.colorClass}`}>
                      <Icon className="w-4 h-4" strokeWidth={1.9} />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[12.5px] font-semibold text-ink">
                          {r.label}
                        </span>
                        {isSelected && (
                          <span className="w-4 h-4 rounded-[4px] bg-ink text-panel flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3" strokeWidth={2.2} />
                          </span>
                        )}
                      </div>
                      <p className="text-[11.5px] text-mut mt-0.5">
                        {r.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Comment input */}
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-ink block">
              Commentaire ou justification (facultatif)
            </label>
            <textarea
              rows={2}
              placeholder="ex: Justificatif CP validé par RH / Arrêt maladie jusqu'au 02/09"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="w-full px-3 py-2 text-[12px] rounded-ctl bg-wbg border border-line text-ink placeholder:text-mut focus:outline-none focus:border-ink"
            />
          </div>

          {/* SaaS-only Notice */}
          <div className="p-3 rounded-ctl bg-wbg text-[11.5px] text-mut flex items-center gap-2 border border-line">
            <AlertCircle className="w-3.5 h-3.5 text-mut shrink-0" strokeWidth={1.9} />
            <span>
              Cette exclusion est enregistrée dans le SaaS uniquement (n'écrit rien dans Odoo).
            </span>
          </div>

        </div>

        {/* Footer */}
        <div className="px-[18px] py-3.5 border-t border-line bg-hov flex items-center justify-between">
          <div>
            {existingExclusion ? (
              <button
                onClick={handleRemove}
                className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold text-ko hover:bg-kobg rounded-ctl transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>Rétablir le pointage</span>
              </button>
            ) : (
              <button
                onClick={onClose}
                className="px-3 py-1.5 text-[12px] font-semibold text-mut hover:text-ink cursor-pointer transition-colors"
              >
                Annuler
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSave}
              className={`flex items-center gap-1.5 px-4 py-2 text-[12px] font-bold rounded-ctl transition-opacity hover:opacity-90 cursor-pointer ${
                selectedReason === 'valide'
                  ? 'bg-ok text-panel'
                  : 'bg-acc text-accink'
              }`}
            >
              <Check className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>{selectedReason === 'valide' ? 'Valider le pointage (Conforme)' : 'Enregistrer l\'exclusion'}</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
