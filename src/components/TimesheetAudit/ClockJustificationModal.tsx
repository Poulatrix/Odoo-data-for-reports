import React, { useState, useEffect } from 'react';
import {
  X,
  CheckCircle2,
  Save,
  Trash2
} from 'lucide-react';
import { ClockDiscrepancyRow, ClockJustification } from '../../types/clockAudit';
import { formatMinutesDiff } from '../../services/clockAuditStorageService';

interface ClockJustificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  row: ClockDiscrepancyRow | null;
  existingJustification: ClockJustification | null;
  onSaveJustification: (justification: ClockJustification) => Promise<void>;
  onRemoveJustification: (id: string) => Promise<void>;
}

const REASONS = [
  { id: 'maintenance_atelier', label: 'Travaux généraux / Entretien & Rangement atelier' },
  { id: 'reunion_formation', label: 'Réunion d\'équipe / Formation interne' },
  { id: 'travaux_tiers_deduire', label: 'Travaux pour compte tiers à déduire (Indépendant)' },
  { id: 'teletravail_deplacement', label: 'Télétravail autorisé / Déplacement extérieur' },
  { id: 'oubli_badge', label: 'Oubli de badgeage / Sortie non enregistrée' },
  { id: 'regularisation_odoo', label: 'Régularisation de feuille de temps Odoo en cours' },
  { id: 'autre', label: 'Autre motif spécifique' }
];

export const ClockJustificationModal: React.FC<ClockJustificationModalProps> = ({
  isOpen,
  onClose,
  row,
  existingJustification,
  onSaveJustification,
  onRemoveJustification
}) => {
  const [reason, setReason] = useState<string>('maintenance_atelier');
  const [comment, setComment] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (existingJustification) {
        setReason(existingJustification.reason || 'maintenance_atelier');
        setComment(existingJustification.comment || '');
      } else {
        if (row?.status === 'contractor_equal_alert') {
          setReason('travaux_tiers_deduire');
        } else if (row?.status === 'missing_clock') {
          setReason('teletravail_deplacement');
        } else {
          setReason('maintenance_atelier');
        }
        setComment('');
      }
    }
  }, [isOpen, existingJustification, row]);

  if (!isOpen || !row) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const selectedReasonObj = REASONS.find(r => r.id === reason);
      const justification: ClockJustification = {
        id: row.id,
        employeeId: row.employeeId,
        employeeName: row.employeeName,
        date: row.date,
        reason,
        reasonLabel: selectedReasonObj?.label || reason,
        comment: comment.trim(),
        status: 'justified',
        createdAt: existingJustification?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await onSaveJustification(justification);
      onClose();
    } catch (err) {
      console.error('Error saving justification:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!existingJustification) return;
    setIsDeleting(true);
    try {
      await onRemoveJustification(existingJustification.id);
      onClose();
    } catch (err) {
      console.error('Error deleting justification:', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-150">
      <div className="bg-panel rounded-card border border-line w-full max-w-lg overflow-hidden text-ink">
        
        {/* Header */}
        <div className="flex items-center justify-between px-[18px] py-3.5 border-b border-line bg-hov">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-ctl bg-okbg text-ok flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <h2 className="text-[14px] font-bold text-ink">
                Valider & Justifier l'Écart
              </h2>
              <p className="text-[11.5px] text-mut">
                {row.employeeName} — {row.formattedDate} ({row.date})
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

        {/* Content */}
        <form onSubmit={handleSave} className="p-[18px] space-y-4">
          
          {/* Discrepancy recap card */}
          <div className="p-4 rounded-ctl bg-wbg border border-line space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-mut">
                Diagnostic de l'écart :
              </span>
              <span className="px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-panel text-ink border border-line">
                {row.statusLabel}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center pt-2.5 border-t border-line">
              <div>
                <div className="text-[10px] uppercase font-bold tracking-[0.06em] text-mut">Pointeuse Ajustée</div>
                <div className="text-[13px] font-bold text-ink mt-0.5">
                  {row.adjustedClockHours.toFixed(2)} h
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold tracking-[0.06em] text-mut">Imputé Odoo</div>
                <div className="text-[13px] font-bold text-ink mt-0.5">
                  {row.odooHours.toFixed(2)} h
                </div>
              </div>
              <div>
                <div className="text-[10px] uppercase font-bold tracking-[0.06em] text-mut">Écart Net</div>
                <div className={`text-[13px] font-bold mt-0.5 ${
                  row.discrepancyMinutes > 0 ? 'text-ko' : 'text-ok'
                }`}>
                  {formatMinutesDiff(row.discrepancyMinutes)}
                </div>
              </div>
            </div>

            <p className="text-[12px] text-mut">
              {row.statusDescription}
            </p>
          </div>

          {/* Reason selection */}
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-ink block">
              Motif de justification :
            </label>
            <select
              value={reason}
              onChange={e => setReason(e.target.value)}
              className="w-full px-3 py-2 rounded-ctl text-[12px] bg-wbg border border-line text-ink focus:outline-none focus:border-ink cursor-pointer"
            >
              {REASONS.map(r => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          {/* Comment / Note */}
          <div className="space-y-1.5">
            <label className="text-[12px] font-semibold text-ink block">
              Commentaire / Détails explicatifs :
            </label>
            <textarea
              rows={3}
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Ex : Temps consacré au nettoyage des postes et entretien hebdomadaire de la machine CNC..."
              className="w-full px-3 py-2 rounded-ctl text-[12px] bg-wbg border border-line text-ink placeholder:text-mut focus:outline-none focus:border-ink resize-none"
            />
          </div>

          {/* Footer Actions */}
          <div className="pt-3 flex items-center justify-between border-t border-line">
            {existingJustification ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-ctl text-[12px] font-semibold text-ko hover:bg-kobg transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>{isDeleting ? 'Suppression...' : 'Supprimer justification'}</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-ctl text-[12px] font-semibold text-mut hover:text-ink hover:bg-wbg transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-ctl text-[12px] font-bold bg-acc hover:opacity-90 text-accink transition-opacity cursor-pointer disabled:opacity-60"
              >
                <Save className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>{isSaving ? 'Enregistrement...' : 'Valider l\'écart'}</span>
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
