import React, { useState } from 'react';
import { 
  X, 
  Info, 
  PackagePlus, 
  PackageMinus, 
  Clock, 
  Scale, 
  FileSpreadsheet, 
  Search
} from 'lucide-react';

interface CalculationRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CalculationRulesModal: React.FC<CalculationRulesModalProps> = ({
  isOpen,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<'all' | 'inflow' | 'outflow' | 'uninvoiced' | 'timesheets' | 'moulds'>('all');
  const [search, setSearch] = useState('');

  if (!isOpen) return null;

  const rules = [
    {
      id: 'inflow',
      category: 'inflow',
      title: "Augmentation de l'Encours (Achats engagés du mois)",
      icon: PackagePlus,
      formula: "Somme (Montant HT commandé - Montant HT déjà facturé) sur commandes d'achat >= 500 €",
      details: [
        "Seules les commandes d'achat avec un total >= 500 € HT sont additionnées à l'encours.",
        "Si le montant total de la commande d'achat est strictement inférieur à 500 €, elle est exclue.",
        "Tous les achats passés dans le mois civil qui n'ont pas encore été facturés sont pris en compte.",
        "Si une commande d'achat fait l'objet d'une facture fournisseur partielle, seul le delta résiduel non facturé est comptabilisé."
      ]
    },
    {
      id: 'outflow',
      category: 'outflow',
      title: "Sorties d'Encours Achats (Ventes facturées du mois)",
      icon: PackageMinus,
      formula: "Somme des achats et sous-traitances rattachés aux affaires facturées aux clients",
      details: [
        "Filtre les factures clients (out_invoice) émises sur le mois civil sélectionné.",
        "Identifie le compte analytique et l'affaire correspondante.",
        "Extrait l'ensemble des factures d'achat fournisseurs (in_invoice) rattachées à cette affaire pour déboucler l'encours.",
        "Calcule la marge brute et le taux de marge débouclé en temps réel."
      ]
    },
    {
      id: 'uninvoiced',
      category: 'uninvoiced',
      title: "Affaires à Facturer & Rentabilité Réelle",
      icon: FileSpreadsheet,
      formula: "Marge = Ventes HT - (Heures x 77,76 € + Factures Fournisseurs + Écritures Directes inversées)",
      details: [
        "Valorisation horaire : Coût interne à 77,76 €/h et valorisation commerciale à 90,00 €/h.",
        "Écritures directes et Pragma : Inversion du signe de la valeur pour correspondre au coût effectif (une écriture de 125 000 € se déduit des coûts et améliore la marge).",
        "Engagements BDC : Commandes d'achat confirmées en attente de facturation fournisseur.",
        "Possibilité d'exporter le bilan figé rétroactivement à n'importe quelle date du passé."
      ]
    },
    {
      id: 'timesheets',
      category: 'timesheets',
      title: "Contrôle des Pointages Matriciels (Audit RH)",
      icon: Clock,
      formula: "Taux de conformité = (Jours conformes / Jours ouvrés travaillés) x 100",
      details: [
        "Matrice quotidienne des collaborateurs sur la période sélectionnée.",
        "Vérifie la complétude journalière (minimum requis d'heures prestées ou congés déclarés).",
        "Action de déclaration d'absence ou congé en masse pour régulariser les anomalies."
      ]
    },
    {
      id: 'moulds',
      category: 'moulds',
      title: "Poids des Moules Neufs (Contrôle Logistique)",
      icon: Scale,
      formula: "Détection des anomalies si Poids net / Poids brut = 0 kg sur articles de moules neufs",
      details: [
        "Scanne les lignes de commandes de vente étiquetées ou typées 'Moule neuf'.",
        "Alerte immédiate lorsque le poids n'a pas été renseigné par le bureau d'études ou l'atelier.",
        "Lien direct vers la fiche article et la commande Odoo pour saisie rapide."
      ]
    }
  ];

  const filteredRules = rules.filter(r => {
    if (activeTab !== 'all' && r.category !== activeTab) return false;
    if (!search) return true;
    const s = search.toLowerCase();
    return r.title.toLowerCase().includes(s) || r.details.some(d => d.toLowerCase().includes(s));
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-150" onClick={onClose}>
      <div 
        className="w-full max-w-2xl bg-panel rounded-card border border-line flex flex-col max-h-[85vh] overflow-hidden text-ink"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-[18px] py-3.5 border-b border-line bg-hov">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Info className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <h3 className="text-[14px] font-bold text-ink">
                Règles de Calcul & Formules Métier
              </h3>
              <p className="text-[11.5px] text-mut mt-0.5">
                Documentation des règles de gestion appliquées dans le cockpit Ecomi Drive.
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

        {/* Search & Tabs */}
        <div className="px-[18px] py-3 border-b border-line bg-panel flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar w-full sm:w-auto p-0.5 rounded-ctl border border-line bg-wbg">
            {[
              { id: 'all', label: 'Toutes' },
              { id: 'inflow', label: 'Encours Achats' },
              { id: 'uninvoiced', label: 'Affaires' },
              { id: 'timesheets', label: 'Pointages' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-1 rounded-[5px] text-[11.5px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-ink text-panel'
                    : 'text-mut hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-48">
            <Search className="w-3.5 h-3.5 text-mut absolute left-2.5 top-2.5" strokeWidth={1.9} />
            <input
              type="text"
              placeholder="Rechercher une règle..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-[12px] rounded-ctl bg-wbg border border-line text-ink placeholder:text-mut focus:outline-none focus:border-ink"
            />
          </div>
        </div>

        {/* Content list */}
        <div className="flex-1 overflow-y-auto p-[18px] space-y-3">
          {filteredRules.map((rule) => {
            const Icon = rule.icon;
            return (
              <div 
                key={rule.id}
                className="p-4 rounded-card border border-line bg-panel space-y-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" strokeWidth={1.9} />
                  </div>
                  <h4 className="text-[13.5px] font-bold text-ink">
                    {rule.title}
                  </h4>
                </div>

                <div className="p-2.5 rounded-ctl bg-wbg border border-line text-[12px] text-ink font-semibold">
                  {rule.formula}
                </div>

                <ul className="space-y-1.5 pt-0.5 text-[12px] text-mut">
                  {rule.details.map((d, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-ink shrink-0 mt-1.5" />
                      <span className="leading-relaxed">{d}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="px-[18px] py-3.5 border-t border-line bg-hov flex justify-end">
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
