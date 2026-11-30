import React, { useState, useEffect, useMemo } from 'react';
import {
  Scale,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  Search,
  Download,
  Boxes,
  Tag,
  ChevronUp,
  ChevronDown,
  AlertCircle,
  Info,
  Package
} from 'lucide-react';
import { odooClient } from '../../services/odooClient';
import {
  OdooConnectionCredentials,
  MouldWeightCheckItem,
  MouldWeightCheckSummary
} from '../../types/odoo';

interface MouldWeightCheckViewProps {
  credentials: OdooConnectionCredentials | null;
  isDemo: boolean;
}

type FilterMode = 'all' | 'anomalies' | 'compliant';
type SortField = 'orderName' | 'partnerName' | 'productName' | 'weight' | 'status';

export const MouldWeightCheckView: React.FC<MouldWeightCheckViewProps> = ({
  credentials,
  isDemo
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<MouldWeightCheckItem[]>([]);
  const [summary, setSummary] = useState<MouldWeightCheckSummary>({
    totalOrdersCount: 0,
    totalProductsCount: 0,
    anomaliesCount: 0,
    compliantCount: 0,
    complianceRate: 100
  });

  // UI state
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('status');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  // Fetch data
  const loadData = async (forceRefresh: boolean = false) => {
    setLoading(true);
    setError(null);
    try {
      const res = await odooClient.getMouldWeightCheckReport({
        forceRefresh,
        credentials: credentials || undefined,
        isDemo
      });

      if (res.success) {
        setItems(res.records || []);
        if (res.summary) {
          setSummary(res.summary);
        }
      } else {
        setError(res.error || 'Erreur lors de la récupération des données Odoo.');
        setItems([]);
      }
    } catch (err: any) {
      setError(err.message || 'Impossible de joindre le serveur Odoo.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(false);
  }, [credentials, isDemo]);

  // Filtering & Sorting
  const filteredItems = useMemo(() => {
    let result = [...items];

    if (filterMode === 'anomalies') {
      result = result.filter(item => item.status === 'ANOMALIE');
    } else if (filterMode === 'compliant') {
      result = result.filter(item => item.status === 'CONFORME');
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(item =>
        item.orderName.toLowerCase().includes(q) ||
        item.partnerName.toLowerCase().includes(q) ||
        item.productName.toLowerCase().includes(q) ||
        (item.productDefaultCode && item.productDefaultCode.toLowerCase().includes(q)) ||
        (item.clientOrderRef && item.clientOrderRef.toLowerCase().includes(q)) ||
        item.tagNames.some(t => t.toLowerCase().includes(q))
      );
    }

    result.sort((a, b) => {
      let va: any = a[sortField];
      let vb: any = b[sortField];

      if (sortField === 'status') {
        const orderWeightA = a.status === 'ANOMALIE' ? 0 : 1;
        const orderWeightB = b.status === 'ANOMALIE' ? 0 : 1;
        return sortAsc ? orderWeightA - orderWeightB : orderWeightB - orderWeightA;
      }

      if (typeof va === 'string') va = va.toLowerCase();
      if (typeof vb === 'string') vb = vb.toLowerCase();

      if (va < vb) return sortAsc ? -1 : 1;
      if (va > vb) return sortAsc ? 1 : -1;
      return 0;
    });

    return result;
  }, [items, filterMode, searchQuery, sortField, sortAsc]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  // Export to CSV
  const handleExportCSV = () => {
    if (filteredItems.length === 0) return;

    const headers = [
      'N° Commande',
      'Client',
      'Article / Moule',
      'Référence Interne',
      'Étiquettes',
      'Poids Renseigné (kg)',
      'Statut',
      'Libellé Alerte',
      'Date Commande',
      'Réf Client'
    ];

    const rows = filteredItems.map(item => [
      `"${item.orderName}"`,
      `"${item.partnerName.replace(/"/g, '""')}"`,
      `"${item.productName.replace(/"/g, '""')}"`,
      `"${item.productDefaultCode || ''}"`,
      `"${item.tagDisplay}"`,
      item.weight,
      item.status,
      `"${item.statusLabel}"`,
      `"${item.orderDate || ''}"`,
      `"${item.clientOrderRef || ''}"`
    ]);

    const csvContent = [headers.join(';'), ...rows.map(r => r.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `verification_poids_moules_neufs_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const anomaliesCount = summary.anomaliesCount;
  const compliantCount = summary.compliantCount;
  const totalCount = summary.totalProductsCount;

  return (
    <div className="space-y-4">

      {/* Page Header Bar */}
      <div className="bg-panel border border-line rounded-card px-[18px] py-[14px] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
            <Scale className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-[14px] font-bold text-ink">
                Poids Moules Neufs
              </h2>
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-[5px] bg-wbg text-mut">
                Logistique
              </span>
              {anomaliesCount > 0 ? (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-bold rounded-[5px] bg-kobg text-ko">
                  <span className="w-1.5 h-1.5 rounded-full bg-ko shrink-0" />
                  <span>{anomaliesCount} {anomaliesCount > 1 ? 'anomalies' : 'anomalie'}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-bold rounded-[5px] bg-okbg text-ok">
                  <span className="w-1.5 h-1.5 rounded-full bg-ok shrink-0" />
                  <span>Tous conformes</span>
                </span>
              )}
            </div>
            <p className="text-[12px] font-medium text-mut mt-0.5">
              Commandes de vente non entièrement facturées avec le tag <strong>« Moule neuf »</strong> · Contrôle de l'attribut <code>weight</code> (Logistique / Inventaire Odoo).
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => loadData(true)}
            disabled={loading}
            className="px-3 py-2 text-[12px] font-semibold rounded-ctl border border-line bg-panel text-ink hover:bg-hov transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Rafraîchir les données depuis Odoo"
          >
            <RefreshCw className={`w-4 h-4 text-mut ${loading ? 'animate-spin' : ''}`} strokeWidth={1.9} />
            <span>Actualiser</span>
          </button>

          <button
            onClick={handleExportCSV}
            disabled={filteredItems.length === 0}
            className="px-3.5 py-2 text-[12px] font-bold rounded-ctl bg-acc text-accink hover:opacity-90 transition-opacity inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            title="Exporter la liste en format CSV"
          >
            <Download className="w-4 h-4" strokeWidth={1.9} />
            <span className="hidden sm:inline">Exporter CSV</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Summary (5 neutral cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {/* Commandes Analysées */}
        <div className="px-[18px] py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Boxes className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">
              Commandes Analysées
            </span>
          </div>
          <div className="mt-3 text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none">
            {summary.totalOrdersCount}
          </div>
          <div className="text-[11.5px] font-medium text-mut mt-2.5 flex items-center gap-1">
            <Tag className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
            <span>Tag « Moule neuf » actif</span>
          </div>
        </div>

        {/* Articles / Moules */}
        <div className="px-[18px] py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Package className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">
              Articles / Moules
            </span>
          </div>
          <div className="mt-3 text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none">
            {summary.totalProductsCount}
          </div>
          <div className="text-[11.5px] font-medium text-mut mt-2.5">
            Lignes d'articles inspectées
          </div>
        </div>

        {/* Anomalies (0 kg) */}
        <div className="px-[18px] py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">
              Anomalies (0 kg)
            </span>
          </div>
          <div className={`mt-3 text-[26px] font-extrabold tracking-[-0.03em] leading-none ${
            anomaliesCount > 0 ? 'text-ko' : 'text-ink'
          }`}>
            {anomaliesCount}
          </div>
          <div className={`text-[11.5px] mt-2.5 font-semibold ${
            anomaliesCount > 0 ? 'text-ko' : 'text-mut'
          }`}>
            {anomaliesCount > 0 ? 'Poids manquant à renseigner' : 'Aucune anomalie'}
          </div>
        </div>

        {/* Conformes */}
        <div className="px-[18px] py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <span className="text-[12px] font-semibold text-mut truncate">
              Articles Conformes
            </span>
          </div>
          <div className="mt-3 text-[26px] font-extrabold tracking-[-0.03em] text-ok leading-none">
            {compliantCount}
          </div>
          <div className="text-[11.5px] font-semibold text-ok mt-2.5">
            Poids &gt; 0 kg renseigné
          </div>
        </div>

        {/* Taux de conformité */}
        <div className="px-[18px] py-4 rounded-card bg-panel border border-line">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold text-mut truncate">
              Taux de Conformité
            </span>
            <span className={`text-[12px] font-bold ${
              summary.complianceRate < 100 ? 'text-ko' : 'text-ok'
            }`}>
              {summary.complianceRate}%
            </span>
          </div>
          <div className="mt-4 w-full bg-wbg rounded-[3px] h-[5px] overflow-hidden">
            <div
              className="h-full bg-acc transition-all duration-300"
              style={{ width: `${summary.complianceRate}%` }}
            />
          </div>
          <div className="text-[11.5px] font-medium text-mut mt-3">
            {compliantCount} sur {totalCount} articles renseignés
          </div>
        </div>
      </div>

      {/* Info Notice Box */}
      <div className="px-[18px] py-3 rounded-card bg-panel border border-line text-[12px] text-mut flex items-start gap-2.5">
        <Info className="w-4 h-4 text-mut shrink-0 mt-0.5" strokeWidth={1.9} />
        <div className="leading-relaxed">
          <span className="font-bold text-ink">Règle de gestion :</span> Commandes de Vente (SO) non entièrement facturées avec le tag <strong>« Moule neuf »</strong>. Pour chaque article, le champ <code>weight</code> de la fiche article Odoo (section Logistique / Inventaire) doit impérativement être supérieur à 0 kg.
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-panel px-[18px] py-3 rounded-card border border-line">
        {/* Segmented Filter Control */}
        <div className="flex items-center gap-1 p-0.5 bg-wbg rounded-ctl border border-line overflow-x-auto no-scrollbar">
          <button
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 rounded-[5px] text-[11.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
              filterMode === 'all'
                ? 'bg-ink text-panel font-bold'
                : 'text-mut hover:text-ink'
            }`}
          >
            Tout afficher ({totalCount})
          </button>

          <button
            onClick={() => setFilterMode('anomalies')}
            className={`px-3 py-1.5 rounded-[5px] text-[11.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              filterMode === 'anomalies'
                ? 'bg-ko text-panel font-bold'
                : 'text-ko hover:bg-kobg'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.9} />
            <span>Anomalies uniquement ({anomaliesCount})</span>
          </button>

          <button
            onClick={() => setFilterMode('compliant')}
            className={`px-3 py-1.5 rounded-[5px] text-[11.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
              filterMode === 'compliant'
                ? 'bg-ok text-panel font-bold'
                : 'text-ok hover:bg-okbg'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.9} />
            <span>Conformes ({compliantCount})</span>
          </button>
        </div>

        {/* Search input */}
        <div className="relative min-w-[240px]">
          <Search className="w-4 h-4 text-mut absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.9} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrer commande, client, article..."
            className="w-full pl-9 pr-7 py-1.5 text-[12px] rounded-ctl border border-line bg-app text-ink placeholder-mut focus:outline-none focus:border-ink"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mut hover:text-ink text-[12px] cursor-pointer"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* Main Table */}
      <div className="bg-panel rounded-card border border-line overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-center space-y-3">
            <RefreshCw className="w-6 h-6 text-mut animate-spin" strokeWidth={1.9} />
            <p className="text-[12px] text-mut font-medium">
              Vérification des commandes et des poids d'articles sur Odoo...
            </p>
          </div>
        ) : error ? (
          <div className="p-8 text-center space-y-3">
            <AlertCircle className="w-8 h-8 text-ko mx-auto" strokeWidth={1.9} />
            <div className="text-[14px] font-bold text-ko">
              Impossible de charger le rapport
            </div>
            <p className="text-[12px] text-mut max-w-md mx-auto">{error}</p>
            <button
              onClick={() => loadData(true)}
              className="px-3.5 py-1.5 text-[12px] font-bold rounded-ctl bg-acc text-accink hover:opacity-90 cursor-pointer"
            >
              Réessayer
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <Scale className="w-8 h-8 text-mut mx-auto" strokeWidth={1.9} />
            <div className="text-[14px] font-bold text-ink">
              {searchQuery || filterMode !== 'all'
                ? 'Aucun résultat ne correspond aux filtres appliqués'
                : 'Aucune commande de vente « Moule neuf » à facturer'}
            </div>
            <p className="text-[12px] text-mut max-w-sm mx-auto">
              {filterMode === 'anomalies'
                ? 'Félicitations ! Aucun article présentant un poids nul ou manquant n\'a été détecté.'
                : 'Vérifiez que vos commandes de vente confirmées portent l\'étiquette « Moule neuf ».'}
            </p>
            {(searchQuery || filterMode !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setFilterMode('all');
                }}
                className="mt-2 px-3 py-1.5 text-[12px] font-semibold text-ink underline cursor-pointer"
              >
                Réinitialiser les filtres
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-hov text-mut text-[10.5px] uppercase font-bold tracking-[0.06em] border-b border-line select-none">
                <tr>
                  <th
                    onClick={() => handleSort('orderName')}
                    className="px-[18px] py-[11px] cursor-pointer hover:text-ink transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>N° Commande</span>
                      {sortField === 'orderName' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th
                    onClick={() => handleSort('partnerName')}
                    className="px-[18px] py-[11px] cursor-pointer hover:text-ink transition-colors"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Client</span>
                      {sortField === 'partnerName' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th
                    onClick={() => handleSort('productName')}
                    className="px-[18px] py-[11px] cursor-pointer hover:text-ink transition-colors min-w-[260px]"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>Article / Moule</span>
                      {sortField === 'productName' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th className="px-[18px] py-[11px]">
                    <span>Étiquette</span>
                  </th>

                  <th
                    onClick={() => handleSort('weight')}
                    className="px-[18px] py-[11px] text-right cursor-pointer hover:text-ink transition-colors whitespace-nowrap"
                  >
                    <div className="flex items-center justify-end gap-1.5">
                      <span>Poids Renseigné</span>
                      {sortField === 'weight' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th
                    onClick={() => handleSort('status')}
                    className="px-[18px] py-[11px] text-center cursor-pointer hover:text-ink transition-colors whitespace-nowrap"
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span>Statut / Alerte</span>
                      {sortField === 'status' && (
                        sortAsc ? <ChevronUp className="w-3.5 h-3.5 text-ink" /> : <ChevronDown className="w-3.5 h-3.5 text-ink" />
                      )}
                    </div>
                  </th>

                  <th className="px-[18px] py-[11px] text-center">
                    <span>Actions Odoo</span>
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-line text-[13px]">
                {filteredItems.map((item) => {
                  const isAnomaly = item.status === 'ANOMALIE';

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-hov transition-colors"
                    >
                      {/* Column 1: N° Commande & Date */}
                      <td className="px-[18px] py-[11px] whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-ctl bg-wbg text-ink text-[11px] font-bold border border-line flex items-center justify-center shrink-0">
                            SO
                          </span>
                          <div>
                            <div className="font-bold text-ink">
                              {item.orderName}
                            </div>
                            <div className="text-[11px] text-mut mt-0.5">
                              {item.orderDate ? item.orderDate.slice(0, 10) : '—'}
                              {item.clientOrderRef && ` · Réf : ${item.clientOrderRef}`}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Column 2: Client */}
                      <td className="px-[18px] py-[11px]">
                        <div className="font-semibold text-ink">
                          {item.partnerName}
                        </div>
                      </td>

                      {/* Column 3: Article / Moule */}
                      <td className="px-[18px] py-[11px]">
                        <div className="font-semibold text-ink">
                          {item.productName}
                        </div>
                        {item.productDefaultCode && (
                          <div className="mt-1">
                            <span className="px-1.5 py-0.5 rounded-[4px] text-[10.5px] font-semibold bg-wbg text-mut">
                              Réf : {item.productDefaultCode}
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Column 4: Étiquette */}
                      <td className="px-[18px] py-[11px]">
                        <div className="flex flex-wrap gap-1">
                          {item.tagNames.map((tag, tIdx) => {
                            const isMouldTag = tag.toLowerCase().includes('moule neuf');
                            return (
                              <span
                                key={tIdx}
                                className={`inline-flex items-center px-2 py-0.5 rounded-[5px] text-[11px] font-bold ${
                                  isMouldTag
                                    ? 'bg-accsoft text-accsoftink'
                                    : 'bg-wbg text-mut'
                                }`}
                              >
                                <Tag className="w-3 h-3 mr-1" strokeWidth={1.9} />
                                {tag}
                              </span>
                            );
                          })}
                        </div>
                      </td>

                      {/* Column 5: Poids Renseigné */}
                      <td className="px-[18px] py-[11px] text-right whitespace-nowrap">
                        {isAnomaly ? (
                          <span className="inline-flex items-center font-bold px-2 py-0.5 rounded-[5px] text-[11px] text-ko bg-kobg">
                            <Scale className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.9} />
                            0 kg
                          </span>
                        ) : (
                          <span className="inline-flex items-center font-bold px-2 py-0.5 rounded-[5px] text-[11px] text-ok bg-okbg">
                            <Scale className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.9} />
                            {item.weight} kg
                          </span>
                        )}
                      </td>

                      {/* Column 6: Statut / Alerte */}
                      <td className="px-[18px] py-[11px] text-center whitespace-nowrap">
                        {isAnomaly ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-kobg text-ko">
                            <span className="w-1.5 h-1.5 rounded-full bg-ko shrink-0" />
                            <span>Poids manquant (0 kg)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok">
                            <span className="w-1.5 h-1.5 rounded-full bg-ok shrink-0" />
                            <span>{item.statusLabel}</span>
                          </span>
                        )}
                      </td>

                      {/* Column 7: Actions */}
                      <td className="px-[18px] py-[11px] text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          {item.odooProductUrl ? (
                            <a
                              href={item.odooProductUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-ctl text-[11.5px] font-bold transition-colors ${
                                isAnomaly
                                  ? 'bg-ko text-panel hover:opacity-90'
                                  : 'bg-panel hover:bg-hov text-ink border border-line'
                              }`}
                              title="Corriger le poids sur la fiche article Odoo (Onglet Inventaire / Logistique)"
                            >
                              <span>{isAnomaly ? 'Corriger Poids' : 'Fiche Article'}</span>
                              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.9} />
                            </a>
                          ) : (
                            <span className="text-[11.5px] text-mut">—</span>
                          )}

                          {item.odooOrderUrl && (
                            <a
                              href={item.odooOrderUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-ctl border border-line bg-panel hover:bg-hov text-mut hover:text-ink transition-colors"
                              title="Ouvrir la commande de vente sur Odoo"
                            >
                              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.9} />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>

              {/* Table Footer Summary */}
              <tfoot className="bg-hov border-t border-line text-[13px] font-bold">
                <tr>
                  <td colSpan={4} className="px-[18px] py-[11px] text-ink">
                    TOTAL : {filteredItems.length} article(s) affiché(s)
                  </td>
                  <td className="px-[18px] py-[11px] text-right text-ink">
                    {filteredItems.reduce((acc, curr) => acc + curr.weight, 0).toFixed(1)} kg
                  </td>
                  <td className="px-[18px] py-[11px] text-center text-mut text-[12px]">
                    {filteredItems.filter(i => i.status === 'ANOMALIE').length} anomalie(s)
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

    </div>
  );
};
