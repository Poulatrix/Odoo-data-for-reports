import React, { useState, useEffect, useMemo } from 'react';
import {
  Receipt,
  FileSpreadsheet,
  Calendar,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  Search,
  PackageMinus,
  Sparkles,
  TrendingUp,
  ShoppingCart,
  X,
  Clock
} from 'lucide-react';
import {
  OdooConnectionCredentials,
  WipOutflowReportResponse
} from '../../types/odoo';
import { odooClient } from '../../services/odooClient';
import { exportWipPurchasesOutflowToExcel } from '../../utils/exportUtils';
import { WipPurchasesInflowWidget } from '../WipPurchasesInflow/WipPurchasesInflowWidget';

interface WipPurchasesOutflowViewProps {
  credentials: OdooConnectionCredentials | null;
  isDemo: boolean;
  onNavigateHome?: () => void;
}

export const WipPurchasesOutflowView: React.FC<WipPurchasesOutflowViewProps> = ({
  credentials,
  isDemo
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [data, setData] = useState<WipOutflowReportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Month selection state (defaults to '2026-09' or current available)
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('2026-09');

  // Search filter
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Expandable row state (Set of invoice IDs)
  const [expandedInvoiceIds, setExpandedInvoiceIds] = useState<Set<number>>(new Set());

  // Export state
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Load report data
  const loadData = async (forceRefresh: boolean = false, targetMonth?: string) => {
    setLoading(true);
    setError(null);
    try {
      const monthToLoad = targetMonth || selectedMonthKey;
      const res = await odooClient.getWipPurchasesOutflowReport({
        monthKey: monthToLoad,
        forceRefresh,
        credentials: credentials || undefined,
        isDemo
      });

      if (res.success) {
        setData(res);
        if (res.summary.selectedMonthKey && res.summary.selectedMonthKey !== selectedMonthKey) {
          setSelectedMonthKey(res.summary.selectedMonthKey);
        }
      } else {
        setError(res.error || 'Erreur lors du calcul des sorties d\'encours achats.');
      }
    } catch (err: any) {
      setError(err.message || 'Impossible de contacter le serveur Odoo.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(false, selectedMonthKey);
  }, [selectedMonthKey, isDemo]);

  // Toggle expanded row
  const toggleRow = (invoiceId: number) => {
    setExpandedInvoiceIds(prev => {
      const next = new Set(prev);
      if (next.has(invoiceId)) {
        next.delete(invoiceId);
      } else {
        next.add(invoiceId);
      }
      return next;
    });
  };

  // Expand or collapse all
  const toggleExpandAll = () => {
    if (!data?.records) return;
    if (expandedInvoiceIds.size === data.records.length) {
      setExpandedInvoiceIds(new Set());
    } else {
      setExpandedInvoiceIds(new Set(data.records.map(r => r.id)));
    }
  };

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

  // Règle métier stricte : exclusion formelle des références commençant par FV ou ODMEN
  const isExcludedPieceRef = (refStr: string | undefined | null): boolean => {
    if (!refStr) return false;
    const clean = String(refStr).trim().toUpperCase();
    return clean.startsWith('FV') || clean.startsWith('ODMEN') || /^(FV|ODMEN)[\/\-_ \d]/i.test(clean);
  };

  // Sanitized records : garantit qu'aucune pièce d'achat ne commence par FV ou ODMEN
  const sanitizedRecords = useMemo(() => {
    if (!data?.records) return [];
    return data.records.map(r => {
      const validPieces = (r.purchaseDetails || []).filter(p => !isExcludedPieceRef(p.reference));
      const attachedPurchasesUntaxed = Math.round(validPieces.reduce((sum, p) => sum + p.amountUntaxed, 0) * 100) / 100;
      const grossMarginUntaxed = Math.round((r.invoicedSalesUntaxed - attachedPurchasesUntaxed) * 100) / 100;
      const grossMarginRate = r.invoicedSalesUntaxed > 0 ? (grossMarginUntaxed / r.invoicedSalesUntaxed) * 100 : 0;
      return {
        ...r,
        purchaseDetails: validPieces,
        purchasesCount: validPieces.length,
        attachedPurchasesUntaxed,
        grossMarginUntaxed,
        grossMarginRate
      };
    });
  }, [data?.records]);

  // Filtered records based on search query
  const filteredRecords = useMemo(() => {
    if (!sanitizedRecords.length) return [];
    if (!searchQuery.trim()) return sanitizedRecords;
    const q = searchQuery.toLowerCase().trim();
    return sanitizedRecords.filter(r =>
      r.invoiceNumber.toLowerCase().includes(q) ||
      r.saleOrderName.toLowerCase().includes(q) ||
      r.partnerName.toLowerCase().includes(q) ||
      (r.clientOrderRef && r.clientOrderRef.toLowerCase().includes(q)) ||
      (r.analyticAccountName && r.analyticAccountName.toLowerCase().includes(q))
    );
  }, [sanitizedRecords, searchQuery]);

  // Recalculate summary on filtered records
  const filteredTotals = useMemo(() => {
    const sales = Math.round(filteredRecords.reduce((s, r) => s + r.invoicedSalesUntaxed, 0) * 100) / 100;
    const purchases = Math.round(filteredRecords.reduce((s, r) => s + r.attachedPurchasesUntaxed, 0) * 100) / 100;
    const margin = Math.round((sales - purchases) * 100) / 100;
    const rate = sales > 0 ? Math.round((margin / sales) * 1000) / 10 : 0;
    const totalPieces = filteredRecords.reduce((s, r) => s + r.purchasesCount, 0);
    return { sales, purchases, margin, rate, totalPieces };
  }, [filteredRecords]);

  // Handle Excel export
  const handleExportExcel = async () => {
    if (!data) return;
    setIsExporting(true);
    try {
      await exportWipPurchasesOutflowToExcel({
        records: filteredRecords,
        summary: data.summary,
        filename: `Sorties_Encours_Achats_${selectedMonthKey}.xlsx`
      });
    } catch (err) {
      console.error('Erreur export Excel:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const availableMonths = data?.summary.availableMonths || [];
  const selectedMonthLabel = data?.summary.selectedMonthLabel || selectedMonthKey;

  return (
    <div className="space-y-4">

      {/* Top Action Bar */}
      <div className="bg-panel border border-line rounded-card px-[18px] py-[14px] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
            <PackageMinus className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[14px] font-bold text-ink">
                Sorties d'Encours Achats
              </h2>
              <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                Ventes Facturées
              </span>
              {isDemo && (
                <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                  Démo Live
                </span>
              )}
            </div>
            <p className="text-[12px] font-medium text-mut mt-0.5">
              Suivi mensuel des achats et sous-traitances rattachés aux affaires facturées aux clients (sortie de l'en-cours de production)
            </p>
          </div>
        </div>

        {/* Global Actions */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => loadData(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-ctl border border-line bg-panel text-[12px] font-semibold text-ink hover:bg-hov transition-colors cursor-pointer disabled:opacity-60"
            title="Rafraîchir les données depuis Odoo"
          >
            <RefreshCw className={`w-4 h-4 text-mut ${loading ? 'animate-spin' : ''}`} strokeWidth={1.9} />
            <span>Actualiser</span>
          </button>

          <button
            onClick={handleExportExcel}
            disabled={loading || isExporting || !filteredRecords.length}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-ctl text-[12px] font-bold bg-acc text-accink hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
            title="Télécharger le classeur Excel (.xlsx) avec synthèse et détail par pièce"
          >
            <FileSpreadsheet className="w-4 h-4" strokeWidth={1.9} />
            <span>{isExporting ? 'Génération...' : 'Exporter (Excel)'}</span>
          </button>
        </div>
      </div>

      {/* 1. SÉLECTEUR DE PÉRIODE */}
      <div className="px-[18px] py-[14px] rounded-card bg-panel border border-line flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-[12px] font-semibold text-ink">
            <Calendar className="w-4 h-4 text-mut" strokeWidth={1.9} />
            <span>Mois de facturation client :</span>
          </div>

          {/* Segmented quick preset buttons */}
          <div className="flex flex-wrap items-center gap-1 p-0.5 bg-wbg rounded-ctl border border-line">
            <button
              type="button"
              onClick={() => setSelectedMonthKey('2026-09')}
              className={`px-3 py-1 text-[11.5px] font-semibold rounded-[5px] transition-colors cursor-pointer ${
                selectedMonthKey === '2026-09'
                  ? 'bg-ink text-panel font-bold'
                  : 'text-mut hover:text-ink'
              }`}
            >
              Septembre 2026
            </button>

            <button
              type="button"
              onClick={() => setSelectedMonthKey('2026-08')}
              className={`px-3 py-1 text-[11.5px] font-semibold rounded-[5px] transition-colors cursor-pointer ${
                selectedMonthKey === '2026-08'
                  ? 'bg-ink text-panel font-bold'
                  : 'text-mut hover:text-ink'
              }`}
            >
              Août 2026
            </button>

            <button
              type="button"
              onClick={() => setSelectedMonthKey('2026-07')}
              className={`px-3 py-1 text-[11.5px] font-semibold rounded-[5px] transition-colors cursor-pointer ${
                selectedMonthKey === '2026-07'
                  ? 'bg-ink text-panel font-bold'
                  : 'text-mut hover:text-ink'
              }`}
            >
              Juillet 2026
            </button>
          </div>

          {/* Dropdown "Choisir un mois" */}
          <div className="relative">
            <select
              value={selectedMonthKey}
              onChange={(e) => setSelectedMonthKey(e.target.value)}
              className="pl-3 pr-8 py-1.5 text-[12px] font-semibold rounded-ctl bg-app border border-line text-ink focus:outline-none focus:border-ink cursor-pointer appearance-none"
            >
              <option value="" disabled>Choisir un mois...</option>
              {availableMonths.map(m => (
                <option key={m.monthKey} value={m.monthKey}>
                  {m.monthLabel} ({m.invoicesCount} facture{m.invoicesCount > 1 ? 's' : ''})
                </option>
              ))}
              {availableMonths.length === 0 && (
                <>
                  <option value="2026-09">Septembre 2026</option>
                  <option value="2026-08">Août 2026</option>
                  <option value="2026-07">Juillet 2026</option>
                  <option value="2026-06">Juin 2026</option>
                </>
              )}
            </select>
            <ChevronDown className="w-4 h-4 text-mut absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" strokeWidth={1.9} />
          </div>

          {/* Sélecteur de mois personnalisé */}
          <div className="flex items-center pl-2 border-l border-line">
            <input
              type="month"
              value={selectedMonthKey}
              onChange={(e) => e.target.value && setSelectedMonthKey(e.target.value)}
              className="px-2.5 py-1 text-[12px] font-semibold rounded-ctl bg-app border border-line text-ink focus:outline-none focus:border-ink cursor-pointer"
              title="Sélectionner un mois/année spécifique dans le calendrier"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 text-[12px] text-mut">
          <Clock className="w-4 h-4 text-mut" strokeWidth={1.9} />
          <span>Période active : <strong className="text-ink">{selectedMonthLabel}</strong></span>
        </div>
      </div>

      {/* 2. WIDGET AUGMENTATION DE L'ENCOURS */}
      <WipPurchasesInflowWidget
        credentials={credentials}
        isDemo={isDemo}
        selectedMonthKey={selectedMonthKey}
        onMonthChange={(newMonth) => setSelectedMonthKey(newMonth)}
        variant="banner"
      />

      {/* 3. KPI CARDS (4 neutral cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Card 1 */}
        <div className="px-[18px] py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">Ventes Facturées</span>
          </div>
          <div className="text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-3">
            {formatEuro(filteredTotals.sales)}
          </div>
          <p className="text-[11.5px] font-medium text-mut mt-2.5">
            Sur <strong className="text-ink">{filteredRecords.length}</strong> facture(s) émise(s)
          </p>
        </div>

        {/* Card 2 */}
        <div className="px-[18px] py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <PackageMinus className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">Sorties d'Encours Achats</span>
          </div>
          <div className="text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-3">
            {formatEuro(filteredTotals.purchases)}
          </div>
          <p className="text-[11.5px] font-medium text-mut mt-2.5">
            Coût d'achat débouclé ({filteredTotals.totalPieces} pièces fournisseurs)
          </p>
        </div>

        {/* Card 3 */}
        <div className="px-[18px] py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">Marge Brute Sortie</span>
          </div>
          <div className={`text-[26px] font-extrabold tracking-[-0.03em] leading-none mt-3 ${
            filteredTotals.margin >= 0 ? 'text-ok' : 'text-ko'
          }`}>
            {formatEuro(filteredTotals.margin)}
          </div>
          <p className="text-[11.5px] font-medium text-mut mt-2.5">
            Ventes HT - Achats rattachés
          </p>
        </div>

        {/* Card 4 */}
        <div className="px-[18px] py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">Taux de Marge Réalisé</span>
          </div>
          <div className={`text-[26px] font-extrabold tracking-[-0.03em] leading-none mt-3 ${
            filteredTotals.rate >= 0 ? 'text-ok' : 'text-ko'
          }`}>
            {filteredTotals.rate.toFixed(1)}%
          </div>
          <p className="text-[11.5px] font-medium text-mut mt-2.5">
            Rentabilité des affaires facturées
          </p>
        </div>
      </div>

      {/* Search Bar & Table Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-mut absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.9} />
          <input
            type="text"
            placeholder="Filtrer par N° facture, affaire SO, client, réf..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-9 py-2 text-[12px] rounded-ctl bg-panel border border-line text-ink placeholder-mut focus:outline-none focus:border-ink"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-mut hover:text-ink cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.9} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleExpandAll}
            className="px-3 py-1.5 text-[12px] font-semibold rounded-ctl border border-line bg-panel text-ink hover:bg-hov transition-colors cursor-pointer"
          >
            {expandedInvoiceIds.size === filteredRecords.length ? 'Tout replier' : 'Tout déplier'}
          </button>

          <span className="text-[12px] font-medium text-mut">
            <strong className="text-ink">{filteredRecords.length}</strong> facture(s) client
          </span>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-card bg-kobg border border-ko/30 text-ko text-[12px] flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={() => loadData(true)}
            className="underline font-bold cursor-pointer"
          >
            Réessayer
          </button>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !data && (
        <div className="p-12 rounded-card bg-panel border border-line text-center space-y-3">
          <RefreshCw className="w-6 h-6 text-mut animate-spin mx-auto" strokeWidth={1.9} />
          <p className="text-[13px] font-semibold text-ink">
            Analyse des factures clients et extraction des sorties d'encours achats...
          </p>
          <p className="text-[12px] text-mut">
            Rapprochement des commandes de vente et des comptes analytiques rattachés pour {selectedMonthLabel}.
          </p>
        </div>
      )}

      {/* TABLEAU SYNTHÉTIQUE ET DÉTAIL DÉPLIABLE */}
      {(!loading || data) && (
        <div className="bg-panel rounded-card border border-line overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-hov border-b border-line text-mut text-[10.5px] uppercase tracking-[0.06em] font-bold">
                  <th className="py-[11px] px-3 w-8 text-center"></th>
                  <th className="py-[11px] px-[18px]">N° Facture Client</th>
                  <th className="py-[11px] px-[18px]">Date Facture</th>
                  <th className="py-[11px] px-[18px]">Commande / Affaire</th>
                  <th className="py-[11px] px-[18px]">Client</th>
                  <th className="py-[11px] px-[18px] text-right">Total Vente Facturée (€)</th>
                  <th className="py-[11px] px-[18px] text-right">Total Achats Rattachés (€)</th>
                  <th className="py-[11px] px-[18px] text-right">Marge Brute (€ / %)</th>
                  <th className="py-[11px] px-[18px] text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-[13px]">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-mut text-[12px]">
                      Aucune facture client trouvée pour {selectedMonthLabel} correspondant aux critères.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((item) => {
                    const isExpanded = expandedInvoiceIds.has(item.id);
                    const isProfitable = item.grossMarginUntaxed >= 0;

                    return (
                      <React.Fragment key={item.id}>
                        {/* Parent Row */}
                        <tr
                          onClick={() => toggleRow(item.id)}
                          className={`hover:bg-hov transition-colors cursor-pointer ${
                            isExpanded ? 'bg-hov' : ''
                          }`}
                        >
                          <td className="py-[11px] px-3 text-center">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleRow(item.id);
                              }}
                              className="p-1 rounded-ctl hover:bg-wbg text-mut hover:text-ink transition-colors cursor-pointer"
                              title={isExpanded ? 'Replier le détail des achats' : 'Déplier le détail des achats'}
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4 text-ink" strokeWidth={1.9} />
                              ) : (
                                <ChevronRight className="w-4 h-4" strokeWidth={1.9} />
                              )}
                            </button>
                          </td>

                          {/* N° Facture Client */}
                          <td className="py-[11px] px-[18px] font-bold text-ink">
                            <div className="flex items-center gap-1.5">
                              <span>{item.invoiceNumber}</span>
                              {item.odooInvoiceUrl && (
                                <a
                                  href={item.odooInvoiceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-mut hover:text-ink transition-colors"
                                  title="Ouvrir la facture client dans Odoo"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.9} />
                                </a>
                              )}
                            </div>
                          </td>

                          {/* Date Facture */}
                          <td className="py-[11px] px-[18px] text-mut text-[12px]">
                            {item.invoiceDate}
                          </td>

                          {/* Commande / Affaire */}
                          <td className="py-[11px] px-[18px]">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-ink">
                                {item.saleOrderName}
                              </span>
                              {item.odooOrderUrl && (
                                <a
                                  href={item.odooOrderUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="text-mut hover:text-ink transition-colors"
                                  title="Ouvrir la commande dans Odoo"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.9} />
                                </a>
                              )}
                            </div>
                            {item.projectName && (
                              <div className="text-[11px] font-medium text-mut truncate max-w-[220px]" title={item.projectName}>
                                Projet : {item.projectName}
                              </div>
                            )}
                            {item.analyticAccountName && item.analyticAccountName !== item.projectName && (
                              <div className="text-[11px] text-mut truncate max-w-[200px]" title={item.analyticAccountName}>
                                Compte : {item.analyticAccountName}
                              </div>
                            )}
                          </td>

                          {/* Client */}
                          <td className="py-[11px] px-[18px] text-ink">
                            <div className="font-semibold truncate max-w-[220px]" title={item.partnerName}>
                              {item.partnerName}
                            </div>
                            {item.clientOrderRef && (
                              <div className="text-[11px] text-mut">
                                Réf : {item.clientOrderRef}
                              </div>
                            )}
                          </td>

                          {/* Total Vente Facturée (€) */}
                          <td className="py-[11px] px-[18px] text-right font-bold text-ink">
                            {formatEuro(item.invoicedSalesUntaxed)}
                          </td>

                          {/* Total Achats Rattachés (€) */}
                          <td className="py-[11px] px-[18px] text-right font-bold text-ink">
                            {formatEuro(item.attachedPurchasesUntaxed)}
                            <div className="text-[11px] text-mut font-medium">
                              {item.purchasesCount} pièce{item.purchasesCount > 1 ? 's' : ''}
                            </div>
                          </td>

                          {/* Marge Brute (€ / %) */}
                          <td className="py-[11px] px-[18px] text-right">
                            <span className={`font-bold ${isProfitable ? 'text-ok' : 'text-ko'}`}>
                              {formatEuro(item.grossMarginUntaxed)}
                            </span>
                            <div className={`text-[11px] font-semibold ${isProfitable ? 'text-ok' : 'text-ko'}`}>
                              {item.grossMarginRate.toFixed(1)}%
                            </div>
                          </td>

                          {/* Action */}
                          <td className="py-[11px] px-[18px] text-center">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleRow(item.id);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-ctl text-[11.5px] font-semibold bg-panel border border-line text-ink hover:bg-hov transition-colors cursor-pointer"
                            >
                              <span>{isExpanded ? 'Masquer' : 'Détail'}</span>
                              <span className="text-[11px] text-mut">({item.purchasesCount})</span>
                            </button>
                          </td>
                        </tr>

                        {/* Accordion Child Row */}
                        {isExpanded && (
                          <tr className="bg-app border-b border-line">
                            <td colSpan={9} className="py-3 px-[18px] pl-12">
                              <div className="p-4 rounded-card bg-panel border border-line space-y-3">
                                <div className="flex items-center justify-between border-b border-line pb-2.5">
                                  <div className="flex items-center gap-2 text-[12px] font-bold text-ink">
                                    <ShoppingCart className="w-4 h-4 text-mut" strokeWidth={1.9} />
                                    <span>
                                      Achats et coûts fournisseurs inclus dans la sortie d'encours pour l'affaire {item.saleOrderName}
                                    </span>
                                  </div>
                                  <span className="text-[12px] text-mut">
                                    Total achats dossier : <strong className="text-ink">{formatEuro(item.attachedPurchasesUntaxed)}</strong>
                                  </span>
                                </div>

                                {item.purchaseDetails.length === 0 ? (
                                  <div className="py-4 text-center text-[12px] text-mut">
                                    Aucun achat ou sous-traitance fournisseur spécifique rattaché à cette affaire.
                                  </div>
                                ) : (
                                  <div className="overflow-x-auto">
                                    <table className="w-full text-left text-[12px]">
                                      <thead>
                                        <tr className="bg-hov text-mut uppercase text-[10.5px] font-bold tracking-[0.06em] border-b border-line">
                                          <th className="py-2 px-3">Type</th>
                                          <th className="py-2 px-3">Réf. Pièce</th>
                                          <th className="py-2 px-3">Fournisseur</th>
                                          <th className="py-2 px-3">Date</th>
                                          <th className="py-2 px-3">Description / Article</th>
                                          <th className="py-2 px-3 text-right">Montant HT (€)</th>
                                          <th className="py-2 px-3 text-center">Odoo</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-line">
                                        {item.purchaseDetails.map((piece, pIdx) => (
                                          <tr key={`${piece.id}_${pIdx}`} className="hover:bg-hov">
                                            <td className="py-2 px-3">
                                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                                                <span className="w-1.5 h-1.5 rounded-full bg-mut" />
                                                {piece.typeLabel}
                                              </span>
                                            </td>
                                            <td className="py-2 px-3 font-bold text-ink">
                                              {piece.reference}
                                            </td>
                                            <td className="py-2 px-3 text-ink font-medium">
                                              {piece.partnerName}
                                            </td>
                                            <td className="py-2 px-3 text-mut">
                                              {piece.date}
                                            </td>
                                            <td className="py-2 px-3 text-mut">
                                              {piece.productLabel}
                                            </td>
                                            <td className="py-2 px-3 text-right font-bold text-ink">
                                              {formatEuro(piece.amountUntaxed)}
                                            </td>
                                            <td className="py-2 px-3 text-center">
                                              {piece.odooUrl && (
                                                <a
                                                  href={piece.odooUrl}
                                                  target="_blank"
                                                  rel="noopener noreferrer"
                                                  className="text-mut hover:text-ink inline-flex"
                                                  title="Voir la pièce dans Odoo"
                                                >
                                                  <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.9} />
                                                </a>
                                              )}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>

              {/* LIGNE DE TOTAL EN BAS DU TABLEAU */}
              {filteredRecords.length > 0 && (
                <tfoot>
                  <tr className="bg-hov text-ink font-bold text-[13px] border-t border-line">
                    <td className="py-[11px] px-3 text-center">
                      <PackageMinus className="w-4 h-4 text-mut inline" strokeWidth={1.9} />
                    </td>
                    <td colSpan={4} className="py-[11px] px-[18px] uppercase tracking-[0.04em] text-[11.5px] text-ink">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                        <span>TOTAL GÉNÉRAL DES SORTIES D'ENCOURS SUR LE MOIS</span>
                        <span className="text-[11.5px] font-medium text-mut lowercase">
                          ({filteredRecords.length} dossier{filteredRecords.length > 1 ? 's' : ''} facturé{filteredRecords.length > 1 ? 's' : ''})
                        </span>
                      </div>
                    </td>
                    <td className="py-[11px] px-[18px] text-right font-bold text-ink">
                      {formatEuro(filteredTotals.sales)}
                    </td>
                    <td className="py-[11px] px-[18px] text-right font-bold text-ink">
                      {formatEuro(filteredTotals.purchases)}
                    </td>
                    <td className="py-[11px] px-[18px] text-right font-bold">
                      <span className={filteredTotals.margin >= 0 ? 'text-ok' : 'text-ko'}>
                        {formatEuro(filteredTotals.margin)}
                      </span>
                      <div className="text-[11px] text-mut font-medium">
                        {filteredTotals.rate.toFixed(1)}% marge
                      </div>
                    </td>
                    <td className="py-[11px] px-[18px] text-center text-[11.5px] text-mut font-medium">
                      {filteredTotals.totalPieces} pièces
                    </td>
                  </tr>
                  <tr className="bg-panel text-ink font-bold text-[12px] border-t border-line">
                    <td colSpan={9} className="py-3 px-[18px] text-right">
                      <span className="text-[11.5px] uppercase tracking-[0.04em] mr-2 text-mut font-semibold">
                        Total des achats sortis de l'encours sur le mois :
                      </span>
                      <span className="text-ink text-[14px] font-extrabold">
                        {formatEuro(filteredTotals.purchases)}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {/* Bottom Summary Bar */}
          <div className="px-[18px] py-3.5 bg-hov border-t border-line flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px]">
            <div className="flex items-center gap-2 text-ink">
              <span className="font-semibold text-mut">Bilan de clôture de l'en-cours :</span>
              <span>
                <strong>Total des achats sortis de l'encours sur le mois :</strong>{' '}
                <span className="text-ink font-extrabold text-[14px]">
                  {formatEuro(filteredTotals.purchases)}
                </span>
              </span>
            </div>

            <div className="text-[11.5px] text-mut">
              Mois : <strong className="text-ink">{selectedMonthLabel}</strong> · Données conformes à la facturation Odoo Live
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
