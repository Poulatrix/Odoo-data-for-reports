import React, { useState, useMemo } from 'react';
import { 
  X, 
  Trash2, 
  CalendarOff, 
  Palmtree, 
  HeartPulse, 
  Sparkles, 
  HelpCircle, 
  Search, 
  CheckCircle2
} from 'lucide-react';
import { TimesheetExclusion } from '../../types/odoo';

interface TimesheetManageExclusionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  exclusions: Record<string, TimesheetExclusion>;
  onRemoveExclusion: (employeeId: number, date: string) => void;
  onRemoveRangeExclusions: (startDate: string, endDate: string, employeeId?: number) => void;
}

export const TimesheetManageExclusionsModal: React.FC<TimesheetManageExclusionsModalProps> = ({
  isOpen,
  onClose,
  exclusions = {},
  onRemoveExclusion,
  onRemoveRangeExclusions
}) => {
  const [search, setSearch] = useState<string>('');
  const [filterReason, setFilterReason] = useState<string>('all');
  
  // Date range purge state
  const [purgeStart, setPurgeStart] = useState<string>('');
  const [purgeEnd, setPurgeEnd] = useState<string>('');
  const [purgeSuccessMsg, setPurgeSuccessMsg] = useState<string | null>(null);

  const exclusionsList = useMemo(() => {
    return (Object.values(exclusions) as TimesheetExclusion[]).sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.employeeName.localeCompare(b.employeeName);
    });
  }, [exclusions]);

  const filteredList = useMemo(() => {
    return exclusionsList.filter(item => {
      if (filterReason !== 'all' && item.reason !== filterReason) return false;
      if (search.trim()) {
        const q = search.toLowerCase().trim();
        const matchName = item.employeeName.toLowerCase().includes(q);
        const matchDate = item.date.includes(q);
        const matchComment = item.comment?.toLowerCase().includes(q);
        if (!matchName && !matchDate && !matchComment) return false;
      }
      return true;
    });
  }, [exclusionsList, filterReason, search]);

  const handlePurgeRange = () => {
    if (!purgeStart || !purgeEnd) return;
    if (purgeStart > purgeEnd) return;
    
    onRemoveRangeExclusions(purgeStart, purgeEnd);
    setPurgeSuccessMsg(`Toutes les absences entre le ${purgeStart} et le ${purgeEnd} ont été supprimées.`);
    setPurgeStart('');
    setPurgeEnd('');
    setTimeout(() => setPurgeSuccessMsg(null), 4000);
  };

  if (!isOpen) return null;

  const getReasonBadge = (reason: string) => {
    switch (reason) {
      case 'valide':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok">
            <CheckCircle2 className="w-3 h-3" strokeWidth={1.9} />
            <span>Validé conforme</span>
          </span>
        );
      case 'conge':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-accsoft text-accsoftink">
            <Palmtree className="w-3 h-3" strokeWidth={1.9} />
            <span>Congé / RTT</span>
          </span>
        );
      case 'maladie':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-kobg text-ko">
            <HeartPulse className="w-3 h-3" strokeWidth={1.9} />
            <span>Maladie / Arrêt</span>
          </span>
        );
      case 'ferie':
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-accsoft text-accsoftink">
            <Sparkles className="w-3 h-3" strokeWidth={1.9} />
            <span>Jour Férié</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut border border-line">
            <HelpCircle className="w-3 h-3" strokeWidth={1.9} />
            <span>Autre</span>
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 flex items-center justify-center p-4">
      <div className="bg-panel rounded-card border border-line w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh] text-ink">
        
        {/* Header */}
        <div className="px-[18px] py-3.5 border-b border-line bg-hov flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <CalendarOff className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[14px] font-bold text-ink">
                  Gestion & Nettoyage des Justifications d'Absences
                </h3>
                <span className="px-2 py-0.5 rounded-[4px] text-[10.5px] font-bold bg-wbg text-ink border border-line">
                  {exclusionsList.length} active(s)
                </span>
              </div>
              <p className="text-[11.5px] text-mut mt-0.5">
                Consultez, filtrez ou supprimez des congés et justifications enregistrés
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
        <div className="p-[18px] overflow-y-auto space-y-4 flex-1">

          {/* Purge Success Banner */}
          {purgeSuccessMsg && (
            <div className="p-3 rounded-ctl bg-okbg border border-line text-ok flex items-center gap-2 text-[12px] font-semibold">
              <CheckCircle2 className="w-4 h-4 text-ok shrink-0" strokeWidth={1.9} />
              <span>{purgeSuccessMsg}</span>
            </div>
          )}

          {/* Bulk Purge Box */}
          <div className="p-4 rounded-card bg-kobg/50 border border-line space-y-2.5">
            <div className="flex items-center gap-2 text-ko">
              <Trash2 className="w-4 h-4 text-ko" strokeWidth={1.9} />
              <span className="text-[12.5px] font-bold">Nettoyer / Supprimer une plage de dates entière</span>
            </div>
            <p className="text-[11.5px] text-ink">
              Pratique si vous avez encodé des congés par erreur sur une période :
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[11.5px] text-mut font-semibold">Du :</span>
                <input
                  type="date"
                  value={purgeStart}
                  onChange={(e) => setPurgeStart(e.target.value)}
                  className="px-2.5 py-1.5 text-[12px] rounded-ctl bg-panel border border-line text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[11.5px] text-mut font-semibold">Au :</span>
                <input
                  type="date"
                  value={purgeEnd}
                  onChange={(e) => setPurgeEnd(e.target.value)}
                  className="px-2.5 py-1.5 text-[12px] rounded-ctl bg-panel border border-line text-ink focus:outline-none focus:border-ink"
                />
              </div>

              <button
                type="button"
                onClick={handlePurgeRange}
                disabled={!purgeStart || !purgeEnd || purgeStart > purgeEnd}
                className="px-3 py-1.5 text-[12px] font-bold rounded-ctl bg-ko hover:opacity-90 text-panel transition-opacity cursor-pointer disabled:opacity-40"
              >
                Supprimer cette plage
              </button>
            </div>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 text-mut absolute left-3 top-2.5" strokeWidth={1.9} />
              <input
                type="text"
                placeholder="Rechercher par nom, date, motif..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-[12px] rounded-ctl bg-wbg border border-line text-ink placeholder:text-mut focus:outline-none focus:border-ink"
              />
            </div>

            <div className="flex items-center gap-1 w-full sm:w-auto overflow-x-auto p-0.5 rounded-ctl border border-line bg-wbg">
              {[
                { id: 'all', label: 'Tous' },
                { id: 'valide', label: 'Validés' },
                { id: 'conge', label: 'Congés' },
                { id: 'maladie', label: 'Maladie' },
                { id: 'ferie', label: 'Fériés' },
                { id: 'autre', label: 'Autre' }
              ].map(f => (
                <button
                  key={f.id}
                  onClick={() => setFilterReason(f.id)}
                  className={`px-2.5 py-1 text-[11.5px] font-semibold rounded-[5px] transition-colors cursor-pointer whitespace-nowrap ${
                    filterReason === f.id
                      ? 'bg-ink text-panel'
                      : 'text-mut hover:text-ink'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Exclusions List */}
          <div className="border border-line rounded-card overflow-hidden bg-panel">
            {filteredList.length === 0 ? (
              <div className="p-8 text-center text-mut text-[12px] space-y-1">
                <CalendarOff className="w-7 h-7 mx-auto text-mut mb-2" strokeWidth={1.9} />
                <span className="font-bold block text-ink">
                  Aucune justification trouvée
                </span>
                <span className="text-[11.5px] block">
                  {exclusionsList.length === 0 
                    ? 'Aucune absence n\'est actuellement enregistrée' 
                    : 'Modifiez vos filtres de recherche'}
                </span>
              </div>
            ) : (
              <div className="divide-y divide-line max-h-72 overflow-y-auto">
                {filteredList.map(item => (
                  <div
                    key={item.id}
                    className="px-4 py-3 bg-panel flex items-center justify-between hover:bg-hov transition-colors gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center font-bold text-[12px] shrink-0">
                        {item.employeeName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[12.5px] font-bold text-ink truncate">
                            {item.employeeName}
                          </span>
                          <span className="text-[11.5px] font-semibold text-mut">
                            • {item.date}
                          </span>
                        </div>
                        {item.comment && (
                          <span className="text-[11.5px] text-mut block truncate">
                            « {item.comment} »
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {getReasonBadge(item.reason)}
                      <button
                        onClick={() => onRemoveExclusion(item.employeeId, item.date)}
                        title="Supprimer cette justification"
                        className="p-1.5 rounded-ctl text-mut hover:text-ko hover:bg-kobg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.9} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Footer */}
        <div className="px-[18px] py-3.5 border-t border-line bg-hov flex justify-end">
          <button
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
