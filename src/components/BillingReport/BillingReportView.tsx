import React, { useState, useEffect, useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  FileText,
  ExternalLink,
  RefreshCw,
  Download,
  Search,
  AlertCircle,
  Info
} from 'lucide-react';
import {
  OdooConnectionCredentials,
  MonthlyBillingSummaryItem,
  BillingReportResponse
} from '../../types/odoo';
import { odooClient } from '../../services/odooClient';

interface BillingReportViewProps {
  credentials: OdooConnectionCredentials | null;
  isDemo?: boolean;
  onNavigateHome?: () => void;
}

export const BillingReportView: React.FC<BillingReportViewProps> = ({
  credentials,
  isDemo = false
}) => {
  const [data, setData] = useState<BillingReportResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'sale' | 'purchase'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<'all' | 'paid' | 'not_paid' | 'partial'>('all');
  const [hoveredMonth, setHoveredMonth] = useState<MonthlyBillingSummaryItem | null>(null);

  const loadData = async (forceRefresh: boolean = false) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await odooClient.getBillingReport({
        forceRefresh,
        credentials: credentials || undefined,
        isDemo
      });

      if (res.success) {
        setData(res);
      } else {
        setError(res.error || 'Erreur lors du chargement du bilan de facturation.');
      }
    } catch (err: any) {
      setError(err.message || 'Impossible de joindre le serveur Odoo.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, [credentials, isDemo]);

  // Number / Currency Formatter
  const formatEuros = (val: number, showSign: boolean = false) => {
    const formatted = new Intl.NumberFormat('fr-FR', {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 2,
      minimumFractionDigits: 0
    }).format(Math.abs(val));

    if (showSign && val > 0) return `+${formatted}`;
    if (val < 0) return `-${formatted}`;
    return formatted;
  };

  // Filtered Dossiers List
  const filteredDossiers = useMemo(() => {
    if (!data?.dossiers) return [];

    return data.dossiers.filter((item) => {
      if (selectedMonthKey !== 'all' && item.monthKey !== selectedMonthKey) {
        return false;
      }

      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false;
      }

      if (paymentStatusFilter !== 'all') {
        if (paymentStatusFilter === 'paid' && item.paymentState !== 'paid') return false;
        if (paymentStatusFilter === 'not_paid' && item.paymentState !== 'not_paid') return false;
        if (paymentStatusFilter === 'partial' && item.paymentState !== 'partial') return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = item.name.toLowerCase().includes(q);
        const matchesDossier = item.dossierRef.toLowerCase().includes(q);
        const matchesPartner = item.partnerName.toLowerCase().includes(q);
        const matchesRef = item.clientOrderRef?.toLowerCase().includes(q) || false;
        if (!matchesName && !matchesDossier && !matchesPartner && !matchesRef) {
          return false;
        }
      }

      return true;
    });
  }, [data, selectedMonthKey, categoryFilter, paymentStatusFilter, searchQuery]);

  // Stats for currently selected month or global
  const activeStats = useMemo(() => {
    if (!data) {
      return {
        salesUntaxed: 0,
        purchasesUntaxed: 0,
        netMargin: 0,
        marginRate: 0,
        salesCount: 0,
        purchasesCount: 0,
        totalCount: 0
      };
    }

    if (selectedMonthKey === 'all') {
      return {
        salesUntaxed: data.summary.totalSalesUntaxed,
        purchasesUntaxed: data.summary.totalPurchasesUntaxed,
        netMargin: data.summary.totalNetMarginUntaxed,
        marginRate: data.summary.overallMarginRate,
        salesCount: data.summary.totalSalesInvoicesCount,
        purchasesCount: data.summary.totalPurchasesBillsCount,
        totalCount: data.summary.totalDossiersCount
      };
    }

    const monthItem = data.monthlySummaries.find(m => m.monthKey === selectedMonthKey);
    if (monthItem) {
      return {
        salesUntaxed: monthItem.salesUntaxed,
        purchasesUntaxed: monthItem.purchasesUntaxed,
        netMargin: monthItem.netMarginUntaxed,
        marginRate: monthItem.marginRate,
        salesCount: monthItem.salesCount,
        purchasesCount: monthItem.purchasesCount,
        totalCount: monthItem.salesCount + monthItem.purchasesCount
      };
    }

    return {
      salesUntaxed: 0,
      purchasesUntaxed: 0,
      netMargin: 0,
      marginRate: 0,
      salesCount: 0,
      purchasesCount: 0,
      totalCount: 0
    };
  }, [data, selectedMonthKey]);

  // Export CSV
  const handleExportCSV = () => {
    if (!data) return;

    const headers = [
      'Type',
      'N° Pièce Facture',
      'N° Dossier / Commande',
      'Réf Client',
      'Partenaire (Client / Fournisseur)',
      'Date Facture',
      'Date Échéance',
      'Mois',
      'Montant HT (€)',
      'Montant TVA (€)',
      'Montant TTC (€)',
      'Statut Paiement',
      'Commercial'
    ];

    const rows = filteredDossiers.map(d => [
      d.category === 'sale' ? 'Vente (Client)' : 'Achat (Fournisseur)',
      `"${d.name.replace(/"/g, '""')}"`,
      `"${d.dossierRef.replace(/"/g, '""')}"`,
      `"${(d.clientOrderRef || '').replace(/"/g, '""')}"`,
      `"${d.partnerName.replace(/"/g, '""')}"`,
      d.invoiceDate,
      d.dueDate || '',
      d.monthKey,
      d.amountUntaxed.toFixed(2),
      d.amountTax.toFixed(2),
      d.amountTotal.toFixed(2),
      d.paymentState === 'paid' ? 'Payé' : d.paymentState === 'not_paid' ? 'Non payé' : 'Partiel',
      `"${(d.commercialUser || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `bilan_facturation_dossiers_${selectedMonthKey}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Chart data & scale
  const chartData = useMemo(() => {
    if (!data?.monthlySummaries || data.monthlySummaries.length === 0) return [];
    return data.monthlySummaries;
  }, [data]);

  const maxVal = useMemo(() => {
    if (chartData.length === 0) return 100000;
    const maxSales = Math.max(...chartData.map(d => d.salesUntaxed), 0);
    const maxPurchases = Math.max(...chartData.map(d => d.purchasesUntaxed), 0);
    const highest = Math.max(maxSales, maxPurchases);
    return Math.ceil((highest * 1.15) / 50000) * 50000 || 250000;
  }, [chartData]);

  return (
    <div className="space-y-4">

      {/* Action Bar */}
      <div className="bg-panel border border-line rounded-card px-[18px] py-[14px] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[14px] font-bold text-ink">
                Bilan de Facturation
              </h2>
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                Ventes &amp; Achats
              </span>
            </div>
            <p className="text-[12px] font-medium text-mut mt-0.5">
              Visualisation chronologique des dossiers facturés (clients &amp; fournisseurs), récapitulatif mensuel des volumes HT et analyse de la marge nette.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
          <button
            onClick={() => loadData(true)}
            disabled={isLoading}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-ctl border border-line bg-panel text-[12px] font-semibold text-ink hover:bg-hov transition-colors cursor-pointer disabled:opacity-50"
            title="Rafraîchir les données de facturation"
          >
            <RefreshCw className={`w-4 h-4 text-mut ${isLoading ? 'animate-spin' : ''}`} strokeWidth={1.9} />
            <span>Actualiser</span>
          </button>

          <button
            onClick={handleExportCSV}
            disabled={isLoading || filteredDossiers.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-ctl bg-acc text-accink text-[12px] font-bold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50"
            title="Exporter les dossiers affichés au format CSV"
          >
            <Download className="w-4 h-4" strokeWidth={1.9} />
            <span>Exporter CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards (4 neutral cards) */}
      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Ventes HT */}
          <div className="bg-panel px-[18px] py-4 rounded-card border border-line">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                <ArrowUpRight className="w-4 h-4" strokeWidth={1.9} />
              </div>
              <span className="text-[12px] font-semibold text-mut truncate">
                Ventes Facturées HT
              </span>
            </div>
            <p className="text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-3">
              {formatEuros(activeStats.salesUntaxed)}
            </p>
            <p className="text-[11.5px] font-medium text-mut mt-2.5 truncate">
              {activeStats.salesCount} factures clients ({selectedMonthKey === 'all' ? 'Toutes périodes' : selectedMonthKey})
            </p>
          </div>

          {/* Achats HT */}
          <div className="bg-panel px-[18px] py-4 rounded-card border border-line">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                <ArrowDownRight className="w-4 h-4" strokeWidth={1.9} />
              </div>
              <span className="text-[12px] font-semibold text-mut truncate">
                Achats Facturés HT
              </span>
            </div>
            <p className="text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-3">
              {formatEuros(activeStats.purchasesUntaxed)}
            </p>
            <p className="text-[11.5px] font-medium text-mut mt-2.5 truncate">
              {activeStats.purchasesCount} factures fournisseurs
            </p>
          </div>

          {/* Marge Nette HT */}
          <div className="bg-panel px-[18px] py-4 rounded-card border border-line">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                <TrendingUp className="w-4 h-4" strokeWidth={1.9} />
              </div>
              <span className="text-[12px] font-semibold text-mut truncate">
                Marge Nette Facturée
              </span>
            </div>
            <p className={`text-[26px] font-extrabold tracking-[-0.03em] leading-none mt-3 ${
              activeStats.netMargin >= 0 ? 'text-ok' : 'text-ko'
            }`}>
              {formatEuros(activeStats.netMargin, true)}
            </p>
            <p className="text-[11.5px] font-medium text-mut mt-2.5">
              Taux de marge : <span className={`font-bold ${activeStats.netMargin >= 0 ? 'text-ok' : 'text-ko'}`}>{activeStats.marginRate.toFixed(1)} %</span>
            </p>
          </div>

          {/* Dossiers / Pièces */}
          <div className="bg-panel px-[18px] py-4 rounded-card border border-line">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" strokeWidth={1.9} />
              </div>
              <span className="text-[12px] font-semibold text-mut truncate">
                Total Dossiers &amp; Pièces
              </span>
            </div>
            <p className="text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none mt-3">
              {activeStats.totalCount} dossiers
            </p>
            <p className="text-[11.5px] font-medium text-mut mt-2.5 truncate">
              {activeStats.salesCount} ventes · {activeStats.purchasesCount} achats
            </p>
          </div>
        </div>
      )}

      {/* Loading & Error States */}
      {isLoading && (
        <div className="bg-panel border border-line rounded-card p-12 text-center">
          <RefreshCw className="w-6 h-6 text-mut animate-spin mx-auto mb-3" strokeWidth={1.9} />
          <p className="text-[13px] font-semibold text-ink">
            Calcul et consolidation du bilan de facturation Odoo...
          </p>
          <p className="text-[11.5px] text-mut mt-1">
            Extraction des pièces comptables clients et fournisseurs validées.
          </p>
        </div>
      )}

      {error && !isLoading && (
        <div className="bg-kobg border border-ko/30 rounded-card p-4 text-ko flex items-start gap-3">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.9} />
          <div className="space-y-1.5">
            <h4 className="text-[12px] font-bold">Impossible de charger le bilan de facturation</h4>
            <p className="text-[12px]">{error}</p>
            <button
              onClick={() => loadData(true)}
              className="mt-1 px-3 py-1.5 bg-ko text-panel rounded-ctl text-[12px] font-bold hover:opacity-90 cursor-pointer"
            >
              Réessayer
            </button>
          </div>
        </div>
      )}

      {!isLoading && data && (
        <>
          {/* SECTION GRAPHIQUE INTERACTIF */}
          <div className="bg-panel border border-line rounded-card overflow-hidden">
            <div className="px-[18px] py-[14px] border-b border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-[14px] font-bold text-ink">
                  Évolution Mensuelle : Ventes vs Achats vs Marge
                </h3>
                <p className="text-[11.5px] font-medium text-mut mt-0.5">
                  En abscisse : Les mois · En ordonnées : Montants en Euros (€ HT). Cliquez sur un mois pour filtrer les dossiers correspondants.
                </p>
              </div>
              {selectedMonthKey !== 'all' && (
                <button
                  onClick={() => setSelectedMonthKey('all')}
                  className="px-3 py-1.5 rounded-ctl border border-line bg-panel text-[11.5px] font-semibold text-ink hover:bg-hov cursor-pointer shrink-0"
                >
                  Réinitialiser (Tout afficher)
                </button>
              )}
            </div>

            <div className="px-[18px] py-4">
              {/* Bar Chart */}
              <div className="w-full overflow-x-auto no-scrollbar pt-2 pb-2">
                <div className="min-w-[650px] h-72 relative flex flex-col justify-end">

                  {/* Horizontal grid lines with Euro labels (Ordonnées) */}
                  <div className="absolute inset-0 flex flex-col justify-between pointer-events-none text-[11px] font-medium text-mut pb-8 pl-14">
                    {[1, 0.75, 0.5, 0.25, 0].map((ratio) => {
                      const euroLevel = Math.round(maxVal * ratio);
                      return (
                        <div key={ratio} className="w-full flex items-center relative">
                          <span className="absolute -left-14 w-12 text-right pr-2">
                            {euroLevel >= 1000 ? `${Math.round(euroLevel / 1000)}k€` : `${euroLevel}€`}
                          </span>
                          <div className="w-full border-b border-line"></div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Bars & Points Container */}
                  <div className="relative z-10 pl-14 pr-4 h-[230px] flex items-end justify-between gap-2 sm:gap-4">
                    {chartData.map((m) => {
                      const salesHeight = Math.max((m.salesUntaxed / maxVal) * 100, 2);
                      const purchasesHeight = Math.max((m.purchasesUntaxed / maxVal) * 100, 2);
                      const marginHeight = Math.max((m.netMarginUntaxed / maxVal) * 100, 2);
                      const isSelected = selectedMonthKey === m.monthKey;
                      const isHovered = hoveredMonth?.monthKey === m.monthKey;

                      return (
                        <div
                          key={m.monthKey}
                          onClick={() => setSelectedMonthKey(isSelected ? 'all' : m.monthKey)}
                          onMouseEnter={() => setHoveredMonth(m)}
                          onMouseLeave={() => setHoveredMonth(null)}
                          className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer relative"
                        >
                          {/* Hover Tooltip */}
                          {isHovered && (
                            <div className="absolute -top-24 z-30 bg-ink text-panel rounded-ctl p-2.5 border border-line text-[11.5px] pointer-events-none whitespace-nowrap">
                              <div className="font-bold border-b border-panel/20 pb-1 mb-1">
                                {m.monthLabel}
                              </div>
                              <div className="flex items-center justify-between gap-4 text-[11px]">
                                <span className="opacity-80">Ventes :</span>
                                <span className="font-bold">{formatEuros(m.salesUntaxed)}</span>
                              </div>
                              <div className="flex items-center justify-between gap-4 text-[11px]">
                                <span className="opacity-80">Achats :</span>
                                <span className="font-bold">{formatEuros(m.purchasesUntaxed)}</span>
                              </div>
                              <div className="flex items-center justify-between gap-4 text-[11px]">
                                <span className="opacity-80">Marge :</span>
                                <span className="font-bold">{formatEuros(m.netMarginUntaxed)} ({m.marginRate}%)</span>
                              </div>
                              <div className="text-[10px] opacity-70 mt-1">
                                Cliquer pour filtrer les {m.salesCount + m.purchasesCount} dossiers
                              </div>
                            </div>
                          )}

                          {/* Top Margin Dot Indicator */}
                          <div
                            className="w-2 h-2 rounded-full bg-ok border border-panel absolute transition-all duration-200 z-20"
                            style={{ bottom: `calc(${marginHeight}% - 4px)` }}
                            title={`Marge : ${formatEuros(m.netMarginUntaxed)} (${m.marginRate}%)`}
                          />

                          {/* Grouped Bars: Ventes (--acc) & Achats (--mut 40%) */}
                          <div className="w-full flex items-end justify-center gap-1.5 h-full px-1">
                            <div
                              className={`w-1/2 max-w-[28px] rounded-t-[3px] transition-all duration-200 relative bg-acc ${
                                isSelected ? 'ring-1 ring-ink' : 'group-hover:opacity-90'
                              }`}
                              style={{ height: `${salesHeight}%` }}
                            >
                              <span className="sr-only">Ventes {formatEuros(m.salesUntaxed)}</span>
                            </div>

                            <div
                              className={`w-1/2 max-w-[28px] rounded-t-[3px] transition-all duration-200 relative bg-mut/40 ${
                                isSelected ? 'ring-1 ring-ink' : 'group-hover:bg-mut/60'
                              }`}
                              style={{ height: `${purchasesHeight}%` }}
                            >
                              <span className="sr-only">Achats {formatEuros(m.purchasesUntaxed)}</span>
                            </div>
                          </div>

                          {/* Month Label (Abscisse) */}
                          <div className="mt-2 text-center">
                            <span className={`text-[11px] whitespace-nowrap block ${
                              isSelected
                                ? 'text-ink font-extrabold underline underline-offset-4'
                                : 'text-mut font-semibold group-hover:text-ink'
                            }`}>
                              {m.shortLabel}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Legend positioned BELOW chart + active filter note */}
              <div className="mt-3 pt-3 border-t border-line flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11.5px] font-medium text-mut">
                <div className="flex items-center flex-wrap gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[3px] bg-acc inline-block" />
                    <span className="text-ink font-semibold">Ventes Facturées (€ HT)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-[3px] bg-mut/40 inline-block" />
                    <span className="text-ink font-semibold">Achats Facturés (€ HT)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-ok inline-block" />
                    <span className="text-ink font-semibold">Marge Nette (€ HT)</span>
                  </div>
                </div>

                <span className="flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-mut" strokeWidth={1.9} />
                  <span>
                    Filtre actif : {selectedMonthKey === 'all' ? 'Toutes les périodes consolidées' : `Mois sélectionné : ${data.monthlySummaries.find(m => m.monthKey === selectedMonthKey)?.monthLabel || selectedMonthKey}`}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* TABLEAU RÉSUMÉ PAR MOIS */}
          <div className="bg-panel border border-line rounded-card overflow-hidden">
            <div className="px-[18px] py-[14px] border-b border-line flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-mut shrink-0" strokeWidth={1.9} />
                <div>
                  <h3 className="text-[14px] font-bold text-ink">
                    Synthèse Mensuelle des Ventes et des Achats
                  </h3>
                  <p className="text-[11.5px] font-medium text-mut">
                    Détail mois par mois des volumes facturés, du nombre de dossiers et de la marge dégagée.
                  </p>
                </div>
              </div>
              <span className="text-[12px] font-semibold text-mut shrink-0">
                {data.monthlySummaries.length} mois consolidés
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-hov text-mut text-[10.5px] uppercase font-bold tracking-[0.06em] border-b border-line">
                  <tr>
                    <th className="py-[11px] px-[18px]">Mois</th>
                    <th className="py-[11px] px-[18px] text-center">Dossiers Ventes</th>
                    <th className="py-[11px] px-[18px] text-right">Ventes (€ HT)</th>
                    <th className="py-[11px] px-[18px] text-center">Dossiers Achats</th>
                    <th className="py-[11px] px-[18px] text-right">Achats (€ HT)</th>
                    <th className="py-[11px] px-[18px] text-right">Marge Nette (€ HT)</th>
                    <th className="py-[11px] px-[18px] text-center">Taux Marge</th>
                    <th className="py-[11px] px-[18px] text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line text-[13px]">
                  {data.monthlySummaries.map((m) => {
                    const isSelected = selectedMonthKey === m.monthKey;
                    const marginPositive = m.netMarginUntaxed >= 0;
                    return (
                      <tr
                        key={m.monthKey}
                        onClick={() => setSelectedMonthKey(isSelected ? 'all' : m.monthKey)}
                        className={`transition-colors cursor-pointer ${
                          isSelected ? 'bg-hov font-semibold' : 'hover:bg-hov'
                        }`}
                      >
                        <td className="py-[11px] px-[18px] font-bold text-ink">
                          <div className="flex items-center gap-2">
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isSelected ? 'bg-acc' : 'bg-mut'}`} />
                            <span>{m.monthLabel}</span>
                          </div>
                        </td>
                        <td className="py-[11px] px-[18px] text-center">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                            {m.salesCount} factures ({m.salesDossiersCount} dossiers)
                          </span>
                        </td>
                        <td className="py-[11px] px-[18px] text-right font-bold text-ink">
                          {formatEuros(m.salesUntaxed)}
                        </td>
                        <td className="py-[11px] px-[18px] text-center">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut">
                            {m.purchasesCount} factures ({m.purchasesDossiersCount} dossiers)
                          </span>
                        </td>
                        <td className="py-[11px] px-[18px] text-right font-bold text-ink">
                          {formatEuros(m.purchasesUntaxed)}
                        </td>
                        <td className={`py-[11px] px-[18px] text-right font-bold ${marginPositive ? 'text-ok' : 'text-ko'}`}>
                          {formatEuros(m.netMarginUntaxed, true)}
                        </td>
                        <td className="py-[11px] px-[18px] text-center">
                          <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold ${
                            m.marginRate >= 50
                              ? 'bg-okbg text-ok'
                              : m.marginRate < 0
                              ? 'bg-kobg text-ko'
                              : 'bg-wbg text-mut'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${
                              m.marginRate >= 50 ? 'bg-ok' : m.marginRate < 0 ? 'bg-ko' : 'bg-mut'
                            }`} />
                            {m.marginRate.toFixed(1)} %
                          </span>
                        </td>
                        <td className="py-[11px] px-[18px] text-center">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedMonthKey(isSelected ? 'all' : m.monthKey);
                            }}
                            className={`px-2.5 py-1 rounded-ctl text-[11.5px] font-bold transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-acc text-accink'
                                : 'bg-panel border border-line text-ink hover:bg-hov'
                            }`}
                          >
                            {isSelected ? 'Actif' : 'Filtrer'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-hov font-bold border-t border-line text-[13px]">
                  <tr>
                    <td className="py-[11px] px-[18px] text-ink">TOTAL CONSOLIDÉ</td>
                    <td className="py-[11px] px-[18px] text-center text-mut text-[12px]">
                      {data.summary.totalSalesInvoicesCount} factures
                    </td>
                    <td className="py-[11px] px-[18px] text-right text-ink">
                      {formatEuros(data.summary.totalSalesUntaxed)}
                    </td>
                    <td className="py-[11px] px-[18px] text-center text-mut text-[12px]">
                      {data.summary.totalPurchasesBillsCount} factures
                    </td>
                    <td className="py-[11px] px-[18px] text-right text-ink">
                      {formatEuros(data.summary.totalPurchasesUntaxed)}
                    </td>
                    <td className={`py-[11px] px-[18px] text-right ${
                      data.summary.totalNetMarginUntaxed >= 0 ? 'text-ok' : 'text-ko'
                    }`}>
                      {formatEuros(data.summary.totalNetMarginUntaxed, true)}
                    </td>
                    <td className={`py-[11px] px-[18px] text-center ${
                      data.summary.overallMarginRate >= 0 ? 'text-ok' : 'text-ko'
                    }`}>
                      {data.summary.overallMarginRate.toFixed(1)} %
                    </td>
                    <td className="py-[11px] px-[18px] text-center text-mut text-[12px]">
                      {data.summary.totalDossiersCount} dossiers
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* SECTION DÉTAIL DES DOSSIERS FACTURÉS DURANT LE MOIS */}
          <div className="bg-panel border border-line rounded-card overflow-hidden">
            <div className="px-[18px] py-[14px] border-b border-line flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="text-[14px] font-bold text-ink flex items-center gap-2">
                  <span>Détail des Dossiers Facturés</span>
                  {selectedMonthKey !== 'all' && (
                    <span className="px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-ink">
                      {data.monthlySummaries.find(m => m.monthKey === selectedMonthKey)?.monthLabel || selectedMonthKey}
                    </span>
                  )}
                </h3>
                <p className="text-[11.5px] font-medium text-mut mt-0.5">
                  Liste des pièces comptables et dossiers facturés correspondants (ventes clients et achats fournisseurs).
                </p>
              </div>

              <div className="flex items-center flex-wrap gap-2">
                <select
                  value={selectedMonthKey}
                  onChange={(e) => setSelectedMonthKey(e.target.value)}
                  className="px-3 py-1.5 rounded-ctl border border-line bg-panel text-[12px] font-semibold text-ink cursor-pointer focus:outline-none"
                >
                  <option value="all">Tous les mois ({data.summary.totalDossiersCount} dossiers)</option>
                  {data.monthlySummaries.map((m) => (
                    <option key={m.monthKey} value={m.monthKey}>
                      {m.monthLabel} ({m.salesCount + m.purchasesCount} pièces)
                    </option>
                  ))}
                </select>

                {/* Category Segmented Control */}
                <div className="inline-flex rounded-ctl p-0.5 bg-wbg border border-line text-[11.5px]">
                  <button
                    onClick={() => setCategoryFilter('all')}
                    className={`px-3 py-1 rounded-[5px] font-semibold transition-colors cursor-pointer ${
                      categoryFilter === 'all'
                        ? 'bg-ink text-panel font-bold'
                        : 'text-mut hover:text-ink'
                    }`}
                  >
                    Tout ({filteredDossiers.length})
                  </button>
                  <button
                    onClick={() => setCategoryFilter('sale')}
                    className={`px-3 py-1 rounded-[5px] font-semibold transition-colors cursor-pointer ${
                      categoryFilter === 'sale'
                        ? 'bg-ink text-panel font-bold'
                        : 'text-mut hover:text-ink'
                    }`}
                  >
                    Ventes
                  </button>
                  <button
                    onClick={() => setCategoryFilter('purchase')}
                    className={`px-3 py-1 rounded-[5px] font-semibold transition-colors cursor-pointer ${
                      categoryFilter === 'purchase'
                        ? 'bg-ink text-panel font-bold'
                        : 'text-mut hover:text-ink'
                    }`}
                  >
                    Achats
                  </button>
                </div>
              </div>
            </div>

            <div className="px-[18px] py-4 space-y-4">
              {/* Search and Payment Filter Bar */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="relative w-full sm:w-80">
                  <Search className="w-4 h-4 text-mut absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.9} />
                  <input
                    type="text"
                    placeholder="Rechercher un dossier, client, facture..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 rounded-ctl border border-line bg-app text-[12px] text-ink placeholder-mut focus:outline-none focus:border-ink"
                  />
                </div>

                <div className="flex items-center gap-2 text-[12px] self-start sm:self-auto">
                  <span className="text-mut font-medium">Statut paiement :</span>
                  <select
                    value={paymentStatusFilter}
                    onChange={(e) => setPaymentStatusFilter(e.target.value as any)}
                    className="px-2.5 py-1.5 rounded-ctl border border-line bg-panel text-[12px] font-semibold text-ink cursor-pointer focus:outline-none"
                  >
                    <option value="all">Tous les statuts</option>
                    <option value="paid">Payé uniquement</option>
                    <option value="not_paid">Non payé</option>
                    <option value="partial">Partiel</option>
                  </select>
                </div>
              </div>

              {/* Dossiers Table */}
              <div className="overflow-x-auto rounded-card border border-line">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-hov text-mut text-[10.5px] uppercase font-bold tracking-[0.06em] border-b border-line">
                    <tr>
                      <th className="py-[11px] px-[18px]">Type</th>
                      <th className="py-[11px] px-[18px]">N° Pièce Odoo</th>
                      <th className="py-[11px] px-[18px]">Dossier / Commande</th>
                      <th className="py-[11px] px-[18px]">Partenaire (Client / Fournisseur)</th>
                      <th className="py-[11px] px-[18px]">Date Facture</th>
                      <th className="py-[11px] px-[18px] text-right">Montant HT</th>
                      <th className="py-[11px] px-[18px] text-right">Montant TTC</th>
                      <th className="py-[11px] px-[18px] text-center">Paiement</th>
                      <th className="py-[11px] px-[18px] text-center">Lien Odoo</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line text-[13px]">
                    {filteredDossiers.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-10 text-center text-mut text-[12px]">
                          Aucun dossier facturé ne correspond aux filtres sélectionnés.
                        </td>
                      </tr>
                    ) : (
                      filteredDossiers.map((d) => {
                        const isSale = d.category === 'sale';
                        const isRefund = d.moveType.includes('refund');

                        return (
                          <tr
                            key={d.id}
                            className="hover:bg-hov transition-colors"
                          >
                            {/* Type */}
                            <td className="py-[11px] px-[18px] whitespace-nowrap">
                              <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold ${
                                isRefund
                                  ? 'bg-kobg text-ko'
                                  : isSale
                                  ? 'bg-okbg text-ok'
                                  : 'bg-wbg text-mut'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${
                                  isRefund ? 'bg-ko' : isSale ? 'bg-ok' : 'bg-mut'
                                }`} />
                                <span>{isRefund ? 'Avoir' : isSale ? 'Vente' : 'Achat'}</span>
                              </span>
                            </td>

                            {/* N° Pièce Facture */}
                            <td className="py-[11px] px-[18px] font-bold text-ink whitespace-nowrap">
                              {d.name}
                            </td>

                            {/* Dossier / Commande */}
                            <td className="py-[11px] px-[18px] whitespace-nowrap">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-ink">
                                  {d.dossierRef}
                                </span>
                                {d.clientOrderRef && (
                                  <span className="text-[11px] px-1.5 py-0.5 rounded-[4px] bg-wbg text-mut font-semibold">
                                    {d.clientOrderRef}
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Partenaire */}
                            <td className="py-[11px] px-[18px] text-ink max-w-[220px] truncate" title={d.partnerName}>
                              {d.partnerName}
                            </td>

                            {/* Date Facture */}
                            <td className="py-[11px] px-[18px] text-mut whitespace-nowrap text-[12px]">
                              {d.invoiceDate}
                            </td>

                            {/* Montant HT */}
                            <td className="py-[11px] px-[18px] text-right font-bold whitespace-nowrap text-ink">
                              {formatEuros(d.amountUntaxed)}
                            </td>

                            {/* Montant TTC */}
                            <td className="py-[11px] px-[18px] text-right text-mut whitespace-nowrap">
                              {formatEuros(d.amountTotal)}
                            </td>

                            {/* Paiement */}
                            <td className="py-[11px] px-[18px] text-center whitespace-nowrap">
                              <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold ${
                                d.paymentState === 'paid'
                                  ? 'bg-okbg text-ok'
                                  : d.paymentState === 'not_paid'
                                  ? 'bg-kobg text-ko'
                                  : 'bg-wbg text-mut'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${
                                  d.paymentState === 'paid' ? 'bg-ok' : d.paymentState === 'not_paid' ? 'bg-ko' : 'bg-mut'
                                }`} />
                                <span>{d.paymentState === 'paid' ? 'Payé' : d.paymentState === 'not_paid' ? 'Non payé' : 'Partiel'}</span>
                              </span>
                            </td>

                            {/* Lien direct Odoo */}
                            <td className="py-[11px] px-[18px] text-center whitespace-nowrap">
                              {d.odooInvoiceUrl ? (
                                <a
                                  href={d.odooInvoiceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-ctl border border-line bg-panel hover:bg-hov text-ink transition-colors text-[11.5px] font-semibold"
                                  title="Ouvrir la facture directement sur Odoo"
                                >
                                  <span>Ouvrir</span>
                                  <ExternalLink className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                                </a>
                              ) : (
                                <span className="text-mut">-</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination / Total count summary */}
              <div className="flex items-center justify-between text-[12px] font-medium text-mut pt-1">
                <span>
                  Affichage de <strong className="text-ink">{filteredDossiers.length}</strong> dossier(s) facturé(s)
                </span>
                <span className="font-semibold text-ink">
                  Total HT affiché : {formatEuros(filteredDossiers.reduce((acc, d) => acc + d.amountUntaxed, 0))}
                </span>
              </div>
            </div>
          </div>
        </>
      )}

    </div>
  );
};
