import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FileSpreadsheet,
  RefreshCw,
  Download,
  Filter,
  Search,
  ChevronUp,
  ChevronDown,
  Layers,
  DollarSign,
  Clock,
  Receipt,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Sparkles,
  Info,
  Calendar,
  FileDown,
  Printer,
  Eye,
  ShoppingBag
} from 'lucide-react';
import { UninvoicedOrderReportItem, OdooConnectionCredentials } from '../../types/odoo';
import { odooClient } from '../../services/odooClient';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { exportToCSV, exportToJSON, exportStyledReportToExcel } from '../../utils/exportUtils';
import { ReportOrderDrilldownModal } from './ReportOrderDrilldownModal';

interface UninvoicedOrdersReportProps {
  credentials: OdooConnectionCredentials | null;
  isDemo: boolean;
}

type SortField = 'clientDisplay' | 'amount_untaxed' | 'totalHours' | 'valuation77_76' | 'valuation90' | 'totalPurchases' | 'purchaseOrdersPending' | 'grossMargin' | 'marginRate' | 'date_order';

export const UninvoicedOrdersReport: React.FC<UninvoicedOrdersReportProps> = ({
  credentials,
  isDemo
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [records, setRecords] = useState<UninvoicedOrderReportItem[]>([]);
  const [summary, setSummary] = useState({
    totalOrdersCount: 0,
    totalSalesUntaxed: 0,
    totalTimesheetHours: 0,
    totalPurchasesInvoiced: 0,
    totalPurchaseOrdersPending: 0,
    totalGrossMargin: 0,
    averageMarginRate: 0,
    totalValuation77_76: 0,
    totalValuation90: 0
  });
  const [executionTimeMs, setExecutionTimeMs] = useState<number>(0);
  const [fromCache, setFromCache] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('clientDisplay');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [minMarginFilter, setMinMarginFilter] = useState<number | ''>('');

  // Retroactive Frozen Date Filter state (As of Date)
  const [asOfDate, setAsOfDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [appliedAsOfDate, setAppliedAsOfDate] = useState<string | null>(null);
  const [isExportingFrozen, setIsExportingFrozen] = useState<boolean>(false);

  // Selected Order for Drilldown
  const [selectedOrder, setSelectedOrder] = useState<UninvoicedOrderReportItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [showAlgoInfo, setShowAlgoInfo] = useState<boolean>(false);

  // Load Report Data
  const loadReport = async (forceRefresh: boolean = false, dateToQuery?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const activeDate = dateToQuery !== undefined ? dateToQuery : appliedAsOfDate;
      const res = await odooClient.getUninvoicedOrdersReport({
        forceRefresh,
        credentials: credentials || undefined,
        isDemo,
        asOfDate: activeDate || undefined
      });

      if (res.success) {
        setRecords(res.records);
        setSummary({
          ...res.summary,
          totalPurchaseOrdersPending: res.summary.totalPurchaseOrdersPending ?? res.records.reduce((sum, r) => sum + (r.purchaseOrdersPending || 0), 0),
          totalValuation77_76: res.summary.totalValuation77_76 ?? Math.round((res.summary.totalTimesheetHours || 0) * 77.76 * 100) / 100,
          totalValuation90: res.summary.totalValuation90 ?? Math.round((res.summary.totalTimesheetHours || 0) * 90 * 100) / 100
        });
        setExecutionTimeMs(res.executionTimeMs || 0);
        setFromCache(!!res.fromCache);
      } else {
        setError(res.error || 'Erreur lors de la génération du rapport.');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur inattendue.');
    } finally {
      setLoading(false);
    }
  };

  const isInitialMount = useRef(true);

  useEffect(() => {
    if (isInitialMount.current) {
      isInitialMount.current = false;
      loadReport(true, appliedAsOfDate);
    } else {
      loadReport(false, appliedAsOfDate);
    }
  }, [credentials, isDemo]);

  // Apply as-of-date to the live table view
  const handleApplyDateFilter = () => {
    if (asOfDate) {
      setAppliedAsOfDate(asOfDate);
      loadReport(false, asOfDate);
    }
  };

  // Reset to live / all-time view
  const handleResetDateFilter = () => {
    setAppliedAsOfDate(null);
    loadReport(false, null);
  };

  // Filtered and Sorted Records
  const filteredRecords = useMemo(() => {
    return records
      .filter((item) => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        const clientMatch = item.clientDisplay?.toLowerCase().includes(q);
        const nameMatch = item.name?.toLowerCase().includes(q);
        const partnerName = Array.isArray(item.partner_id) ? item.partner_id[1].toLowerCase() : '';
        return clientMatch || nameMatch || partnerName.includes(q);
      })
      .filter((item) => {
        if (minMarginFilter === '') return true;
        return item.marginRate >= Number(minMarginFilter);
      })
      .sort((a, b) => {
        if (sortField === 'clientDisplay' || sortField === 'name') {
          const refA = a.name || a.clientDisplay || '';
          const refB = b.name || b.clientDisplay || '';
          const cmp = refA.localeCompare(refB, undefined, { numeric: true, sensitivity: 'base' });
          return sortAsc ? cmp : -cmp;
        }

        const valA: any = a[sortField];
        const valB: any = b[sortField];

        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortAsc ? valA - valB : valB - valA;
        }

        if (typeof valA === 'string' && typeof valB === 'string') {
          return sortAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }

        return 0;
      });
  }, [records, searchQuery, sortField, sortAsc, minMarginFilter]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const handleOpenDrilldown = (order: UninvoicedOrderReportItem) => {
    setSelectedOrder(order);
    setIsModalOpen(true);
  };

  // Export handlers
  const handleExportCSV = () => {
    const exportData = filteredRecords.map((r) => {
      const clientName = Array.isArray(r.partner_id) ? r.partner_id[1] : (r.partner_id || r.clientDisplay || '');
      const hours = Number(r.totalHours) || 0;
      const sales = Number(r.amount_untaxed) || 0;
      const valoCost = r.valuation77_76 !== undefined ? Number(r.valuation77_76) : Math.round(hours * 77.76 * 100) / 100;
      const valoSell = r.valuation90 !== undefined ? Number(r.valuation90) : Math.round(hours * 90.00 * 100) / 100;
      const vendorBillsVal = r.vendorBillsTotal ?? (r.vendorBills || []).reduce((sum, b) => sum + (Number(b.price_subtotal) || Number(b.debit) || 0), 0);
      const manualCostsVal = r.manualAnalyticCostsTotal ?? (r.manualAnalyticLines || []).reduce((sum, m) => sum + (Number(m.amount) || 0), 0);
      const totalCosts = Math.round((valoSell + vendorBillsVal + manualCostsVal) * 100) / 100;
      const bdcVal = r.purchaseOrdersPending ?? 0;
      const rentabilite = Math.round((sales - totalCosts) * 100) / 100;

      return {
        'Projet': r.name,
        'Client': clientName,
        'Ventes à facturer (€)': sales,
        'Heures': hours,
        'Valorisation (77,76€/h)': valoCost,
        'Valorisation (90€/h)': valoSell,
        'Factures fournisseur (€)': vendorBillsVal,
        'Écritures directes / Pragma (€)': manualCostsVal,
        'TOTAL (heures à 90€ + factures + pragma)': totalCosts,
        'BDC (Commandé mais pas facturé)': bdcVal !== 0 ? bdcVal : 0,
        'Rentabilité du projet (€)': rentabilite
      };
    });
    const dateSuffix = appliedAsOfDate || new Date().toISOString().slice(0, 10);
    exportToCSV(exportData, undefined, undefined, `Rapport_Projets_${dateSuffix}.csv`);
  };

  const handleExportExcel = () => {
    const dateSuffix = appliedAsOfDate || new Date().toISOString().slice(0, 10);
    exportStyledReportToExcel({
      records: filteredRecords,
      asOfDate: appliedAsOfDate,
      hourlyCostRate: 77.76,
      hourlySellingRate: 90.00,
      filename: `Rapport_Projets_${dateSuffix}.xlsx`
    });
  };

  // Dedicated Retroactive Export Handler
  const handleExportFrozenExcel = async () => {
    if (!asOfDate) return;
    setIsExportingFrozen(true);
    try {
      let targetRecords: UninvoicedOrderReportItem[] = [];

      if (appliedAsOfDate === asOfDate && filteredRecords.length > 0) {
        targetRecords = filteredRecords;
      } else {
        const res = await odooClient.getUninvoicedOrdersReport({
          forceRefresh: false,
          credentials: credentials || undefined,
          isDemo,
          asOfDate
        });
        targetRecords = res.records || [];
      }

      if (targetRecords.length === 0) {
        alert(`Aucune affaire à facturer trouvée à la date du ${asOfDate}.`);
        return;
      }

      exportStyledReportToExcel({
        records: targetRecords,
        asOfDate,
        hourlyCostRate: 77.76,
        hourlySellingRate: 90.00,
        filename: `Rapport_Projets_Fige_${asOfDate}.xlsx`
      });
    } catch (err: any) {
      console.error('Error generating frozen Excel export:', err);
      alert(`Erreur lors de l'export du bilan figé : ${err.message || 'Erreur inconnue'}`);
    } finally {
      setIsExportingFrozen(false);
    }
  };

  // Keep reference to JSON export utility import if used externally
  void exportToJSON;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div id="uninvoiced-orders-report-view" className="space-y-4">

      {/* Header & Global Toolbar */}
      <div className="bg-panel border border-line rounded-card px-[18px] py-[14px] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[14px] font-bold text-ink">
                Affaires à Facturer
              </h2>
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-[5px] bg-wbg text-mut">
                Rapport Odoo
              </span>
              {appliedAsOfDate && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-bold rounded-[5px] bg-wbg text-ink">
                  <Calendar className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                  <span>Figé au {formatDate(appliedAsOfDate)}</span>
                </span>
              )}
            </div>
            <p className="text-[12px] font-medium text-mut mt-0.5">
              Consolidation automatisée des Ventes, Feuilles de temps et Achats fournisseurs rattachés
            </p>
          </div>
        </div>

        {/* Global Toolbar Controls */}
        <div className="flex items-center flex-wrap gap-2">
          {fromCache && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-[5px] text-[11px] font-semibold bg-wbg text-mut">
              Cache actif ({executionTimeMs}ms)
            </span>
          )}

          <button
            onClick={() => loadReport(true, appliedAsOfDate)}
            disabled={loading}
            className="px-3 py-1.5 text-[12px] font-semibold rounded-ctl border border-line bg-panel hover:bg-hov text-ink transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Rafraîchir les requêtes vers l'API Odoo"
          >
            <RefreshCw className={`w-4 h-4 text-mut ${loading ? 'animate-spin' : ''}`} strokeWidth={1.9} />
            <span>Actualiser</span>
          </button>

          {/* Bouton Info Algorithme de Calcul */}
          <div
            className="relative"
            onMouseEnter={() => setShowAlgoInfo(true)}
            onMouseLeave={() => setShowAlgoInfo(false)}
          >
            <button
              type="button"
              onClick={() => setShowAlgoInfo(!showAlgoInfo)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-ctl border border-line bg-panel text-[12px] font-semibold text-ink hover:bg-hov transition-colors cursor-pointer"
              title="Survolez ou cliquez pour afficher l'algorithme de calcul"
            >
              <Info className="w-4 h-4 text-mut" strokeWidth={1.9} />
              <span>Algorithme de calcul</span>
            </button>

            {showAlgoInfo && (
              <div
                className="absolute right-0 top-full mt-1.5 z-50 w-[330px] sm:w-[460px] p-4 rounded-card bg-ink text-panel border border-line space-y-2.5 pointer-events-auto"
                onMouseEnter={() => setShowAlgoInfo(true)}
                onMouseLeave={() => setShowAlgoInfo(false)}
              >
                <div className="flex items-center justify-between border-b border-panel/20 pb-2">
                  <div className="flex items-center gap-2 font-bold text-[12px]">
                    <Sparkles className="w-4 h-4" strokeWidth={1.9} />
                    <span>Méthodologie &amp; Algorithme de calcul multi-modèles</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAlgoInfo(false)}
                    className="opacity-70 hover:opacity-100 text-[12px] cursor-pointer p-0.5"
                  >
                    ✕
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 text-[11.5px] leading-relaxed">
                  <div className="p-2.5 rounded-ctl bg-panel/10 border border-panel/15">
                    <span className="font-bold block mb-0.5">1. Filtrage Ventes (sale.order)</span>
                    <p className="opacity-85">
                      Commandes confirmées (<code>state = 'sale'</code>) et en attente de facturation (<code>invoice_status = 'to invoice'</code>).
                    </p>
                  </div>

                  <div className="p-2.5 rounded-ctl bg-panel/10 border border-panel/15">
                    <span className="font-bold block mb-0.5">2. Heures Prestées (account.analytic.line)</span>
                    <p className="opacity-85">
                      Extraction des feuilles de temps (<code>unit_amount</code>) et double valorisation interne (77,76 €/h) et vente (90,00 €/h).
                    </p>
                  </div>

                  <div className="p-2.5 rounded-ctl bg-panel/10 border border-panel/15">
                    <span className="font-bold block mb-0.5">3. Achats &amp; Écritures Analytiques</span>
                    <p className="opacity-85">
                      Factures fournisseurs (<code>account.move.line</code>) + Écritures directes / Pragma (<code>account.analytic.line</code>) et BDC engagés non facturés.
                    </p>
                  </div>

                  <div className="p-2.5 rounded-ctl bg-panel/10 border border-panel/15">
                    <span className="font-bold block mb-0.5">4. Marge Brute Réelle &amp; Taux</span>
                    <p className="opacity-85">
                      Montant Vente HT déduit du coût de revient réel (Achats HT + Heures valorisées), avec ratio de rentabilité en direct.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Export Buttons */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleExportExcel}
              disabled={filteredRecords.length === 0}
              className="px-3.5 py-1.5 text-[12px] font-bold rounded-ctl bg-acc text-accink hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <FileDown className="w-4 h-4" strokeWidth={1.9} />
              <span>Excel (.xlsx)</span>
            </button>

            <button
              onClick={handleExportCSV}
              disabled={filteredRecords.length === 0}
              className="px-3 py-1.5 text-[12px] font-semibold rounded-ctl border border-line bg-panel hover:bg-hov text-ink transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-mut" strokeWidth={1.9} />
              <span>CSV</span>
            </button>

            <button
              onClick={handlePrint}
              className="p-1.5 rounded-ctl border border-line bg-panel hover:bg-hov text-ink transition-colors cursor-pointer"
              title="Imprimer le rapport"
            >
              <Printer className="w-4 h-4 text-mut" strokeWidth={1.9} />
            </button>
          </div>
        </div>
      </div>

      {/* DatePicker & Frozen Bilan Export Control Section */}
      <div className="px-[18px] py-[14px] rounded-card bg-panel border border-line flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center flex-wrap gap-2.5 w-full md:w-auto">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-ink">
            <Calendar className="w-4 h-4 text-mut" strokeWidth={1.9} />
            <span>Bilan à la date du :</span>
          </div>

          <input
            type="date"
            value={asOfDate}
            onChange={(e) => setAsOfDate(e.target.value)}
            className="px-3 py-1.5 rounded-ctl bg-app border border-line text-[12px] font-semibold text-ink focus:outline-none focus:border-ink cursor-pointer"
          />

          <button
            onClick={handleApplyDateFilter}
            disabled={loading || appliedAsOfDate === asOfDate}
            className={`px-3 py-1.5 text-[12px] font-semibold rounded-ctl transition-colors cursor-pointer disabled:opacity-50 ${
              appliedAsOfDate === asOfDate
                ? 'bg-ink text-panel font-bold'
                : 'bg-panel hover:bg-hov text-ink border border-line'
            }`}
            title="Appliquer cette date à l'ensemble du tableau et des KPI"
          >
            {appliedAsOfDate === asOfDate ? 'Date active' : 'Visualiser à cette date'}
          </button>

          {appliedAsOfDate && (
            <button
              onClick={handleResetDateFilter}
              disabled={loading}
              className="px-2.5 py-1.5 text-[12px] font-semibold rounded-ctl text-ko hover:bg-kobg transition-colors cursor-pointer"
              title="Revenir au bilan en direct (toutes dates confondues)"
            >
              Réinitialiser (Temps Réel)
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <button
            onClick={handleExportFrozenExcel}
            disabled={isExportingFrozen || !asOfDate}
            className="w-full sm:w-auto px-3.5 py-1.5 text-[12px] font-bold rounded-ctl bg-panel border border-line hover:bg-hov text-ink transition-colors inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            title={`Générer et télécharger le fichier Excel figé au ${asOfDate}`}
          >
            {isExportingFrozen ? (
              <RefreshCw className="w-4 h-4 animate-spin text-mut" strokeWidth={1.9} />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-mut" strokeWidth={1.9} />
            )}
            <span>Exporter le Bilan Figé (Excel)</span>
          </button>
        </div>
      </div>

      {/* Active Frozen Date Banner */}
      {appliedAsOfDate && (
        <div className="px-[18px] py-3 rounded-card bg-panel border border-line text-ink text-[12px] flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <Calendar className="w-4 h-4 text-mut shrink-0" strokeWidth={1.9} />
            <span>
              <strong>Bilan figé au {formatDate(appliedAsOfDate)}</strong> — Seules les commandes créées/confirmées &le; {formatDate(appliedAsOfDate)}, les feuilles de temps &le; {formatDate(appliedAsOfDate)} et les factures fournisseurs comptabilisées &le; {formatDate(appliedAsOfDate)} sont prises en compte.
            </span>
          </div>
          <button
            onClick={handleResetDateFilter}
            className="px-2.5 py-1 text-[11.5px] font-bold rounded-ctl bg-ink text-panel cursor-pointer hover:opacity-90"
          >
            Revenir au Temps Réel
          </button>
        </div>
      )}

      {/* KPI Metrics Dashboard Cards (all neutral bg-panel) */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {/* Metric 1 */}
        <div className="px-4 py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">Affaires</span>
          </div>
          <div className="text-[24px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-3">
            {summary.totalOrdersCount}
          </div>
          <div className="text-[11.5px] text-mut mt-2.5 font-medium flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-mut" />
            <span>À facturer</span>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="px-4 py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <DollarSign className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">Total Ventes</span>
          </div>
          <div className="text-[22px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-3 truncate" title={formatCurrency(summary.totalSalesUntaxed)}>
            {formatCurrency(summary.totalSalesUntaxed)}
          </div>
          <div className="text-[11.5px] text-mut mt-2.5 font-medium">
            Montant net HT
          </div>
        </div>

        {/* Metric 3 */}
        <div className="px-4 py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">Heures</span>
          </div>
          <div className="text-[24px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-3">
            {summary.totalTimesheetHours} h
          </div>
          <div className="text-[11.5px] text-mut mt-2.5 font-medium">
            Prestées
          </div>
        </div>

        {/* Metric 4 */}
        <div className="px-4 py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">Valo. 77,76 €</span>
          </div>
          <div className="text-[22px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-3 truncate" title={formatCurrency(summary.totalValuation77_76)}>
            {formatCurrency(summary.totalValuation77_76)}
          </div>
          <div className="text-[11.5px] text-mut mt-2.5 font-medium">
            {summary.totalTimesheetHours}h × 77,76 €
          </div>
        </div>

        {/* Metric 5 */}
        <div className="px-4 py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">Valo. 90,00 €</span>
          </div>
          <div className="text-[22px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-3 truncate" title={formatCurrency(summary.totalValuation90)}>
            {formatCurrency(summary.totalValuation90)}
          </div>
          <div className="text-[11.5px] text-mut mt-2.5 font-medium">
            {summary.totalTimesheetHours}h × 90,00 €
          </div>
        </div>

        {/* Metric 6 */}
        <div className="px-4 py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">Factures &amp; Pragma</span>
          </div>
          <div className="text-[22px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-3 truncate" title={formatCurrency(summary.totalPurchasesInvoiced)}>
            {formatCurrency(summary.totalPurchasesInvoiced)}
          </div>
          <div className="text-[11.5px] text-mut mt-2.5 font-medium">
            Comptabilisés
          </div>
        </div>

        {/* Metric 7 */}
        <div className="px-4 py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">BDC Engagés</span>
          </div>
          <div className="text-[22px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-3 truncate" title={formatCurrency(summary.totalPurchaseOrdersPending)}>
            {formatCurrency(summary.totalPurchaseOrdersPending)}
          </div>
          <div className="text-[11.5px] text-mut mt-2.5 font-medium">
            PO non facturés
          </div>
        </div>

        {/* Metric 8 */}
        <div className="px-4 py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              {summary.totalGrossMargin < 0 ? (
                <TrendingDown className="w-4 h-4" strokeWidth={1.9} />
              ) : (
                <TrendingUp className="w-4 h-4" strokeWidth={1.9} />
              )}
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">Marge Réelle</span>
          </div>
          <div className={`text-[22px] font-extrabold tracking-[-0.03em] leading-none mt-3 truncate ${
            summary.totalGrossMargin < 0 ? 'text-ko' : 'text-ok'
          }`} title={formatCurrency(summary.totalGrossMargin)}>
            {formatCurrency(summary.totalGrossMargin)}
          </div>
          <div className={`text-[11.5px] mt-2.5 font-bold ${
            summary.totalGrossMargin < 0 ? 'text-ko' : 'text-ok'
          }`}>
            Taux moyen : {summary.averageMarginRate}%
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="px-[18px] py-3 rounded-card bg-panel border border-line flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-mut" strokeWidth={1.9} />
          <input
            type="text"
            placeholder="Rechercher affaire, référence ou client..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 text-[12px] rounded-ctl bg-app border border-line text-ink placeholder-mut focus:outline-none focus:border-ink"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] text-mut hover:text-ink cursor-pointer"
            >
              ×
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <div className="flex items-center gap-1.5 text-[12px] text-mut">
            <Filter className="w-4 h-4" strokeWidth={1.9} />
            <span>Marge min :</span>
            <select
              value={minMarginFilter}
              onChange={(e) => setMinMarginFilter(e.target.value === '' ? '' : Number(e.target.value))}
              className="px-2.5 py-1.5 rounded-ctl bg-panel border border-line text-[12px] font-semibold text-ink focus:outline-none cursor-pointer"
            >
              <option value="">Toutes les marges</option>
              <option value="50">&gt; 50% de marge</option>
              <option value="70">&gt; 70% de marge</option>
              <option value="80">&gt; 80% de marge</option>
            </select>
          </div>

          <div className="text-[12px] text-mut font-medium pl-3 border-l border-line">
            <span className="font-bold text-ink">{filteredRecords.length}</span> affaire(s)
          </div>
        </div>
      </div>

      {/* Main Table */}
      <div className="rounded-card bg-panel border border-line overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-6 h-6 text-mut animate-spin" strokeWidth={1.9} />
            <p className="text-[12px] font-medium text-mut">
              Génération du rapport en cours... Interrogation des Ventes, Feuilles de temps et Factures fournisseurs...
            </p>
          </div>
        ) : error ? (
          <div className="p-12 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-ko mx-auto" strokeWidth={1.9} />
            <div className="text-[14px] font-bold text-ink">
              Impossible de générer le rapport
            </div>
            <p className="text-[12px] text-mut max-w-md mx-auto">{error}</p>
            <button
              onClick={() => loadReport(true)}
              className="px-3.5 py-1.5 text-[12px] font-bold rounded-ctl bg-acc text-accink hover:opacity-90 transition-opacity cursor-pointer"
            >
              Réessayer
            </button>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-16 text-center space-y-2">
            <Layers className="w-8 h-8 text-mut mx-auto" strokeWidth={1.9} />
            <div className="text-[14px] font-bold text-ink">
              Aucune affaire à facturer trouvée
            </div>
            <p className="text-[12px] text-mut">
              Toutes les commandes confirmées sont déjà facturées ou ne correspondent pas aux filtres actuels.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-hov text-mut text-[10.5px] font-bold uppercase tracking-[0.06em] border-b border-line select-none">
                <tr>
                  <th
                    onClick={() => handleSort('clientDisplay')}
                    className="px-[18px] py-[11px] cursor-pointer hover:text-ink transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>1. Référence &amp; Client</span>
                      {sortField === 'clientDisplay' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th
                    onClick={() => handleSort('amount_untaxed')}
                    className="px-[18px] py-[11px] text-right cursor-pointer hover:text-ink transition-colors"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>2. Montant Vente (€ HT)</span>
                      {sortField === 'amount_untaxed' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th
                    onClick={() => handleSort('totalHours')}
                    className="px-[18px] py-[11px] text-right cursor-pointer hover:text-ink transition-colors"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>3. Heures</span>
                      {sortField === 'totalHours' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th
                    onClick={() => handleSort('valuation77_76')}
                    className="px-[18px] py-[11px] text-right cursor-pointer hover:text-ink transition-colors"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>4. Valo. 77,76 €/h</span>
                      {sortField === 'valuation77_76' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th
                    onClick={() => handleSort('valuation90')}
                    className="px-[18px] py-[11px] text-right cursor-pointer hover:text-ink transition-colors"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>5. Valo. 90,00 €/h</span>
                      {sortField === 'valuation90' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th
                    onClick={() => handleSort('totalPurchases')}
                    className="px-[18px] py-[11px] text-right cursor-pointer hover:text-ink transition-colors"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>6. Factures &amp; Pragma</span>
                      {sortField === 'totalPurchases' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th
                    onClick={() => handleSort('purchaseOrdersPending')}
                    className="px-[18px] py-[11px] text-right cursor-pointer hover:text-ink transition-colors"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>7. BDC Engagés</span>
                      {sortField === 'purchaseOrdersPending' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th className="px-[18px] py-[11px] text-center">
                    <span>Statut</span>
                  </th>

                  <th
                    onClick={() => handleSort('grossMargin')}
                    className="px-[18px] py-[11px] text-right cursor-pointer hover:text-ink transition-colors"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>Marge Réelle</span>
                      {sortField === 'grossMargin' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th className="px-[18px] py-[11px] text-center">
                    <span>Actions</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line text-[13px]">
                {filteredRecords.map((item) => {
                  const partnerName = Array.isArray(item.partner_id) ? item.partner_id[1] : (item.partner_id || 'Client');
                  const analyticName = Array.isArray(item.analytic_account_id) ? item.analytic_account_id[1] : null;
                  const isNegative = item.grossMargin < 0;

                  return (
                    <tr
                      key={item.id}
                      onClick={() => handleOpenDrilldown(item)}
                      className="hover:bg-hov transition-colors cursor-pointer group"
                    >
                      {/* Column 1: Référence & Client */}
                      <td className="px-[18px] py-[11px]">
                        <div className="flex items-center gap-3">
                          <div className="w-7 h-7 rounded-ctl bg-wbg text-ink text-[11px] font-bold border border-line flex items-center justify-center shrink-0">
                            SO
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-ink text-[13px] truncate">
                              {item.name} — {partnerName}
                            </div>
                            <div className="text-[11px] text-mut mt-0.5 flex items-center gap-1.5">
                              <span>Date : {formatDate(item.date_order)}</span>
                              {analyticName && (
                                <>
                                  <span>·</span>
                                  <span className="truncate max-w-[180px]" title={analyticName}>
                                    Projet : {analyticName}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Column 2: Montant Vente (€ HT) */}
                      <td className="px-[18px] py-[11px] text-right">
                        <div className="font-bold text-ink">
                          {formatCurrency(item.amount_untaxed)}
                        </div>
                        <div className="text-[11px] text-mut mt-0.5">
                          TTC : {formatCurrency(item.amount_total)}
                        </div>
                      </td>

                      {/* Column 3: Total Heures Prestées */}
                      <td className="px-[18px] py-[11px] text-right">
                        <span className="inline-flex items-center font-bold text-ink px-2 py-0.5 rounded-[5px] bg-wbg text-[12px]">
                          {item.totalHours} h
                        </span>
                        <div className="text-[11px] text-mut mt-0.5">
                          {item.timesheets?.length || 0} entrée(s)
                        </div>
                      </td>

                      {/* Column 4: Valo. 77.76 €/h */}
                      <td className="px-[18px] py-[11px] text-right">
                        <span className="font-semibold text-ink">
                          {formatCurrency(item.valuation77_76)}
                        </span>
                        <div className="text-[11px] text-mut mt-0.5">
                          77,76 €/h
                        </div>
                      </td>

                      {/* Column 5: Valo. 90.00 €/h */}
                      <td className="px-[18px] py-[11px] text-right">
                        <span className="font-semibold text-ink">
                          {formatCurrency(item.valuation90)}
                        </span>
                        <div className="text-[11px] text-mut mt-0.5">
                          90,00 €/h
                        </div>
                      </td>

                      {/* Column 6: Factures & Pragma */}
                      <td className="px-[18px] py-[11px] text-right">
                        <span className="font-semibold text-ink">
                          {formatCurrency(item.totalPurchases)}
                        </span>
                        <div className="text-[11px] text-mut mt-0.5">
                          {item.vendorBills?.length || 0} fact.{item.manualAnalyticLines && item.manualAnalyticLines.length > 0 ? ` + ${item.manualAnalyticLines.length} dir.` : ''}
                        </div>
                      </td>

                      {/* Column 7: BDC Engagés */}
                      <td className="px-[18px] py-[11px] text-right">
                        <span className={`font-semibold ${
                          (item.purchaseOrdersPending || 0) > 0 ? 'text-ink' : 'text-mut'
                        }`}>
                          {formatCurrency(item.purchaseOrdersPending || 0)}
                        </span>
                        <div className="text-[11px] text-mut mt-0.5">
                          {item.purchaseOrderLines?.length || 0} ligne(s) BDC
                        </div>
                      </td>

                      {/* Column 8: Statut Facturation */}
                      <td className="px-[18px] py-[11px] text-center">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                          <span className="w-1.5 h-1.5 rounded-full bg-mut" />
                          <span>À facturer</span>
                        </span>
                      </td>

                      {/* Column 9: Marge Estimée */}
                      <td className="px-[18px] py-[11px] text-right">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] font-bold text-[12px] ${
                          isNegative ? 'text-ko bg-kobg' : 'text-ok bg-okbg'
                        }`}>
                          {formatCurrency(item.grossMargin)}
                        </span>
                        <div className={`text-[11px] font-semibold mt-0.5 ${
                          isNegative ? 'text-ko' : 'text-ok'
                        }`}>
                          {item.marginRate}%
                        </div>
                      </td>

                      {/* Column 10: Actions */}
                      <td className="px-[18px] py-[11px] text-center">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDrilldown(item);
                          }}
                          className="p-1.5 rounded-ctl border border-line bg-panel hover:bg-hov text-mut hover:text-ink transition-colors cursor-pointer"
                          title="Voir le détail des feuilles de temps, achats et BDC"
                        >
                          <Eye className="w-4 h-4" strokeWidth={1.9} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              {/* Table Footer Totals */}
              <tfoot className="bg-hov font-bold border-t border-line text-[13px]">
                <tr>
                  <td className="px-[18px] py-[11px] text-ink">
                    TOTAL ({filteredRecords.length} affaires)
                  </td>
                  <td className="px-[18px] py-[11px] text-right text-ink">
                    {formatCurrency(filteredRecords.reduce((s, r) => s + r.amount_untaxed, 0))}
                  </td>
                  <td className="px-[18px] py-[11px] text-right text-ink">
                    {Math.round(filteredRecords.reduce((s, r) => s + r.totalHours, 0) * 10) / 10} h
                  </td>
                  <td className="px-[18px] py-[11px] text-right text-ink">
                    {formatCurrency(filteredRecords.reduce((s, r) => s + (r.valuation77_76 || 0), 0))}
                  </td>
                  <td className="px-[18px] py-[11px] text-right text-ink">
                    {formatCurrency(filteredRecords.reduce((s, r) => s + (r.valuation90 || 0), 0))}
                  </td>
                  <td className="px-[18px] py-[11px] text-right text-ink">
                    {formatCurrency(filteredRecords.reduce((s, r) => s + r.totalPurchases, 0))}
                  </td>
                  <td className="px-[18px] py-[11px] text-right text-ink">
                    {formatCurrency(filteredRecords.reduce((s, r) => s + (r.purchaseOrdersPending || 0), 0))}
                  </td>
                  <td className="px-[18px] py-[11px] text-center text-mut">
                    —
                  </td>
                  <td className="px-[18px] py-[11px] text-right text-ok">
                    {formatCurrency(filteredRecords.reduce((s, r) => s + r.grossMargin, 0))}
                  </td>
                  <td className="px-[18px] py-[11px] text-center text-mut">
                    —
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Drilldown Modal */}
      <ReportOrderDrilldownModal
        order={selectedOrder}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedOrder(null);
        }}
      />

    </div>
  );
};
