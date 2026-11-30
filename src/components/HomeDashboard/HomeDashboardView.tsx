import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Clock,
  Scale,
  Receipt,
  BarChart3,
  ExternalLink,
  ShoppingCart
} from 'lucide-react';
import { OdooConnectionCredentials } from '../../types/odoo';
import { odooClient } from '../../services/odooClient';
import { WipPurchasesInflowWidget } from '../WipPurchasesInflow/WipPurchasesInflowWidget';

interface HomeDashboardViewProps {
  credentials: OdooConnectionCredentials | null;
  isDemo?: boolean;
  userName?: string | null;
  onNavigate: (view: 'home' | 'report' | 'timesheets' | 'moulds' | 'billing' | 'wip-outflow' | 'explorer') => void;
  onUpdateBadges?: (badges: {
    uninvoicedOrdersCount?: number;
    timesheetAnomaliesCount?: number;
    mouldAnomaliesCount?: number;
  }) => void;
}

export const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({
  credentials,
  isDemo = false,
  userName = 'Nicolas Hubert (Ecomi)',
  onNavigate,
  onUpdateBadges
}) => {
  // Aggregate states from each specialized service
  const [uninvoicedSummary, setUninvoicedSummary] = useState<any>(null);
  const [uninvoicedOrders, setUninvoicedOrders] = useState<any[]>([]);
  const [billingSummary, setBillingSummary] = useState<any>(null);
  const [wipOutflowSummary, setWipOutflowSummary] = useState<any>(null);
  const [timesheetSummary, setTimesheetSummary] = useState<any>(null);
  const [mouldWeightSummary, setMouldWeightSummary] = useState<any>(null);
  const [mouldAnomalies, setMouldAnomalies] = useState<any[]>([]);
  const [_recentDossiers, setRecentDossiers] = useState<any[]>([]);

  const [selectedMonth, setSelectedMonth] = useState<string>('Septembre 2026');
  const [_isLoading, setIsLoading] = useState<boolean>(true);

  const loadAllDashboardData = async (forceRefresh: boolean = false) => {
    setIsLoading(true);
    try {
      const [uninvoicedRes, billingRes, timesheetsRes, mouldsRes, wipOutflowRes] = await Promise.allSettled([
        odooClient.getUninvoicedOrdersReport({ forceRefresh, credentials: credentials || undefined, isDemo }),
        odooClient.getBillingReport({ forceRefresh, credentials: credentials || undefined, isDemo }),
        odooClient.getTimesheetsAuditReport({ forceRefresh, credentials: credentials || undefined, isDemo }),
        odooClient.getMouldWeightCheckReport({ forceRefresh, credentials: credentials || undefined, isDemo }),
        odooClient.getWipPurchasesOutflowReport({ forceRefresh, credentials: credentials || undefined, isDemo })
      ]);

      let uninvoicedCount = 82;
      let timesheetCount = 8;
      let mouldsCount = 2;

      if (uninvoicedRes.status === 'fulfilled' && uninvoicedRes.value.success) {
        setUninvoicedSummary(uninvoicedRes.value.summary);
        setUninvoicedOrders(uninvoicedRes.value.records.slice(0, 5));
        uninvoicedCount = uninvoicedRes.value.summary.totalOrdersCount || uninvoicedRes.value.records.length;
      }
      if (billingRes.status === 'fulfilled' && billingRes.value.success) {
        setBillingSummary(billingRes.value.summary);
        setRecentDossiers(billingRes.value.dossiers.slice(0, 5));
      }
      if (wipOutflowRes.status === 'fulfilled' && wipOutflowRes.value.success) {
        setWipOutflowSummary(wipOutflowRes.value.summary);
      }
      if (timesheetsRes.status === 'fulfilled' && timesheetsRes.value.success) {
        setTimesheetSummary(timesheetsRes.value.summary);
        timesheetCount = timesheetsRes.value.summary.totalMissingDays || 8;
      }
      if (mouldsRes.status === 'fulfilled' && mouldsRes.value.success) {
        setMouldWeightSummary(mouldsRes.value.summary);
        const anom = mouldsRes.value.records.filter((r: any) => r.isAnomaly || r.weightNet === 0 || r.weightGross === 0);
        setMouldAnomalies(anom.slice(0, 2));
        mouldsCount = anom.length || mouldsRes.value.summary.anomaliesCount || 2;
      }

      onUpdateBadges?.({
        uninvoicedOrdersCount: uninvoicedCount,
        timesheetAnomaliesCount: timesheetCount,
        mouldAnomaliesCount: mouldsCount
      });

    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAllDashboardData(false);
  }, [credentials, isDemo]);

  const formatEuros = (val: number | undefined | null, digits: number = 2) => {
    if (val === undefined || val === null || isNaN(val)) return '0,00 €';
    return new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    }).format(val);
  };

  const todayFormatted = new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(new Date());

  const dateStr = todayFormatted.charAt(0).toUpperCase() + todayFormatted.slice(1);
  const months = ['Septembre 2026', 'Août 2026', 'Juillet 2026'];

  const complianceRate = timesheetSummary?.overallComplianceRate ?? 92;
  const missingDays = timesheetSummary?.totalMissingDays ?? 8;
  const mouldsAnomalyCount = mouldWeightSummary?.anomaliesCount || mouldAnomalies.length || 2;

  return (
    <div className="space-y-4">

      {/* COMPACT WELCOME & MONTH SEGMENTED BAR */}
      <div className="bg-panel border border-line rounded-card px-[18px] py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok">
              <span className="w-1.5 h-1.5 rounded-full bg-ok" />
              <span>Cockpit Odoo Live</span>
            </span>
            <span className="text-[11.5px] font-medium text-mut">{dateStr}</span>
          </div>
          <p className="text-[14px] font-bold text-ink truncate">
            Bonjour {userName || 'Nicolas Hubert (Ecomi)'}
          </p>
          <p className="text-[11.5px] font-medium text-mut mt-0.5">
            Consolidation en temps réel des affaires, encours d&apos;achats, pointages et conformité logistique.
          </p>
        </div>

        {/* Segmented Control */}
        <div className="inline-flex items-center p-0.5 bg-wbg border border-line rounded-ctl self-start lg:self-center shrink-0">
          {months.map((m) => {
            const isActive = selectedMonth === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setSelectedMonth(m)}
                className={`px-3 py-1 rounded-[5px] text-[11.5px] font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-ink text-panel'
                    : 'text-mut hover:text-ink'
                }`}
              >
                {m}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 NEUTRAL KPI CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">

        {/* CARD 1: VENTES FACTURÉES */}
        <div
          onClick={() => onNavigate('billing')}
          className="bg-panel border border-line rounded-card px-[18px] py-4 hover:border-ink/40 transition-colors cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4" strokeWidth={1.9} />
                </div>
                <span className="text-[12px] font-semibold text-mut truncate">
                  Ventes Facturées
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-ok" />
                <span>+13.2%</span>
              </span>
            </div>

            <div className="mt-3 text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none">
              {billingSummary ? formatEuros(billingSummary.totalSalesUntaxed, 2) : '1 131 362,71 €'}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-line flex items-center justify-between gap-2 text-[11.5px] font-medium text-mut">
            <span>{billingSummary?.totalDossiersCount || 184} factures clients (Consolidé)</span>
            <span className="font-bold text-ok">
              +{billingSummary ? formatEuros(billingSummary.totalNetMarginUntaxed, 0) : '149 105 €'}
            </span>
          </div>
        </div>

        {/* CARD 2: ENCOURS ACHATS */}
        <div
          onClick={() => onNavigate('wip-outflow')}
          className="bg-panel border border-line rounded-card px-[18px] py-4 hover:border-ink/40 transition-colors cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                  <ShoppingCart className="w-4 h-4" strokeWidth={1.9} />
                </div>
                <span className="text-[12px] font-semibold text-mut truncate">
                  Encours Achats
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut shrink-0">
                {selectedMonth.split(' ')[0]}
              </span>
            </div>

            <div className="mt-3 text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none">
              {wipOutflowSummary ? formatEuros(wipOutflowSummary.totalPurchasesOutflowUntaxed, 2) : '21 273,07 €'}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-line flex items-center justify-between gap-2 text-[11.5px] font-medium text-mut">
            <span>Coût d&apos;achat débouclé ({wipOutflowSummary?.totalInvoicesCount || 39} pièces)</span>
            <span className="font-bold text-ink">
              Marge Brute : {wipOutflowSummary?.overallMarginRate || '83.9'}%
            </span>
          </div>
        </div>

        {/* CARD 3: AFFAIRES À FACTURER */}
        <div
          onClick={() => onNavigate('report')}
          className="bg-panel border border-line rounded-card px-[18px] py-4 hover:border-ink/40 transition-colors cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-4 h-4" strokeWidth={1.9} />
                </div>
                <span className="text-[12px] font-semibold text-mut truncate">
                  Affaires à Facturer
                </span>
              </div>
              <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut shrink-0">
                {uninvoicedSummary?.totalOrdersCount || 82} Affaires
              </span>
            </div>

            <div className="mt-3 text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none">
              {uninvoicedSummary ? formatEuros(uninvoicedSummary.totalSalesUntaxed, 0) : '514 323 €'}
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-line flex items-center justify-between gap-2 text-[11.5px] font-medium text-mut">
            <span>
              {uninvoicedSummary ? `${Number(uninvoicedSummary.totalTimesheetHours).toFixed(1)}h` : '3 018.9h'} prestées rattachées
            </span>
            <span className="font-bold text-ink">
              Valo heures : {uninvoicedSummary ? `${(uninvoicedSummary.totalValuation77_76 / 1000).toFixed(1)}k €` : '234.7k €'}
            </span>
          </div>
        </div>

        {/* CARD 4: POINTAGES RH */}
        <div
          onClick={() => onNavigate('timesheets')}
          className="bg-panel border border-line rounded-card px-[18px] py-4 hover:border-ink/40 transition-colors cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" strokeWidth={1.9} />
                </div>
                <span className="text-[12px] font-semibold text-mut truncate">
                  Pointages RH
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold shrink-0 ${
                  missingDays > 0 ? 'bg-kobg text-ko' : 'bg-okbg text-ok'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${missingDays > 0 ? 'bg-ko' : 'bg-ok'}`} />
                <span>{missingDays} à vérifier</span>
              </span>
            </div>

            <div className="mt-3 text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none">
              {complianceRate}%
            </div>
          </div>

          <div className="mt-3 pt-2.5 border-t border-line space-y-1.5">
            <div className="flex items-center justify-between text-[11.5px] font-medium text-mut">
              <span>Taux de conformité matricielle</span>
              <span className="font-bold text-ink">8/10</span>
            </div>
            <div className="w-full h-[5px] rounded-[3px] bg-wbg overflow-hidden">
              <div
                className="h-full bg-acc transition-all duration-300"
                style={{ width: `${Math.min(100, Math.max(0, complianceRate))}%` }}
              />
            </div>
          </div>
        </div>

      </div>

      {/* TWO-COLUMN SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">

        {/* LEFT COLUMN: SYNTHÈSE DES AFFAIRES À FACTURER (8 COLS) */}
        <div className="lg:col-span-8 bg-panel border border-line rounded-card overflow-hidden">

          <div className="px-[18px] py-3.5 border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-bold text-ink">
                Synthèse des Affaires à Facturer
              </h2>
              <p className="text-[11.5px] font-medium text-mut mt-0.5">
                Commandes de vente non soldées et valorisation des encours
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('report')}
              className="px-3 py-1.5 rounded-ctl text-[12px] font-semibold bg-panel hover:bg-hov border border-line text-ink transition-colors cursor-pointer self-start sm:self-center"
            >
              Voir tout ({uninvoicedSummary?.totalOrdersCount || 82})
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-hov border-b border-line text-[10.5px] font-bold text-mut uppercase tracking-[0.06em]">
                  <th className="px-[18px] py-2.5">Référence & Client</th>
                  <th className="px-[18px] py-2.5 text-right">Vente HT</th>
                  <th className="px-[18px] py-2.5 text-right">Heures</th>
                  <th className="px-[18px] py-2.5 text-right">Valo 77.76€</th>
                  <th className="px-[18px] py-2.5 text-right">Statut</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {uninvoicedOrders.length === 0 ? (
                  [
                    { ref: 'FMF269999', client: 'ECOMI - BE01', sales: 0, hours: 3, valo: 233.28 },
                    { ref: 'FMF261105', client: 'Feronyl SA', sales: 0, hours: 0, valo: 0.00 },
                    { ref: 'FMF261104', client: 'Feronyl SA', sales: 350.00, hours: 5, valo: 388.80 },
                    { ref: 'FMF261102', client: 'NUTRIPACK OUEST - FR15', sales: 0, hours: 2, valo: 155.52 },
                    { ref: 'FMF261101', client: 'DELTA PLASTICS SA', sales: 0, hours: 15, valo: 1166.40 }
                  ].map((row) => (
                    <tr
                      key={row.ref}
                      onClick={() => onNavigate('report')}
                      className="hover:bg-hov transition-colors cursor-pointer"
                    >
                      <td className="px-[18px] py-[11px]">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[13px] font-bold text-ink">{row.ref}</span>
                          <ExternalLink className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                        </div>
                        <div className="text-[11px] font-medium text-mut">{row.client}</div>
                      </td>
                      <td className="px-[18px] py-[11px] text-right text-[13px] font-bold text-ink">
                        {formatEuros(row.sales)}
                      </td>
                      <td className="px-[18px] py-[11px] text-right text-[12.5px] font-medium text-mut">
                        {row.hours} h
                      </td>
                      <td className="px-[18px] py-[11px] text-right text-[13px] font-bold text-ink">
                        {formatEuros(row.valo)}
                      </td>
                      <td className="px-[18px] py-[11px] text-right">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                          <span className="w-1.5 h-1.5 rounded-full bg-mut" />
                          <span>À facturer</span>
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  uninvoicedOrders.map((r) => {
                    const clientName = Array.isArray(r.partner_id) ? r.partner_id[1] : (r.clientDisplay || 'Client');
                    const hours = Number(r.totalHours) || 0;
                    const valo = r.valuation77_76 || (hours * 77.76);
                    return (
                      <tr
                        key={r.id}
                        onClick={() => onNavigate('report')}
                        className="hover:bg-hov transition-colors cursor-pointer"
                      >
                        <td className="px-[18px] py-[11px]">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[13px] font-bold text-ink">{r.name}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                          </div>
                          <div className="text-[11px] font-medium text-mut truncate max-w-[220px]" title={clientName}>
                            {clientName}
                          </div>
                        </td>
                        <td className="px-[18px] py-[11px] text-right text-[13px] font-bold text-ink">
                          {formatEuros(r.amount_untaxed)}
                        </td>
                        <td className="px-[18px] py-[11px] text-right text-[12.5px] font-medium text-mut">
                          {Math.round(hours)} h
                        </td>
                        <td className="px-[18px] py-[11px] text-right text-[13px] font-bold text-ink">
                          {formatEuros(valo)}
                        </td>
                        <td className="px-[18px] py-[11px] text-right">
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                            <span className="w-1.5 h-1.5 rounded-full bg-mut" />
                            <span>À facturer</span>
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

        </div>

        {/* RIGHT COLUMN: CONTRÔLE MOULES NEUFS & ACCÈS DIRECTS (4 COLS) */}
        <div className="lg:col-span-4 space-y-4">

          {/* Panel: Contrôle Moules Neufs */}
          <div className="bg-panel border border-line rounded-card overflow-hidden">

            <div className="px-[18px] py-3.5 border-b border-line flex items-center justify-between gap-2">
              <h3 className="text-[14px] font-bold text-ink">
                Contrôle Moules Neufs
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold ${
                  mouldsAnomalyCount > 0 ? 'bg-kobg text-ko' : 'bg-okbg text-ok'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${mouldsAnomalyCount > 0 ? 'bg-ko' : 'bg-ok'}`} />
                <span>{mouldsAnomalyCount} Anomalies</span>
              </span>
            </div>

            <div className="px-[18px] py-4 space-y-3">
              <p className="text-[12px] font-medium text-mut">
                Moules neufs nécessitant la saisie du poids logistique en usine.
              </p>

              {/* List of anomalies */}
              <div className="space-y-2">
                {mouldAnomalies.length > 0 ? (
                  mouldAnomalies.map((anom, idx) => (
                    <div
                      key={idx}
                      onClick={() => onNavigate('moulds')}
                      className="p-2.5 rounded-ctl bg-hov border border-line hover:border-ko transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-bold text-ko">
                          {anom.orderName || 'FMF261027'}
                        </p>
                        <p className="text-[11px] font-medium text-mut truncate">
                          {anom.productName || 'CP1120 - Canolones X6 1 Em...'}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-kobg text-ko shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-ko" />
                        <span>0 kg</span>
                      </span>
                    </div>
                  ))
                ) : (
                  <>
                    <div
                      onClick={() => onNavigate('moulds')}
                      className="p-2.5 rounded-ctl bg-hov border border-line hover:border-ko transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-bold text-ko">FMF261027</p>
                        <p className="text-[11px] font-medium text-mut truncate">
                          CP1120 - Canolones X6 1 Em...
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-kobg text-ko shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-ko" />
                        <span>0 kg</span>
                      </span>
                    </div>

                    <div
                      onClick={() => onNavigate('moulds')}
                      className="p-2.5 rounded-ctl bg-hov border border-line hover:border-ko transition-colors cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-bold text-ko">FMF260921</p>
                        <p className="text-[11px] font-medium text-mut truncate">
                          CP 1118 GL14H58
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-kobg text-ko shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-ko" />
                        <span>0 kg</span>
                      </span>
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => onNavigate('moulds')}
                className="w-full py-2 px-3 rounded-ctl bg-panel hover:bg-hov border border-line text-[12px] font-semibold text-ink transition-colors cursor-pointer"
              >
                Vérifier la conformité logistique
              </button>
            </div>
          </div>

          {/* Panel: Accès Directs Modules (2x2 Grid) */}
          <div className="bg-panel border border-line rounded-card overflow-hidden">
            <div className="px-[18px] py-3.5 border-b border-line">
              <h3 className="text-[14px] font-bold text-ink">
                Accès Directs Modules
              </h3>
            </div>

            <div className="px-[18px] py-4 grid grid-cols-2 gap-2.5">

              <button
                type="button"
                onClick={() => onNavigate('billing')}
                className="p-3 rounded-ctl border border-line bg-hov hover:border-ink/40 text-left transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center mb-2">
                  <BarChart3 className="w-4 h-4" strokeWidth={1.9} />
                </div>
                <p className="text-[12.5px] font-bold text-ink">
                  Bilan Factures
                </p>
                <p className="text-[11px] font-medium text-mut">
                  Mensuel HT
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('wip-outflow')}
                className="p-3 rounded-ctl border border-line bg-hov hover:border-ink/40 text-left transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center mb-2">
                  <ShoppingCart className="w-4 h-4" strokeWidth={1.9} />
                </div>
                <p className="text-[12.5px] font-bold text-ink">
                  Encours
                </p>
                <p className="text-[11px] font-medium text-mut">
                  Achats clients
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('timesheets')}
                className="p-3 rounded-ctl border border-line bg-hov hover:border-ink/40 text-left transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center mb-2">
                  <Clock className="w-4 h-4" strokeWidth={1.9} />
                </div>
                <p className="text-[12.5px] font-bold text-ink">
                  Pointages RH
                </p>
                <p className="text-[11px] font-medium text-mut">
                  Audits heures
                </p>
              </button>

              <button
                type="button"
                onClick={() => onNavigate('moulds')}
                className="p-3 rounded-ctl border border-line bg-hov hover:border-ink/40 text-left transition-colors cursor-pointer"
              >
                <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center mb-2">
                  <Scale className="w-4 h-4" strokeWidth={1.9} />
                </div>
                <p className="text-[12.5px] font-bold text-ink">
                  Poids Moules
                </p>
                <p className="text-[11px] font-medium text-mut">
                  Logistique
                </p>
              </button>

            </div>
          </div>

        </div>

      </div>

      {/* AUGMENTATION DE L'ENCOURS SECTION */}
      <div>
        <WipPurchasesInflowWidget
          credentials={credentials}
          isDemo={isDemo}
          variant="card"
          className="bg-panel"
        />
      </div>

    </div>
  );
};
