import React, { useState, useMemo } from 'react';
import {
  X,
  Search,
  Check,
  RotateCcw,
  SlidersHorizontal,
  User,
  CheckSquare,
  Square,
  MoveUp,
  MoveDown
} from 'lucide-react';
import { OdooModelConfig, OdooFieldDefinition } from '../../types/odoo';

interface ColumnCustomizerModalProps {
  isOpen: boolean;
  onClose: () => void;
  modelConfig: OdooModelConfig;
  allAvailableFields: { key: string; def?: OdooFieldDefinition }[];
  visibleColumns: string[];
  onApplyColumns: (newColumns: string[]) => void;
  onResetColumns: () => void;
  userIdentifier: string;
  isCustomized: boolean;
}

export const ColumnCustomizerModal: React.FC<ColumnCustomizerModalProps> = ({
  isOpen,
  onClose,
  modelConfig,
  allAvailableFields,
  visibleColumns,
  onApplyColumns,
  onResetColumns,
  userIdentifier,
  isCustomized
}) => {
  const [selectedCols, setSelectedCols] = useState<string[]>(visibleColumns);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'selected' | 'unselected'>('all');
  const [saveSuccessNotice, setSaveSuccessNotice] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setSelectedCols(visibleColumns);
      setSearchQuery('');
      setCategoryFilter('all');
    }
  }, [isOpen, visibleColumns]);

  const filteredFields = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    return allAvailableFields.filter(({ key, def }) => {
      const label = (def?.string || key).toLowerCase();
      const techName = key.toLowerCase();
      const type = (def?.type || 'char').toLowerCase();
      const matchesSearch = !q || label.includes(q) || techName.includes(q) || type.includes(q);

      if (!matchesSearch) return false;

      const isSelected = selectedCols.includes(key);
      if (categoryFilter === 'selected' && !isSelected) return false;
      if (categoryFilter === 'unselected' && isSelected) return false;

      return true;
    });
  }, [allAvailableFields, searchQuery, categoryFilter, selectedCols]);

  if (!isOpen) return null;

  const handleToggleColumn = (key: string) => {
    if (selectedCols.includes(key)) {
      if (selectedCols.length <= 1) return;
      setSelectedCols(selectedCols.filter(c => c !== key));
    } else {
      setSelectedCols([...selectedCols, key]);
    }
  };

  const handleSelectAll = () => {
    setSelectedCols(allAvailableFields.map(f => f.key));
  };

  const handleDeselectAll = () => {
    const firstDef = modelConfig.defaultFields?.[0] || 'name';
    setSelectedCols([firstDef]);
  };

  const handleMoveColumn = (index: number, direction: 'up' | 'down') => {
    const newIdx = direction === 'up' ? index - 1 : index + 1;
    if (newIdx < 0 || newIdx >= selectedCols.length) return;

    const copy = [...selectedCols];
    const temp = copy[index];
    copy[index] = copy[newIdx];
    copy[newIdx] = temp;
    setSelectedCols(copy);
  };

  const handleSaveAndApply = () => {
    onApplyColumns(selectedCols);
    setSaveSuccessNotice(true);
    setTimeout(() => {
      setSaveSuccessNotice(false);
      onClose();
    }, 400);
  };

  const handleResetToDefault = () => {
    const defs = modelConfig.defaultFields && modelConfig.defaultFields.length > 0
      ? modelConfig.defaultFields
      : ['id', 'name'];
    setSelectedCols(defs);
    onResetColumns();
    setSaveSuccessNotice(true);
    setTimeout(() => {
      setSaveSuccessNotice(false);
      onClose();
    }, 400);
  };

  const renderTypeBadge = (type?: string) => {
    const t = type === 'boolean' ? 'bool' : (type || 'char');
    return (
      <span className="inline-flex items-center px-1.5 py-0.5 rounded-[4px] text-[10.5px] font-bold bg-wbg text-mut border border-line">
        {t}
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40">
      <div className="bg-panel rounded-card border border-line w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">

        {/* Modal Header */}
        <div className="px-[18px] py-3.5 border-b border-line flex items-center justify-between bg-hov">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <SlidersHorizontal className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[14px] font-bold text-ink">
                  Personnalisation des Colonnes
                </h3>
                <span className="px-2 py-0.5 text-[10.5px] font-bold rounded-[4px] bg-wbg text-mut border border-line">
                  {modelConfig.technicalName}
                </span>
              </div>
              <p className="text-[11.5px] font-medium text-mut flex items-center gap-1.5 mt-0.5">
                <User className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                <span>Configuration sauvegardée pour : <strong className="text-ink">{userIdentifier}</strong></span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center rounded-ctl text-mut hover:text-ink hover:bg-wbg transition-colors cursor-pointer shrink-0"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" strokeWidth={1.9} />
          </button>
        </div>

        {/* Toolbar with Search, Category Filter, and Counts */}
        <div className="px-[18px] py-3.5 border-b border-line bg-panel space-y-3">

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">

            {/* Search */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-mut pointer-events-none" strokeWidth={1.9} />
              <input
                id="column-customizer-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher une colonne par nom ou champ..."
                className="w-full h-[34px] pl-9 pr-8 text-[12.5px] rounded-ctl border border-line bg-app text-ink placeholder:text-mut focus:outline-none focus:border-ink"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mut hover:text-ink cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" strokeWidth={1.9} />
                </button>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="inline-flex items-center p-0.5 bg-wbg border border-line rounded-ctl shrink-0">
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className={`px-2.5 py-1 text-[11.5px] rounded-[5px] font-semibold transition-colors cursor-pointer ${
                  categoryFilter === 'all'
                    ? 'bg-ink text-panel'
                    : 'text-mut hover:text-ink'
                }`}
              >
                Toutes ({allAvailableFields.length})
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('selected')}
                className={`px-2.5 py-1 text-[11.5px] rounded-[5px] font-semibold transition-colors cursor-pointer ${
                  categoryFilter === 'selected'
                    ? 'bg-ink text-panel'
                    : 'text-mut hover:text-ink'
                }`}
              >
                Actives ({selectedCols.length})
              </button>
              <button
                type="button"
                onClick={() => setCategoryFilter('unselected')}
                className={`px-2.5 py-1 text-[11.5px] rounded-[5px] font-semibold transition-colors cursor-pointer ${
                  categoryFilter === 'unselected'
                    ? 'bg-ink text-panel'
                    : 'text-mut hover:text-ink'
                }`}
              >
                Masquées ({allAvailableFields.length - selectedCols.length})
              </button>
            </div>

          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center justify-between text-[12px]">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleSelectAll}
                className="text-ink font-semibold hover:underline flex items-center gap-1 cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                <span>Tout sélectionner</span>
              </button>
              <span className="text-mut">•</span>
              <button
                type="button"
                onClick={handleDeselectAll}
                className="text-mut hover:text-ink flex items-center gap-1 cursor-pointer font-medium"
              >
                <Square className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>Désélectionner tout</span>
              </button>
            </div>

            <div className="flex items-center gap-1 text-mut text-[12px]">
              <span>Sélection : </span>
              <strong className="text-ink font-bold">
                {selectedCols.length}
              </strong>
              <span>/ {allAvailableFields.length} colonnes</span>
            </div>
          </div>

        </div>

        {/* Scrollable Column Selection List */}
        <div className="px-[18px] py-3 overflow-y-auto max-h-[380px] divide-y divide-line">
          {filteredFields.length === 0 ? (
            <div className="py-12 text-center text-mut space-y-1">
              <Search className="w-6 h-6 mx-auto text-mut" strokeWidth={1.9} />
              <p className="text-[12.5px] font-bold text-ink">
                Aucun champ ne correspond à votre recherche
              </p>
              <p className="text-[11.5px] text-mut">
                Essayez d&apos;effacer le mot-clé ou de changer le filtre.
              </p>
            </div>
          ) : (
            filteredFields.map(({ key, def }) => {
              const isSelected = selectedCols.includes(key);
              const isDefault = modelConfig.defaultFields?.includes(key);
              const orderIndex = selectedCols.indexOf(key);

              return (
                <div
                  key={key}
                  onClick={() => handleToggleColumn(key)}
                  className={`py-2 px-2.5 rounded-ctl flex items-center justify-between transition-colors cursor-pointer select-none ${
                    isSelected
                      ? 'bg-hov'
                      : 'hover:bg-hov'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">

                    {/* Checkbox */}
                    <div className={`w-4 h-4 rounded-[4px] flex items-center justify-center border transition-colors shrink-0 ${
                      isSelected
                        ? 'bg-acc border-acc text-accink'
                        : 'border-line bg-panel'
                    }`}>
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>

                    {/* Field Labels */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[12.5px] ${
                          isSelected
                            ? 'text-ink font-bold'
                            : 'text-ink font-medium'
                        }`}>
                          {def?.string || key}
                        </span>

                        {isDefault && (
                          <span className="px-1.5 py-0.5 rounded-[4px] text-[10px] font-bold bg-wbg text-mut">
                            Défaut
                          </span>
                        )}

                        {def?.required && (
                          <span className="text-[11px] text-ko font-bold" title="Champ obligatoire">
                            *
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] font-medium text-mut">
                          {key}
                        </span>
                        {def?.relation && (
                          <span className="text-[11px] font-medium text-mut">
                            → {def.relation}
                          </span>
                        )}
                      </div>
                    </div>

                  </div>

                  {/* Right side: Type Badge and Reorder arrows */}
                  <div className="flex items-center gap-2 shrink-0 ml-2">
                    {renderTypeBadge(def?.type)}

                    {isSelected && (
                      <div className="flex items-center gap-1 pl-1" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          disabled={orderIndex === 0}
                          onClick={() => handleMoveColumn(orderIndex, 'up')}
                          className="w-6 h-6 flex items-center justify-center rounded-ctl text-mut hover:text-ink hover:bg-wbg disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                          title="Déplacer vers la gauche"
                        >
                          <MoveUp className="w-3.5 h-3.5" strokeWidth={1.9} />
                        </button>
                        <button
                          type="button"
                          disabled={orderIndex === selectedCols.length - 1}
                          onClick={() => handleMoveColumn(orderIndex, 'down')}
                          className="w-6 h-6 flex items-center justify-center rounded-ctl text-mut hover:text-ink hover:bg-wbg disabled:opacity-25 cursor-pointer disabled:cursor-not-allowed"
                          title="Déplacer vers la droite"
                        >
                          <MoveDown className="w-3.5 h-3.5" strokeWidth={1.9} />
                        </button>
                      </div>
                    )}
                  </div>

                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-[18px] py-3.5 border-t border-line bg-hov flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">

          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={handleResetToDefault}
              className="px-3 py-1.5 text-[12px] font-semibold rounded-ctl border border-line bg-panel text-ink hover:bg-wbg transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Restaurer les colonnes par défaut fournies par le modèle"
            >
              <RotateCcw className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
              <span>Rétablir par défaut</span>
            </button>

            {isCustomized && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] bg-okbg text-ok text-[11px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-ok" />
                <span>Configuration personnalisée active</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-[12px] font-semibold rounded-ctl bg-panel border border-line text-ink hover:bg-wbg transition-colors cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleSaveAndApply}
              className="px-3.5 py-2 text-[12.5px] font-bold rounded-ctl bg-acc text-accink hover:opacity-90 transition-opacity flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" strokeWidth={2} />
              <span>{saveSuccessNotice ? 'Enregistré !' : 'Appliquer & Sauvegarder'}</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
