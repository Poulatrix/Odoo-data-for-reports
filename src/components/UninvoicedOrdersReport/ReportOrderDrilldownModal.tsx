import React, { useState } from 'react';
import { 
  X, 
  Clock, 
  Receipt, 
  TrendingUp, 
  TrendingDown,
  ChevronRight,
  Briefcase,
  Sparkles,
  ShoppingBag
} from 'lucide-react';
import { UninvoicedOrderReportItem } from '../../types/odoo';
import { formatCurrency, formatDate, formatNumber } from '../../utils/formatters';

interface ReportOrderDrilldownModalProps {
  order: UninvoicedOrderReportItem | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ReportOrderDrilldownModal: React.FC<ReportOrderDrilldownModalProps> = ({
  order,
  isOpen,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'timesheets' | 'purchases' | 'purchase_orders' | 'manual_analytic'>('overview');

  if (!isOpen || !order) return null;

  const partnerName = Array.isArray(order.partner_id) ? order.partner_id[1] : (order.partner_id || 'Client');
  const analyticName = Array.isArray(order.analytic_account_id) ? order.analytic_account_id[1] : 'Non défini';
  const commercialName = Array.isArray(order.user_id) ? order.user_id[1] : 'Non assigné';

  const vendorBillsTotal = order.vendorBillsTotal ?? (order.vendorBills || []).reduce((sum, pl) => sum + (Number(pl.price_subtotal) || Number(pl.debit) || 0), 0);
  const manualAnalyticCostsTotal = order.manualAnalyticCostsTotal ?? (order.manualAnalyticLines || []).reduce((sum, mal) => sum + (Number(mal.amount) || 0), 0);
  const purchaseOrdersPending = order.purchaseOrdersPending ?? (order.purchaseOrderLines || []).reduce((sum, pol) => sum + (Number(pol.amount_to_invoice) || 0), 0);
  const totalCommittedCosts = order.totalCommittedCosts ?? Math.round((vendorBillsTotal + manualAnalyticCostsTotal + purchaseOrdersPending) * 100) / 100;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 flex items-center justify-center p-2 sm:p-4 md:p-6 animate-in fade-in duration-150">
      <div 
        id="order-drilldown-modal-container"
        className="bg-panel rounded-card border border-line w-full max-w-7xl max-h-[95vh] flex flex-col overflow-hidden my-auto text-ink"
      >
        {/* Header */}
        <div className="px-[18px] py-3.5 border-b border-line flex items-center justify-between bg-hov shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Briefcase className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[14px] font-bold text-ink">
                  {order.name}
                </h3>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-bold rounded-[5px] bg-wbg text-ink border border-line">
                  <span className="w-1.5 h-1.5 rounded-full bg-acc" />
                  À facturer
                </span>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-bold rounded-[5px] bg-okbg text-ok">
                  <span className="w-1.5 h-1.5 rounded-full bg-ok" />
                  Commande confirmée
                </span>
              </div>
              <p className="text-[11.5px] text-mut mt-0.5 flex items-center gap-1.5 flex-wrap">
                <span className="font-semibold text-ink">{partnerName}</span>
                <span>•</span>
                <span>Compte analytique : <strong className="text-ink font-semibold">{analyticName}</strong></span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-7 h-7 rounded-ctl text-mut hover:text-ink hover:bg-wbg flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" strokeWidth={1.9} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-[18px] pt-3 border-b border-line bg-panel overflow-x-auto shrink-0 no-scrollbar">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-2.5 px-2.5 text-[12px] flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'overview'
                ? 'border-ink text-ink font-bold'
                : 'border-transparent text-mut font-semibold hover:text-ink'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.9} />
            <span>Synthèse & Rentabilité</span>
          </button>

          <button
            onClick={() => setActiveTab('timesheets')}
            className={`pb-2.5 px-2.5 text-[12px] flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'timesheets'
                ? 'border-ink text-ink font-bold'
                : 'border-transparent text-mut font-semibold hover:text-ink'
            }`}
          >
            <Clock className="w-3.5 h-3.5" strokeWidth={1.9} />
            <span>Feuilles de Temps ({order.timesheets?.length || 0})</span>
            <span className="px-1.5 py-0.5 rounded-[4px] text-[10.5px] bg-wbg text-ink border border-line font-bold">
              {order.totalHours} hrs
            </span>
          </button>

          <button
            onClick={() => setActiveTab('purchases')}
            className={`pb-2.5 px-2.5 text-[12px] flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'purchases'
                ? 'border-ink text-ink font-bold'
                : 'border-transparent text-mut font-semibold hover:text-ink'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" strokeWidth={1.9} />
            <span>Factures Fournisseurs ({order.vendorBills?.length || 0})</span>
            <span className="px-1.5 py-0.5 rounded-[4px] text-[10.5px] bg-kobg text-ko font-bold">
              {formatCurrency(vendorBillsTotal)}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('purchase_orders')}
            className={`pb-2.5 px-2.5 text-[12px] flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'purchase_orders'
                ? 'border-ink text-ink font-bold'
                : 'border-transparent text-mut font-semibold hover:text-ink'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.9} />
            <span>BDC Fournisseurs en Cours ({order.purchaseOrderLines?.length || 0})</span>
            <span className="px-1.5 py-0.5 rounded-[4px] text-[10.5px] bg-wbg text-ink border border-line font-bold">
              {formatCurrency(purchaseOrdersPending)}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('manual_analytic')}
            className={`pb-2.5 px-2.5 text-[12px] flex items-center gap-1.5 border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'manual_analytic'
                ? 'border-ink text-ink font-bold'
                : 'border-transparent text-mut font-semibold hover:text-ink'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" strokeWidth={1.9} />
            <span>Achats Matériel & Écritures Analytiques Directes ({order.manualAnalyticLines?.length || 0})</span>
            <span className="px-1.5 py-0.5 rounded-[4px] text-[10.5px] bg-wbg text-ink border border-line font-bold">
              {formatCurrency(manualAnalyticCostsTotal)}
            </span>
          </button>
        </div>

        {/* Modal Body Content */}
        <div className="p-[18px] overflow-y-auto flex-1 min-h-0 space-y-4">
          
          {/* TAB 1: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              {/* Financial Balance Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                <div className="p-4 rounded-card bg-panel border border-line">
                  <div className="text-[12px] font-semibold text-mut">
                    1. Montant Vente (€ HT)
                  </div>
                  <div className="text-[20px] font-extrabold tracking-[-0.02em] text-ink mt-1">
                    {formatCurrency(order.amount_untaxed)}
                  </div>
                  <div className="text-[11px] text-mut mt-1">
                    TTC : {formatCurrency(order.amount_total)}
                  </div>
                </div>

                <div className="p-4 rounded-card bg-panel border border-line">
                  <div className="text-[12px] font-semibold text-mut flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-ko" strokeWidth={1.9} />
                    <span>2. Factures Fournisseurs</span>
                  </div>
                  <div className="text-[20px] font-extrabold tracking-[-0.02em] text-ko mt-1">
                    {formatCurrency(vendorBillsTotal)}
                  </div>
                  <div className="text-[11px] text-mut mt-1">
                    {order.vendorBills?.length || 0} pièce(s) comptabilisée(s)
                  </div>
                </div>

                <div className="p-4 rounded-card bg-panel border border-line">
                  <div className="text-[12px] font-semibold text-mut flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5 text-ink" strokeWidth={1.9} />
                    <span>3. BDC Achats Engagés</span>
                  </div>
                  <div className="text-[20px] font-extrabold tracking-[-0.02em] text-ink mt-1">
                    {formatCurrency(purchaseOrdersPending)}
                  </div>
                  <div className="text-[11px] text-mut mt-1">
                    {order.purchaseOrderLines?.length || 0} commande(s) non facturée(s)
                  </div>
                </div>

                <div className="p-4 rounded-card bg-panel border border-line">
                  <div className="text-[12px] font-semibold text-mut flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-ink" strokeWidth={1.9} />
                    <span>4. Écritures Pragma</span>
                  </div>
                  <div className="text-[20px] font-extrabold tracking-[-0.02em] text-ink mt-1">
                    {formatCurrency(manualAnalyticCostsTotal)}
                  </div>
                  <div className="text-[11px] text-mut mt-1">
                    {order.manualAnalyticLines?.length || 0} écriture(s) directe(s)
                  </div>
                </div>

                <div className="p-4 rounded-card bg-panel border border-line">
                  <div className="text-[12px] font-semibold text-mut flex items-center gap-1.5">
                    {order.grossMargin < 0 ? (
                      <TrendingDown className="w-3.5 h-3.5 text-ko" strokeWidth={1.9} />
                    ) : (
                      <TrendingUp className="w-3.5 h-3.5 text-ok" strokeWidth={1.9} />
                    )}
                    <span>5. Marge Réelle Estimée</span>
                  </div>
                  <div className={`text-[20px] font-extrabold tracking-[-0.02em] mt-1 ${
                    order.grossMargin < 0 ? 'text-ko' : 'text-ok'
                  }`}>
                    {formatCurrency(order.grossMargin)}
                  </div>
                  <div className={`text-[11px] mt-1 font-bold ${
                    order.grossMargin < 0 ? 'text-ko' : 'text-ok'
                  }`}>
                    Taux : {order.marginRate}% (Coûts : {formatCurrency(totalCommittedCosts)})
                  </div>
                </div>
              </div>

              {/* Hourly Valuations Section */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-4 rounded-card bg-wbg border border-line">
                  <div className="flex items-center justify-between text-mut">
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.06em]">Valorisation Heures (77,76 €/h)</span>
                    <Clock className="w-4 h-4 text-mut" strokeWidth={1.9} />
                  </div>
                  <div className="text-[20px] font-extrabold tracking-[-0.02em] text-ink mt-1.5">
                    {formatCurrency(order.valuation77_76)}
                  </div>
                  <div className="text-[11.5px] text-mut mt-1">
                    Calcul : {order.totalHours} hrs prestées × 77,76 € HT / heure
                  </div>
                </div>

                <div className="p-4 rounded-card bg-wbg border border-line">
                  <div className="flex items-center justify-between text-mut">
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.06em]">Valorisation Heures (90,00 €/h)</span>
                    <Clock className="w-4 h-4 text-mut" strokeWidth={1.9} />
                  </div>
                  <div className="text-[20px] font-extrabold tracking-[-0.02em] text-ink mt-1.5">
                    {formatCurrency(order.valuation90)}
                  </div>
                  <div className="text-[11.5px] text-mut mt-1">
                    Calcul : {order.totalHours} hrs prestées × 90,00 € HT / heure
                  </div>
                </div>
              </div>

              {/* Order Metadata Grid */}
              <div className="p-4 rounded-card bg-panel border border-line">
                <h4 className="text-[10.5px] font-bold text-mut uppercase tracking-[0.06em] mb-3">
                  Informations de la Commande Client
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-[12px]">
                  <div>
                    <span className="text-mut block">Date de commande</span>
                    <span className="font-semibold text-ink mt-0.5 block">
                      {formatDate(order.date_order, true)}
                    </span>
                  </div>
                  <div>
                    <span className="text-mut block">Commercial</span>
                    <span className="font-semibold text-ink mt-0.5 block">
                      {commercialName}
                    </span>
                  </div>
                  <div>
                    <span className="text-mut block">Heures prestées</span>
                    <span className="font-bold text-ink mt-0.5 block">
                      {order.totalHours} hrs
                    </span>
                  </div>
                  <div>
                    <span className="text-mut block">Marge par heure</span>
                    <span className={`font-bold mt-0.5 block ${
                      (order.hourlyMarginRate || 0) < 0 ? 'text-ko' : 'text-ok'
                    }`}>
                      {order.hourlyMarginRate !== undefined ? `${formatCurrency(order.hourlyMarginRate)} / h` : '—'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick links to details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <button
                  onClick={() => setActiveTab('timesheets')}
                  className="p-3 rounded-card border border-line hover:bg-hov bg-panel flex items-center justify-between text-[12px] transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" strokeWidth={1.9} />
                    </div>
                    <div className="text-left">
                      <div className="font-semibold text-ink">
                        Feuilles de temps
                      </div>
                      <div className="text-mut text-[11px]">
                        {order.timesheets?.length || 0} entrées ({order.totalHours} hrs)
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-mut group-hover:text-ink transition-colors" strokeWidth={1.9} />
                </button>

                <button
                  onClick={() => setActiveTab('purchases')}
                  className="p-3 rounded-card border border-line hover:bg-hov bg-panel flex items-center justify-between text-[12px] transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                      <Receipt className="w-4 h-4" strokeWidth={1.9} />
                    </div>
                    <div className="text-left">
                      <div className="font-semibold text-ink">
                        Factures fournisseurs
                      </div>
                      <div className="text-mut text-[11px]">
                        {order.vendorBills?.length || 0} pièces ({formatCurrency(vendorBillsTotal)})
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-mut group-hover:text-ink transition-colors" strokeWidth={1.9} />
                </button>

                <button
                  onClick={() => setActiveTab('purchase_orders')}
                  className="p-3 rounded-card border border-line hover:bg-hov bg-panel flex items-center justify-between text-[12px] transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-4 h-4" strokeWidth={1.9} />
                    </div>
                    <div className="text-left">
                      <div className="font-semibold text-ink">
                        BDC en cours
                      </div>
                      <div className="text-mut text-[11px]">
                        {order.purchaseOrderLines?.length || 0} lignes ({formatCurrency(purchaseOrdersPending)})
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-mut group-hover:text-ink transition-colors" strokeWidth={1.9} />
                </button>

                <button
                  onClick={() => setActiveTab('manual_analytic')}
                  className="p-3 rounded-card border border-line hover:bg-hov bg-panel flex items-center justify-between text-[12px] transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4" strokeWidth={1.9} />
                    </div>
                    <div className="text-left">
                      <div className="font-semibold text-ink">
                        Écritures Pragma
                      </div>
                      <div className="text-mut text-[11px]">
                        {order.manualAnalyticLines?.length || 0} lignes ({formatCurrency(manualAnalyticCostsTotal)})
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-mut group-hover:text-ink transition-colors" strokeWidth={1.9} />
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: TIMESHEETS (account.analytic.line) */}
          {activeTab === 'timesheets' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-[13px] font-bold text-ink">
                    Feuilles de Temps Prestées (`account.analytic.line`)
                  </h4>
                  <p className="text-[12px] text-mut">
                    Heures enregistrées et rattachées au compte analytique de l'affaire
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="text-[11.5px] font-bold px-2.5 py-1 rounded-[5px] bg-wbg text-ink border border-line">
                    Total : {order.totalHours} hrs
                  </div>
                  <div className="text-[11.5px] font-bold px-2.5 py-1 rounded-[5px] bg-wbg text-ink border border-line">
                    Valo 77,76 € : {formatCurrency(order.valuation77_76)}
                  </div>
                  <div className="text-[11.5px] font-bold px-2.5 py-1 rounded-[5px] bg-wbg text-ink border border-line">
                    Valo 90,00 € : {formatCurrency(order.valuation90)}
                  </div>
                </div>
              </div>

              {order.timesheets && order.timesheets.length > 0 ? (
                <div className="border border-line rounded-card overflow-x-auto bg-panel">
                  <table className="w-full min-w-[650px] text-left text-[12.5px] border-collapse">
                    <thead className="bg-hov text-mut text-[10.5px] uppercase font-bold tracking-[0.06em] border-b border-line select-none">
                      <tr>
                        <th className="px-[18px] py-2.5 whitespace-nowrap">Date</th>
                        <th className="px-[18px] py-2.5 whitespace-nowrap">Intervenant / Utilisateur</th>
                        <th className="px-[18px] py-2.5 min-w-[200px]">Description de la prestation</th>
                        <th className="px-[18px] py-2.5 text-right whitespace-nowrap">Heures prestées</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {order.timesheets.map((ts, idx) => {
                        const effectiveHours = ts.effective_hours !== undefined 
                          ? ts.effective_hours 
                          : ((ts.amount !== undefined && ts.amount > 0) ? -Math.abs(ts.unit_amount) : ts.unit_amount);
                        const isTransfer = effectiveHours < 0 || (ts.amount !== undefined && ts.amount > 0);

                        return (
                          <tr key={ts.id || idx} className={`hover:bg-hov transition-colors ${isTransfer ? 'bg-wbg' : ''}`}>
                            <td className="px-[18px] py-[11px] whitespace-nowrap text-mut">
                              {formatDate(ts.date)}
                            </td>
                            <td className="px-[18px] py-[11px] font-semibold text-ink whitespace-nowrap">
                              {Array.isArray(ts.user_id) ? ts.user_id[1] : (Array.isArray(ts.employee_id) ? ts.employee_id[1] : 'Collaborateur')}
                            </td>
                            <td className="px-[18px] py-[11px] text-ink">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-medium text-ink">{ts.name || 'Prestation'}</span>
                                {isTransfer && (
                                  <span className="inline-flex items-center text-[10.5px] font-bold px-2 py-0.5 rounded-[5px] bg-wbg text-mut border border-line">
                                    Transfert / Régulation d'encours
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-[18px] py-[11px] text-right font-bold whitespace-nowrap">
                              {effectiveHours < 0 ? (
                                <span className="text-ko bg-kobg px-2 py-0.5 rounded-[5px]">
                                  {formatNumber(effectiveHours, 1)} hrs
                                </span>
                              ) : (
                                <span className="text-ink bg-wbg px-2 py-0.5 rounded-[5px] border border-line">
                                  {formatNumber(effectiveHours, 1)} hrs
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-hov border-t border-line font-bold text-[12.5px]">
                      <tr>
                        <td colSpan={3} className="px-[18px] py-3 text-right text-ink">
                          Total Heures Prestées :
                        </td>
                        <td className="px-[18px] py-3 text-right text-ink whitespace-nowrap">
                          {order.totalHours} hrs
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center rounded-card bg-wbg border border-dashed border-line text-mut text-[12px]">
                  Aucune feuille de temps enregistrée pour cette affaire.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: PURCHASES (account.move.line) */}
          {activeTab === 'purchases' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-[13px] font-bold text-ink">
                    Achats Fournisseurs Facturés & Bons de Commande (`account.move.line` / `account.analytic.line`)
                  </h4>
                  <p className="text-[12px] text-mut">
                    Lignes de factures fournisseurs comptabilisées (`posted`) ou achats analytiques rattachés
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11.5px] font-bold px-2.5 py-1 rounded-[5px] bg-wbg text-mut border border-line">
                    {order.vendorBills?.length || 0} ligne(s)
                  </span>
                  <div className="text-[11.5px] font-bold px-3 py-1 rounded-[5px] bg-wbg text-ink border border-line">
                    Total Factures : {formatCurrency(vendorBillsTotal)}
                  </div>
                </div>
              </div>

              {order.vendorBills && order.vendorBills.length > 0 ? (
                <div className="border border-line rounded-card overflow-x-auto bg-panel">
                  <table className="w-full min-w-[750px] text-left text-[12.5px] border-collapse">
                    <thead className="bg-hov text-mut text-[10.5px] uppercase font-bold tracking-[0.06em] border-b border-line select-none">
                      <tr>
                        <th className="px-[18px] py-2.5 whitespace-nowrap">Date</th>
                        <th className="px-[18px] py-2.5 whitespace-nowrap">N° Pièce / Réf</th>
                        <th className="px-[18px] py-2.5 min-w-[150px]">Fournisseur</th>
                        <th className="px-[18px] py-2.5 min-w-[220px]">Libellé / Article</th>
                        <th className="px-[18px] py-2.5 text-center whitespace-nowrap">Statut</th>
                        <th className="px-[18px] py-2.5 text-right whitespace-nowrap">Montant Imputé (€ HT)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {order.vendorBills.map((bill, idx) => {
                        const isProrated = bill.prorata_percentage !== undefined && bill.prorata_percentage < 100;
                        const refText = bill.ref || (Array.isArray(bill.move_id) ? bill.move_id[1] : (Array.isArray(bill.purchase_line_id) ? bill.purchase_line_id[1] : 'Facture'));

                        return (
                          <tr key={bill.id || idx} className="hover:bg-hov transition-colors">
                            <td className="px-[18px] py-[11px] whitespace-nowrap text-mut">
                              {formatDate(bill.date)}
                            </td>
                            <td className="px-[18px] py-[11px] font-bold text-ink whitespace-nowrap">
                              {refText}
                            </td>
                            <td className="px-[18px] py-[11px] text-ink font-medium">
                              {Array.isArray(bill.partner_id) ? bill.partner_id[1] : 'Fournisseur'}
                            </td>
                            <td className="px-[18px] py-[11px] text-ink">
                              <div className="flex flex-col">
                                <span className="font-medium text-ink">{bill.name || 'Achat sous-traitance'}</span>
                                {isProrated && (
                                  <span className="text-[11px] text-mut">
                                    Ventilation analytique : {bill.prorata_percentage}% ({formatCurrency(bill.original_price_subtotal || bill.price_subtotal)})
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-[18px] py-[11px] text-center whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-bold rounded-[5px] bg-okbg text-ok">
                                <span className="w-1.5 h-1.5 rounded-full bg-ok" />
                                Comptabilisé
                              </span>
                            </td>
                            <td className="px-[18px] py-[11px] text-right font-bold text-ko whitespace-nowrap">
                              <div className="flex flex-col items-end">
                                <span>{formatCurrency(bill.price_subtotal)}</span>
                                {isProrated && (
                                  <span className="text-[11px] text-mut font-normal">
                                    ({bill.prorata_percentage}%)
                                  </span>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-hov border-t border-line font-bold text-[12.5px]">
                      <tr>
                        <td colSpan={5} className="px-[18px] py-3 text-right text-ink">
                          Total Factures Fournisseurs (€ HT) :
                        </td>
                        <td className="px-[18px] py-3 text-right text-ko whitespace-nowrap">
                          {formatCurrency(vendorBillsTotal)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center rounded-card bg-wbg border border-dashed border-line text-mut text-[12px]">
                  Aucun achat fournisseur facturé n'est actuellement rattaché à cette affaire.
                </div>
              )}
            </div>
          )}

          {/* TAB 4: PURCHASE ORDERS IN PROGRESS (purchase.order.line) */}
          {activeTab === 'purchase_orders' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-[13px] font-bold text-ink flex items-center gap-1.5">
                    <ShoppingBag className="w-4 h-4 text-mut" strokeWidth={1.9} />
                    <span>Bons de Commande Fournisseurs en Cours (`purchase.order.line`)</span>
                  </h4>
                  <p className="text-[12px] text-mut">
                    Commandes confirmées (<code className="text-ink text-[11px]">state IN ('purchase', 'done')</code>) — Reste engagé à facturer
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11.5px] font-bold px-2.5 py-1 rounded-[5px] bg-wbg text-mut border border-line">
                    {order.purchaseOrderLines?.length || 0} ligne(s)
                  </span>
                  <div className="text-[11.5px] font-bold px-3 py-1 rounded-[5px] bg-wbg text-ink border border-line">
                    Total Engagé Non Facturé : {formatCurrency(purchaseOrdersPending)}
                  </div>
                </div>
              </div>

              {order.purchaseOrderLines && order.purchaseOrderLines.length > 0 ? (
                <div className="border border-line rounded-card overflow-x-auto bg-panel">
                  <table className="w-full min-w-[900px] text-left text-[12.5px] border-collapse">
                    <thead className="bg-hov text-mut text-[10.5px] uppercase font-bold tracking-[0.06em] border-b border-line select-none">
                      <tr>
                        <th className="px-[18px] py-2.5 whitespace-nowrap">Date BDC</th>
                        <th className="px-[18px] py-2.5 whitespace-nowrap">N° Commande (PO)</th>
                        <th className="px-[18px] py-2.5 min-w-[170px]">Fournisseur</th>
                        <th className="px-[18px] py-2.5 min-w-[200px]">Article / Désignation</th>
                        <th className="px-3 py-2.5 text-center whitespace-nowrap">Qté Commandée</th>
                        <th className="px-3 py-2.5 text-center whitespace-nowrap">Qté Facturée</th>
                        <th className="px-3 py-2.5 text-center whitespace-nowrap">Reste à Facturer</th>
                        <th className="px-[18px] py-2.5 text-right whitespace-nowrap">Prix Unit. HT</th>
                        <th className="px-[18px] py-2.5 text-right whitespace-nowrap">Montant Restant (€ HT)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {order.purchaseOrderLines.map((pol, idx) => {
                        const poName = pol.order_name || (Array.isArray(pol.order_id) ? pol.order_id[1] : 'PO');
                        const partner = Array.isArray(pol.partner_id) ? pol.partner_id[1] : (typeof pol.partner_id === 'string' ? pol.partner_id : 'Fournisseur');
                        const productName = pol.name || (Array.isArray(pol.product_id) ? pol.product_id[1] : 'Article');
                        const prorata = pol.prorata_percentage ?? 100;

                        return (
                          <tr key={pol.id || idx} className="hover:bg-hov transition-colors">
                            <td className="px-[18px] py-[11px] whitespace-nowrap text-mut">
                              {formatDate(pol.date_order || pol.date_approve)}
                            </td>
                            <td className="px-[18px] py-[11px] font-bold text-ink whitespace-nowrap">
                              {poName}
                            </td>
                            <td className="px-[18px] py-[11px] text-ink font-medium">
                              {partner}
                            </td>
                            <td className="px-[18px] py-[11px] text-ink">
                              <div className="font-medium text-ink">{productName}</div>
                              {prorata < 100 && (
                                <span className="text-[11px] text-mut">
                                  Ventilation : {prorata}% sur ce dossier
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-[11px] text-center text-ink whitespace-nowrap">
                              {pol.product_qty}
                            </td>
                            <td className="px-3 py-[11px] text-center text-mut whitespace-nowrap">
                              {pol.qty_invoiced}
                            </td>
                            <td className="px-3 py-[11px] text-center font-bold text-ink whitespace-nowrap">
                              {pol.qty_to_invoice}
                            </td>
                            <td className="px-[18px] py-[11px] text-right text-mut whitespace-nowrap">
                              {formatCurrency(pol.price_unit)}
                            </td>
                            <td className="px-[18px] py-[11px] text-right font-bold text-ink whitespace-nowrap">
                              {formatCurrency(pol.amount_to_invoice)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-hov border-t border-line font-bold text-[12.5px]">
                      <tr>
                        <td colSpan={8} className="px-[18px] py-3 text-right text-ink">
                          Total Bons de Commande Fournisseurs Engagés Non Facturés (€ HT) :
                        </td>
                        <td className="px-[18px] py-3 text-right text-ink whitespace-nowrap">
                          {formatCurrency(purchaseOrdersPending)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center rounded-card bg-wbg border border-dashed border-line text-mut text-[12px]">
                  Aucun bon de commande d'achat engagé en attente de facturation pour cette affaire.
                </div>
              )}
            </div>
          )}

          {/* TAB 5: MANUAL ANALYTIC ENTRIES & PRAGMA */}
          {activeTab === 'manual_analytic' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="text-[13px] font-bold text-ink flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-mut" strokeWidth={1.9} />
                    <span>Écritures Analytiques Directes & Régulations d'Encours / Pragma (`account.analytic.line`)</span>
                  </h4>
                  <p className="text-[12px] text-mut">
                    Coûts directs saisis manuellement sans facture d'achat liée (<code className="text-ink text-[11px]">move_line_id = False</code>)
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[11.5px] font-bold px-2.5 py-1 rounded-[5px] bg-wbg text-mut border border-line">
                    {order.manualAnalyticLines?.length || 0} écriture(s)
                  </span>
                  <div className="text-[11.5px] font-bold px-3 py-1 rounded-[5px] bg-wbg text-ink border border-line">
                    Total Direct / Pragma : {formatCurrency(manualAnalyticCostsTotal)}
                  </div>
                </div>
              </div>

              {order.manualAnalyticLines && order.manualAnalyticLines.length > 0 ? (
                <div className="border border-line rounded-card overflow-x-auto bg-panel">
                  <table className="w-full min-w-[850px] text-left text-[12.5px] border-collapse">
                    <thead className="bg-hov text-mut text-[10.5px] uppercase font-bold tracking-[0.06em] border-b border-line">
                      <tr>
                        <th className="px-[18px] py-2.5 whitespace-nowrap">Date</th>
                        <th className="px-[18px] py-2.5 min-w-[180px]">Libellé / Description</th>
                        <th className="px-[18px] py-2.5 min-w-[150px]">Fournisseur / Réf</th>
                        <th className="px-[18px] py-2.5 min-w-[140px]">Compte Analytique</th>
                        <th className="px-[18px] py-2.5 text-center whitespace-nowrap">Quantité / Unité</th>
                        <th className="px-[18px] py-2.5 whitespace-nowrap">Saisie / Auteur</th>
                        <th className="px-[18px] py-2.5 text-center whitespace-nowrap">Origine Odoo</th>
                        <th className="px-[18px] py-2.5 text-right whitespace-nowrap">Coût Imputé (€ HT)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {order.manualAnalyticLines.map((mal, idx) => {
                        const isTransport = String(mal.name || '').toUpperCase().includes('TRANSPORT') ||
                          (mal.partner_id && Array.isArray(mal.partner_id) && String(mal.partner_id[1]).toUpperCase().includes('TRANSPORT'));
                        const isMaterial = !isTransport && (mal.category === 'material' || (Array.isArray(mal.account_id) && String(mal.account_id[1]).toUpperCase().includes('MOU500')));
                        const uomStr = Array.isArray(mal.product_uom_id) ? mal.product_uom_id[1] : (typeof mal.product_uom_id === 'string' ? mal.product_uom_id : '');
                        const qtyStr = mal.unit_amount && mal.unit_amount > 0 ? `${mal.unit_amount} ${uomStr || 'unités'}` : '—';
                        const partnerStr = Array.isArray(mal.partner_id) ? mal.partner_id[1] : (typeof mal.partner_id === 'string' ? mal.partner_id : '');

                        return (
                          <tr key={mal.id || idx} className="hover:bg-hov transition-colors">
                            <td className="px-[18px] py-[11px] whitespace-nowrap text-mut">
                              {formatDate(mal.date)}
                            </td>
                            <td className="px-[18px] py-[11px] font-medium text-ink">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-medium text-ink">{mal.name || 'Écriture directe'}</span>
                                {isTransport ? (
                                  <span className="inline-flex items-center text-[10.5px] font-bold px-2 py-0.5 rounded-[5px] bg-wbg text-mut border border-line">
                                    Transport / Frais
                                  </span>
                                ) : isMaterial ? (
                                  <span className="inline-flex items-center text-[10.5px] font-bold px-2 py-0.5 rounded-[5px] bg-okbg text-ok">
                                    Achat Matériel / Non-heures
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center text-[10.5px] font-bold px-2 py-0.5 rounded-[5px] bg-wbg text-ink border border-line">
                                    Régulation Pragma
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="px-[18px] py-[11px] text-mut text-[11.5px]">
                              {partnerStr ? (
                                <div>
                                  <span className="font-medium text-ink">{partnerStr}</span>
                                  {mal.ref && <span className="text-mut ml-1">({mal.ref})</span>}
                                </div>
                              ) : mal.ref ? (
                                <span className="text-mut">Réf: {mal.ref}</span>
                              ) : (
                                <span className="text-mut">—</span>
                              )}
                            </td>
                            <td className="px-[18px] py-[11px] text-mut text-[11.5px]">
                              {Array.isArray(mal.account_id) ? mal.account_id[1] : (analyticName || '—')}
                            </td>
                            <td className="px-[18px] py-[11px] text-center font-medium text-ink whitespace-nowrap">
                              {qtyStr}
                            </td>
                            <td className="px-[18px] py-[11px] text-mut whitespace-nowrap">
                              {Array.isArray(mal.user_id) ? mal.user_id[1] : (Array.isArray(mal.employee_id) ? mal.employee_id[1] : 'Manuel')}
                            </td>
                            <td className="px-[18px] py-[11px] text-center whitespace-nowrap">
                              {(() => {
                                const odooVal = mal.rawAmount !== undefined ? mal.rawAmount : -mal.amount;
                                const isPos = odooVal > 0;
                                return (
                                  <span className={`px-2 py-0.5 text-[11px] font-bold rounded-[5px] ${
                                    isPos 
                                      ? 'bg-okbg text-ok'
                                      : 'bg-wbg text-mut border border-line'
                                  }`}>
                                    {isPos ? `+${odooVal.toFixed(2)} €` : `${odooVal.toFixed(2)} €`}
                                  </span>
                                );
                              })()}
                            </td>
                            <td className="px-[18px] py-[11px] text-right font-bold whitespace-nowrap">
                              {(() => {
                                const costVal = Number(mal.amount) || 0;
                                const isDeduction = costVal < 0;
                                return (
                                  <span className={`inline-flex items-center gap-1 ${
                                    isDeduction 
                                      ? 'text-ko' 
                                      : 'text-ink'
                                  }`}>
                                    {isDeduction ? `${formatCurrency(costVal)} (déduction)` : (costVal > 0 ? `+${formatCurrency(costVal)}` : formatCurrency(0))}
                                  </span>
                                );
                              })()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot className="bg-hov border-t border-line font-bold text-[12.5px]">
                      <tr>
                        <td colSpan={7} className="px-[18px] py-3 text-right text-ink">
                          Total Direct / Pragma (€ HT) :
                        </td>
                        <td className="px-[18px] py-3 text-right text-ink whitespace-nowrap">
                          {formatCurrency(manualAnalyticCostsTotal)}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div className="p-8 text-center rounded-card bg-wbg border border-dashed border-line text-mut text-[12px]">
                  Aucune écriture analytique directe / achat matériel direct n'a été imputé sur cette affaire.
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-[18px] py-3.5 border-t border-line bg-hov flex items-center justify-between shrink-0">
          <div className="text-[12px] text-mut">
            ID Odoo : <span className="font-semibold text-ink">sale.order #{order.id}</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 text-[12px] font-bold rounded-ctl bg-ink text-panel hover:opacity-90 transition-opacity cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
