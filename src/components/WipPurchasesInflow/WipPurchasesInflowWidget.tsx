import React, { useState, useEffect } from 'react';
import {
  PackagePlus,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  ShoppingCart,
  CheckCircle2,
  Info
} from 'lucide-react';
import {
  OdooConnectionCredentials,
  WipPurchasesInflowReportResponse
} from '../../types/odoo';
import { odooClient } from '../../services/odooClient';

interface WipPurchasesInflowWidgetProps {
  credentials: OdooConnectionCredentials | null;
  isDemo?: boolean;
  selectedMonthKey?: string;
  onMonthChange?: (monthKey: string) => void;
  className?: string;
  variant?: 'banner' | 'card' | 'standalone';
  showDetailsToggle?: boolean;
}

export const WipPurchasesInflowWidget: React.FC<WipPurchasesInflowWidgetProps> = ({
  credentials,
  isDemo = false,
  selectedMonthKey: externalMonthKey,
  onMonthChange,
  className = '',
  showDetailsToggle = true
}) => {
  const [internalMonthKey, setInternalMonthKey] = useState<string>(externalMonthKey || '2026-09');
  const monthKey = externalMonthKey || internalMonthKey;

  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<WipPurchasesInflowReportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState<boolean>(false);
  const [showRuleTooltip, setShowRuleTooltip] = useState<boolean>(false);

  const handleMonthSelect = (newMonth: string) => {
    if (!newMonth) return;
    setInternalMonthKey(newMonth);
    if (onMonthChange) {
      onMonthChange(newMonth);
    }
  };

  const loadInflowData = async (forceRefresh: boolean = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await odooClient.getWipPurchasesInflowReport({
        monthKey,
        forceRefresh,
        credentials: credentials || undefined,
        isDemo
      });

      if (res.success) {
        setData(res);
      } else {
        setError(res.error || "Erreur lors du calcul de l'augmentation de l'encours.");
      }
    } catch (err: any) {
      setError(err.message || 'Impossible de contacter le serveur Odoo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInflowData(false);
  }, [monthKey, isDemo, credentials]);

  // Format currency
  const formatEuro = (val: number | undefined | null) => {
    const num = Number(val) || 0;
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(num);
  };

  const availableMonths = data?.summary.availableMonths || [
    { monthKey: '2026-09', monthLabel: 'Septembre 2026' },
    { monthKey: '2026-08', monthLabel: 'Août 2026' },
    { monthKey: '2026-07', monthLabel: 'Juillet 2026' },
    { monthKey: '2026-06', monthLabel: 'Juin 2026' }
  ];

  const selectedMonthLabel = data?.summary.selectedMonthLabel || (
    availableMonths.find(m => m.monthKey === monthKey)?.monthLabel || monthKey
  );

  const totalAmount = data?.summary.totalPurchasesInflowUntaxed ?? 0;
  const eligibleOrdersCount = data?.summary.totalEligibleOrdersCount ?? 0;

  return (
    <div className={`rounded-card border border-line bg-panel overflow-hidden ${className}`}>

      {/* Header & Title bar */}
      <div className="px-[18px] py-[14px] flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
            <PackagePlus className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-[14px] font-bold text-ink">
                Augmentation de l'Encours
              </h3>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                <span className="w-1.5 h-1.5 rounded-full bg-mut" />
                <span>Achats Engagés Non Facturés</span>
              </span>
              <span className="px-2 py-0.5 rounded-[5px] text-[11px] text-mut bg-wbg font-bold">
                Commandes d'Achat &ge; 500 €
              </span>
            </div>
            <p className="text-[11.5px] font-medium text-mut mt-0.5">
              Achats du mois alimentant l'encours (commandes d'achat &ge; 500 €, déduction des montants déjà facturés)
            </p>
          </div>
        </div>

        {/* Month Selector Filter & Refresh button */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Quick preset buttons */}
          <div className="hidden md:flex items-center gap-1 p-0.5 bg-wbg rounded-ctl border border-line">
            {availableMonths.slice(0, 3).map((m) => (
              <button
                key={m.monthKey}
                type="button"
                onClick={() => handleMonthSelect(m.monthKey)}
                className={`px-3 py-1 text-[11.5px] font-semibold rounded-[5px] transition-colors cursor-pointer ${
                  monthKey === m.monthKey
                    ? 'bg-ink text-panel font-bold'
                    : 'text-mut hover:text-ink'
                }`}
              >
                {m.monthLabel.split(' ')[0]}
              </button>
            ))}
          </div>

          {/* Month dropdown selector */}
          <div className="relative">
            <select
              value={monthKey}
              onChange={(e) => handleMonthSelect(e.target.value)}
              className="pl-3 pr-7 py-1.5 text-[12px] font-semibold rounded-ctl bg-app border border-line text-ink focus:outline-none focus:border-ink cursor-pointer appearance-none"
            >
              {availableMonths.map(m => (
                <option key={m.monthKey} value={m.monthKey}>
                  {m.monthLabel}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-mut absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.9} />
          </div>

          {/* HTML5 Month input */}
          <input
            type="month"
            value={monthKey}
            onChange={(e) => e.target.value && handleMonthSelect(e.target.value)}
            className="px-2.5 py-1.5 text-[12px] font-semibold rounded-ctl bg-app border border-line text-ink focus:outline-none focus:border-ink cursor-pointer"
            title="Sélectionner un mois civil spécifique"
          />

          {/* Refresh action */}
          <button
            onClick={() => loadInflowData(true)}
            disabled={loading}
            className="p-2 rounded-ctl border border-line bg-panel text-mut hover:text-ink hover:bg-hov transition-colors cursor-pointer disabled:opacity-50"
            title="Rafraîchir les achats engagés du mois"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} strokeWidth={1.9} />
          </button>
        </div>
      </div>

      {/* SYNTHETIC GLOBAL DISPLAY */}
      <div className="px-[18px] py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-mut">
            <ShoppingCart className="w-4 h-4 text-mut" strokeWidth={1.9} />
            <span>Total Achats en Cours du mois ({selectedMonthLabel}) :</span>
          </div>

          <div className="flex items-baseline gap-3 mt-2">
            <span className="text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none">
              {loading ? (
                <span className="text-mut text-[18px] font-semibold">Calcul Odoo en cours...</span>
              ) : (
                formatEuro(totalAmount)
              )}
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-[5px] bg-wbg text-mut">
              HT non facturé
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-[11.5px] font-medium text-mut mt-2.5 flex-wrap">
            <span>
              Périmètre : <strong className="text-ink">{eligibleOrdersCount}</strong> commande(s) d'achat &ge; 500 € non facturées
            </span>
            <span>·</span>
            <span>Achats &lt; 500 € exclus</span>
            <span>·</span>
            <span className="inline-flex items-center gap-1 text-ok font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>Deltas partiels déduits</span>
            </span>
          </div>
        </div>

        {/* Rule Tooltip Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setShowRuleTooltip(!showRuleTooltip)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ctl border border-line bg-panel hover:bg-hov text-[12px] font-semibold text-ink transition-colors cursor-pointer"
          >
            <Info className="w-4 h-4 text-mut" strokeWidth={1.9} />
            <span>Règle d'alimentation</span>
          </button>

          {showRuleTooltip && (
            <div
              className="absolute right-0 top-full mt-2 w-80 p-3.5 rounded-card bg-ink text-panel border border-line z-40 text-[12px] space-y-1.5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-1.5 border-b border-panel/20">
                <span className="font-bold">Règle de gestion</span>
                <button onClick={() => setShowRuleTooltip(false)} className="opacity-70 hover:opacity-100 cursor-pointer">✕</button>
              </div>
              <p className="opacity-90 leading-relaxed text-[11.5px]">
                Tous les achats du mois sur commandes d'achat &ge; 500 € <code>(Montant commandé - Montant déjà facturé)</code>. Les achats &lt; 500 € ou 100% facturés sont exclus.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="mx-[18px] mb-4 p-3 rounded-ctl bg-kobg border border-ko/30 text-ko text-[12px]">
          {error}
        </div>
      )}

      {/* Discrete Inspection Drawer */}
      {showDetailsToggle && data?.records && data.records.length > 0 && (
        <div className="px-[18px] py-3 border-t border-line">
          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            className="flex items-center gap-1.5 text-[12px] font-semibold text-mut hover:text-ink cursor-pointer transition-colors"
          >
            {showDetails ? <ChevronDown className="w-4 h-4" strokeWidth={1.9} /> : <ChevronRight className="w-4 h-4" strokeWidth={1.9} />}
            <span>
              {showDetails ? "Masquer le détail des commandes d'achat" : `Consulter le détail des commandes d'achat (${data.records.length} commandes éligibles)`}
            </span>
          </button>

          {showDetails && (
            <div className="mt-3 overflow-x-auto rounded-card border border-line">
              <table className="w-full text-left border-collapse">
                <thead className="bg-hov text-mut text-[10.5px] uppercase font-bold tracking-[0.06em] border-b border-line">
                  <tr>
                    <th className="px-[18px] py-[11px]">Commande Achat</th>
                    <th className="px-[18px] py-[11px]">Fournisseur</th>
                    <th className="px-[18px] py-[11px]">Date Commande</th>
                    <th className="px-[18px] py-[11px] text-right">Total Commande</th>
                    <th className="px-[18px] py-[11px]">Affaire / Compte Analytique</th>
                    <th className="px-[18px] py-[11px] text-right">Non Facturé (€ HT)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-[13px] text-ink">
                  {data.records.map(r => (
                    <tr key={r.orderId} className="hover:bg-hov transition-colors">
                      <td className="px-[18px] py-[11px] font-bold text-ink">
                        {r.orderName}
                      </td>
                      <td className="px-[18px] py-[11px] max-w-[200px] truncate">{r.partnerName}</td>
                      <td className="px-[18px] py-[11px] text-[12px] text-mut">
                        {r.dateOrder ? r.dateOrder.slice(0, 10) : '-'}
                      </td>
                      <td className="px-[18px] py-[11px] font-semibold text-right">
                        {formatEuro(r.amountTotal)}
                      </td>
                      <td className="px-[18px] py-[11px] text-[12px] text-mut truncate max-w-[200px]">
                        {r.saleOrderName ? (
                          <span className="font-semibold text-ink">{r.saleOrderName} - </span>
                        ) : null}
                        {r.analyticAccountName || (r.analyticAccountId ? `Compte #${r.analyticAccountId}` : 'Général')}
                      </td>
                      <td className="px-[18px] py-[11px] text-right font-bold text-ink">
                        {formatEuro(r.pendingPurchasesUntaxed)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-hov font-bold border-t border-line text-[13px]">
                  <tr>
                    <td colSpan={5} className="px-[18px] py-[11px] text-right text-ink">
                      Total Achats en Cours ({selectedMonthLabel}) :
                    </td>
                    <td className="px-[18px] py-[11px] text-right text-ink">
                      {formatEuro(totalAmount)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}

    </div>
  );
};
