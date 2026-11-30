import React, { useState } from 'react';
import { X, Search, Layers, ArrowRight } from 'lucide-react';
import { OdooModelConfig } from '../types/odoo';

interface CustomModelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectCustomModel: (modelConfig: OdooModelConfig) => void;
}

const COMMON_SUGGESTIONS = [
  { id: 'stock.picking', name: 'Bons de Livraison & Réceptions', category: 'Inventaire', icon: 'Package' },
  { id: 'project.task', name: 'Tâches Projets', category: 'Projets', icon: 'CheckSquare' },
  { id: 'hr.employee', name: 'Employés & Collaborateurs', category: 'Contacts', icon: 'Users' },
  { id: 'mrp.production', name: 'Ordres de Fabrication (OF)', category: 'Inventaire', icon: 'Settings' },
  { id: 'account.payment', name: 'Paiements Clients & Fournisseurs', category: 'Comptabilité', icon: 'Euro' },
  { id: 'event.event', name: 'Événements & Billetterie', category: 'CRM', icon: 'Calendar' }
];

export const CustomModelModal: React.FC<CustomModelModalProps> = ({
  isOpen,
  onClose,
  onSelectCustomModel
}) => {
  const [modelTechnicalName, setModelTechnicalName] = useState('');
  const [modelDisplayName, setModelDisplayName] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modelTechnicalName.trim()) return;

    const technical = modelTechnicalName.trim().toLowerCase();
    const display = modelDisplayName.trim() || technical;

    const customModel: OdooModelConfig = {
      id: technical,
      name: display,
      technicalName: technical,
      category: 'Inventaire',
      icon: 'Layers',
      description: `Modèle technique Odoo ${technical}`,
      defaultFields: ['name', 'create_date', 'write_date'],
      defaultSort: { field: 'id', direction: 'desc' }
    };

    onSelectCustomModel(customModel);
    onClose();
  };

  const handleSelectSuggestion = (sug: typeof COMMON_SUGGESTIONS[0]) => {
    const customModel: OdooModelConfig = {
      id: sug.id,
      name: sug.name,
      technicalName: sug.id,
      category: sug.category as any,
      icon: sug.icon,
      description: `Modèle standard Odoo ${sug.id}`,
      defaultFields: ['name', 'create_date'],
      defaultSort: { field: 'id', direction: 'desc' }
    };
    onSelectCustomModel(customModel);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-150">
      <div className="bg-panel rounded-card border border-line w-full max-w-lg overflow-hidden flex flex-col text-ink">
        
        {/* Header */}
        <div className="px-[18px] py-3.5 border-b border-line flex items-center justify-between bg-hov">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <h3 className="text-[14px] font-bold text-ink">
                Explorer un autre modèle Odoo
              </h3>
              <p className="text-[11.5px] text-mut">
                Saisissez le nom technique de n'importe quel modèle Odoo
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

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-[18px] space-y-4">
          <div className="space-y-1.5">
            <label className="block text-[12px] font-semibold text-ink">
              Nom technique du modèle Odoo <span className="text-ko">*</span>
            </label>
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-mut" strokeWidth={1.9} />
              <input
                type="text"
                value={modelTechnicalName}
                onChange={(e) => setModelTechnicalName(e.target.value)}
                placeholder="ex: stock.picking, mrp.production, project.task"
                className="w-full pl-9 pr-3 py-2 text-[12.5px] rounded-ctl border border-line bg-wbg text-ink placeholder:text-mut focus:outline-none focus:border-ink"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[12px] font-semibold text-ink">
              Nom d'affichage personnalisé (facultatif)
            </label>
            <input
              type="text"
              value={modelDisplayName}
              onChange={(e) => setModelDisplayName(e.target.value)}
              placeholder="ex: Livraisons & Réceptions"
              className="w-full px-3 py-2 text-[12.5px] rounded-ctl border border-line bg-wbg text-ink placeholder:text-mut focus:outline-none focus:border-ink"
            />
          </div>

          {/* Quick Suggestions */}
          <div className="pt-1">
            <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut block mb-2">
              Modèles courants
            </span>
            <div className="grid grid-cols-2 gap-2">
              {COMMON_SUGGESTIONS.map((sug) => (
                <button
                  key={sug.id}
                  type="button"
                  onClick={() => handleSelectSuggestion(sug)}
                  className="p-2.5 text-left rounded-ctl border border-line bg-wbg hover:bg-hov hover:border-ink transition-colors text-[12px] cursor-pointer group"
                >
                  <div className="font-semibold text-ink flex items-center justify-between gap-1">
                    <span className="truncate">{sug.name}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-mut group-hover:text-ink transition-transform group-hover:translate-x-0.5 shrink-0" strokeWidth={1.9} />
                  </div>
                  <div className="text-[11px] font-semibold text-mut mt-0.5">
                    {sug.id}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-4 flex justify-end gap-2 border-t border-line">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-[12px] font-semibold rounded-ctl bg-panel border border-line text-mut hover:text-ink hover:bg-hov transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!modelTechnicalName.trim()}
              className="px-4 py-2 text-[12px] font-bold rounded-ctl bg-acc hover:opacity-90 text-accink transition-opacity disabled:opacity-50 cursor-pointer"
            >
              Charger le modèle
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};
