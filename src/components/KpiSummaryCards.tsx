import React from 'react';
import {
  FileSpreadsheet,
  TrendingUp,
  Euro,
  CheckCircle2,
  PieChart
} from 'lucide-react';
import { OdooModelConfig } from '../types/odoo';
import { formatCurrency, formatNumber } from '../utils/formatters';

interface KpiSummaryCardsProps {
  currentModel: OdooModelConfig;
  records: Record<string, any>[];
  totalCount: number;
}

export const KpiSummaryCards: React.FC<KpiSummaryCardsProps> = ({
  currentModel,
  records,
  totalCount
}) => {
  // Calculate metrics based on model definition
  const amountField = currentModel.amountField || 'amount_total';
  const statusField = currentModel.statusField || 'state';

  // Total sum of amount if applicable
  const hasAmounts = records.some(r => typeof r[amountField] === 'number');
  const totalAmount = hasAmounts
    ? records.reduce((acc, r) => acc + (typeof r[amountField] === 'number' ? r[amountField] : 0), 0)
    : 0;

  const averageAmount = records.length > 0 && hasAmounts ? totalAmount / records.length : 0;

  // Status breakdown
  const statusCounts: Record<string, number> = {};
  records.forEach(r => {
    let st = r[statusField];
    if (Array.isArray(st) && st.length >= 2) st = st[1];
    const key = String(st || 'Autre');
    statusCounts[key] = (statusCounts[key] || 0) + 1;
  });

  const topStatuses = Object.entries(statusCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">

      {/* Card 1: Total Records */}
      <div className="bg-panel px-[18px] py-4 rounded-card border border-line">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
            <FileSpreadsheet className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <span className="text-[12px] font-semibold text-mut truncate">
            Lignes chargées
          </span>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <span className="text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none">
            {formatNumber(records.length)}
          </span>
          {totalCount > records.length && (
            <span className="text-[11.5px] font-medium text-mut">
              sur {formatNumber(totalCount)} total
            </span>
          )}
        </div>
        <div className="mt-2.5 text-[11.5px] font-medium text-mut truncate">
          Modèle : <span className="font-semibold text-ink">{currentModel.technicalName}</span>
        </div>
      </div>

      {/* Card 2: Total Amount */}
      <div className="bg-panel px-[18px] py-4 rounded-card border border-line">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
            {hasAmounts ? (
              <Euro className="w-4 h-4" strokeWidth={1.9} />
            ) : (
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.9} />
            )}
          </div>
          <span className="text-[12px] font-semibold text-mut truncate">
            {hasAmounts ? 'Volume Financier Cumulé' : 'Statut Principal'}
          </span>
        </div>
        <div className="mt-3">
          <span className="text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none">
            {hasAmounts ? formatCurrency(totalAmount) : `${records.length} entrées`}
          </span>
        </div>
        <div className="mt-2.5 text-[11.5px] font-medium text-mut">
          {hasAmounts ? 'Total calculé sur la vue filtrée' : 'Tous enregistrements actifs'}
        </div>
      </div>

      {/* Card 3: Average Ticket / Category */}
      <div className="bg-panel px-[18px] py-4 rounded-card border border-line">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
            <TrendingUp className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <span className="text-[12px] font-semibold text-mut truncate">
            {hasAmounts ? 'Montant Moyen par Ligne' : 'Catégorie Odoo'}
          </span>
        </div>
        <div className="mt-3">
          <span className="text-[26px] font-extrabold tracking-[-0.03em] text-ink leading-none">
            {hasAmounts ? formatCurrency(averageAmount) : currentModel.category}
          </span>
        </div>
        <div className="mt-2.5 text-[11.5px] font-medium text-mut">
          {hasAmounts ? 'Moyenne unitaire sur la sélection' : `Module Odoo ${currentModel.category}`}
        </div>
      </div>

      {/* Card 4: Top Status distribution */}
      <div className="bg-panel px-[18px] py-4 rounded-card border border-line">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
            <PieChart className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <span className="text-[12px] font-semibold text-mut truncate">
            Répartition Statuts
          </span>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5 min-h-[26px] items-center">
          {topStatuses.length > 0 ? (
            topStatuses.map(([stKey, count]) => {
              const badgeDef = currentModel.stateBadgeMap?.[stKey];
              const displayLabel = badgeDef?.label || stKey;
              return (
                <span
                  key={stKey}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-mut shrink-0" />
                  <span className="text-ink">{count}</span>
                  <span className="truncate max-w-[80px]">{displayLabel}</span>
                </span>
              );
            })
          ) : (
            <span className="text-[12px] text-mut">Aucun statut</span>
          )}
        </div>
        <div className="mt-2.5 text-[11.5px] font-medium text-mut">
          Distribution des états Odoo
        </div>
      </div>

    </div>
  );
};
