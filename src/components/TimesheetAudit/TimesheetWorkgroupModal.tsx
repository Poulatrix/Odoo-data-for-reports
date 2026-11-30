import React, { useState } from 'react';
import { 
  X, 
  Users, 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  Search, 
  Layers,
  AlertCircle,
  Star
} from 'lucide-react';
import { TimesheetWorkgroup } from '../../types/odoo';

interface TimesheetWorkgroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  workgroups: TimesheetWorkgroup[];
  onSaveWorkgroups: (groups: TimesheetWorkgroup[]) => void;
  availableEmployees: { id: number; name: string; departmentName?: string; jobTitle?: string }[];
  activeWorkgroupId: string | null;
  onSelectWorkgroup: (id: string | null) => void;
  favoriteWorkgroupId?: string | null;
  onSetFavoriteWorkgroup?: (id: string | null) => void;
}

export const TimesheetWorkgroupModal: React.FC<TimesheetWorkgroupModalProps> = ({
  isOpen,
  onClose,
  workgroups,
  onSaveWorkgroups,
  availableEmployees,
  activeWorkgroupId,
  onSelectWorkgroup,
  favoriteWorkgroupId,
  onSetFavoriteWorkgroup
}) => {
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupName, setGroupName] = useState<string>('');
  const [groupDescription, setGroupDescription] = useState<string>('');
  const [selectedEmpIds, setSelectedEmpIds] = useState<number[]>([]);
  const [searchFilter, setSearchFilter] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  // Start creating a new group
  const handleStartCreate = () => {
    setEditingGroupId('new');
    setGroupName('');
    setGroupDescription('');
    setSelectedEmpIds([]);
    setErrorMessage(null);
  };

  // Start editing existing group
  const handleStartEdit = (group: TimesheetWorkgroup) => {
    setEditingGroupId(group.id);
    setGroupName(group.name);
    setGroupDescription(group.description || '');
    setSelectedEmpIds([...group.employeeIds]);
    setErrorMessage(null);
  };

  // Save current group (create or edit)
  const handleSaveCurrentGroup = () => {
    const trimmedName = groupName.trim();
    if (!trimmedName) {
      setErrorMessage('Le nom du groupe de travail est obligatoire.');
      return;
    }

    if (selectedEmpIds.length === 0) {
      setErrorMessage('Veuillez sélectionner au moins un collaborateur.');
      return;
    }

    let updatedGroups: TimesheetWorkgroup[] = [];
    const now = new Date().toISOString();

    if (editingGroupId === 'new') {
      const newGroup: TimesheetWorkgroup = {
        id: `wg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: trimmedName,
        description: groupDescription.trim(),
        employeeIds: selectedEmpIds,
        createdAt: now,
        updatedAt: now
      };
      updatedGroups = [...workgroups, newGroup];
      onSelectWorkgroup(newGroup.id);
    } else {
      updatedGroups = workgroups.map(g => {
        if (g.id === editingGroupId) {
          return {
            ...g,
            name: trimmedName,
            description: groupDescription.trim(),
            employeeIds: selectedEmpIds,
            updatedAt: now
          };
        }
        return g;
      });
    }

    onSaveWorkgroups(updatedGroups);
    setEditingGroupId(null);
    setErrorMessage(null);
  };

  // Delete group
  const handleDeleteGroup = (groupId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updated = workgroups.filter(g => g.id !== groupId);
    onSaveWorkgroups(updated);
    if (activeWorkgroupId === groupId) {
      onSelectWorkgroup(null);
    }
    if (editingGroupId === groupId) {
      setEditingGroupId(null);
    }
    setErrorMessage(null);
  };

  // Toggle employee in selection
  const handleToggleEmployee = (id: number) => {
    if (selectedEmpIds.includes(id)) {
      setSelectedEmpIds(selectedEmpIds.filter(eId => eId !== id));
    } else {
      setSelectedEmpIds([...selectedEmpIds, id]);
    }
  };

  // Select all filtered employees
  const handleSelectAllFiltered = (filteredList: typeof availableEmployees) => {
    const ids = filteredList.map(e => e.id);
    const combined = Array.from(new Set([...selectedEmpIds, ...ids]));
    setSelectedEmpIds(combined);
  };

  // Deselect all
  const handleDeselectAll = () => {
    setSelectedEmpIds([]);
  };

  const filteredEmployees = availableEmployees.filter(emp => 
    emp.name.toLowerCase().includes(searchFilter.toLowerCase()) ||
    (emp.departmentName && emp.departmentName.toLowerCase().includes(searchFilter.toLowerCase())) ||
    (emp.jobTitle && emp.jobTitle.toLowerCase().includes(searchFilter.toLowerCase()))
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 flex items-center justify-center p-4">
      <div className="bg-panel rounded-card border border-line w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 text-ink">
        
        {/* Header */}
        <div className="px-[18px] py-3.5 border-b border-line bg-hov flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <h3 className="text-[14px] font-bold text-ink">
                Gestion des Groupes de Travail
              </h3>
              <p className="text-[11.5px] text-mut">
                Créez des équipes d'employés (Atelier Injection, Usinage, Mécanique) pour filtrer rapidement le suivi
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

        {/* Content */}
        <div className="p-[18px] max-h-[75vh] overflow-y-auto space-y-5">
          
          {editingGroupId ? (
            /* Editing / Creating Form */
            <div className="space-y-4 bg-wbg p-4 rounded-card border border-line">
              <div className="flex items-center justify-between">
                <h4 className="text-[13.5px] font-bold text-ink">
                  {editingGroupId === 'new' ? 'Créer un nouveau Groupe de Travail' : 'Modifier le Groupe de Travail'}
                </h4>
                <button
                  onClick={() => setEditingGroupId(null)}
                  className="text-[12px] font-semibold text-mut hover:text-ink cursor-pointer"
                >
                  Annuler
                </button>
              </div>

              {errorMessage && (
                <div className="p-3 rounded-ctl bg-kobg border border-line text-ko text-[12px] font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" strokeWidth={1.9} />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Group Name */}
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold text-ink block">
                  Nom du Groupe * (ex: Atelier Injection, Usinage, Mécanique)
                </label>
                <input
                  type="text"
                  placeholder="ex: Atelier Injection"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full px-3 py-2 text-[12.5px] rounded-ctl bg-panel border border-line text-ink font-semibold focus:outline-none focus:border-ink"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold text-ink block">
                  Description / Remarques (facultatif)
                </label>
                <input
                  type="text"
                  placeholder="ex: Équipe injection thermoplastique & régleurs"
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  className="w-full px-3 py-2 text-[12.5px] rounded-ctl bg-panel border border-line text-ink focus:outline-none focus:border-ink"
                />
              </div>

              {/* Employee Selection */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <label className="text-[12px] font-semibold text-ink flex items-center gap-2">
                    <span>Membres du groupe ({selectedEmpIds.length} sélectionnés)</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleSelectAllFiltered(filteredEmployees)}
                      className="text-[11.5px] font-semibold text-ink hover:underline cursor-pointer"
                    >
                      Tout cocher
                    </button>
                    <span className="text-mut">•</span>
                    <button
                      onClick={handleDeselectAll}
                      className="text-[11.5px] font-semibold text-mut hover:text-ink cursor-pointer"
                    >
                      Tout décocher
                    </button>
                  </div>
                </div>

                {/* Employee Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-mut absolute left-3 top-2.5" strokeWidth={1.9} />
                  <input
                    type="text"
                    placeholder="Filtrer les collaborateurs..."
                    value={searchFilter}
                    onChange={(e) => setSearchFilter(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-[12px] rounded-ctl bg-panel border border-line text-ink placeholder:text-mut focus:outline-none focus:border-ink"
                  />
                </div>

                {/* Employee Checkbox List */}
                <div className="max-h-48 overflow-y-auto space-y-1 p-2 bg-panel rounded-ctl border border-line">
                  {filteredEmployees.length === 0 ? (
                    <p className="text-[12px] text-mut text-center py-4">
                      Aucun collaborateur trouvé
                    </p>
                  ) : (
                    filteredEmployees.map(emp => {
                      const isChecked = selectedEmpIds.includes(emp.id);
                      return (
                        <div
                          key={emp.id}
                          onClick={() => handleToggleEmployee(emp.id)}
                          className={`flex items-center justify-between p-2 rounded-ctl text-[12px] cursor-pointer transition-colors ${
                            isChecked 
                              ? 'bg-wbg text-ink font-semibold' 
                              : 'hover:bg-hov text-ink'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              readOnly
                              className="w-4 h-4 rounded accent-[var(--ink)] border-line"
                            />
                            <span>{emp.name}</span>
                          </div>
                          {emp.jobTitle && (
                            <span className="text-[11px] text-mut font-normal">
                              {emp.jobTitle}
                            </span>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Form Action Buttons */}
              <div className="flex items-center justify-between pt-3 border-t border-line">
                {editingGroupId !== 'new' ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteGroup(editingGroupId)}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-semibold rounded-ctl text-ko hover:bg-kobg border border-line transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" strokeWidth={1.9} />
                    <span>Supprimer ce groupe</span>
                  </button>
                ) : <div />}

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEditingGroupId(null)}
                    className="px-3.5 py-1.5 text-[12px] font-semibold rounded-ctl bg-panel border border-line text-ink hover:bg-hov transition-colors cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleSaveCurrentGroup}
                    className="px-4 py-1.5 text-[12px] font-bold rounded-ctl bg-acc hover:opacity-90 text-accink transition-opacity cursor-pointer flex items-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" strokeWidth={1.9} />
                    <span>Enregistrer le groupe</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Workgroups List */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.06em] text-mut">
                  Groupes existants ({workgroups.length})
                </span>
                <button
                  onClick={handleStartCreate}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-bold rounded-ctl bg-acc hover:opacity-90 text-accink transition-opacity cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" strokeWidth={1.9} />
                  <span>Nouveau Groupe</span>
                </button>
              </div>

              {workgroups.length === 0 ? (
                <div className="p-8 text-center bg-wbg rounded-card border border-dashed border-line space-y-3">
                  <Layers className="w-7 h-7 text-mut mx-auto" strokeWidth={1.9} />
                  <p className="text-[12.5px] font-semibold text-ink">
                    Aucun groupe de travail créé pour le moment.
                  </p>
                  <button
                    onClick={handleStartCreate}
                    className="px-3.5 py-2 text-[12px] font-bold rounded-ctl bg-acc text-accink hover:opacity-90 cursor-pointer"
                  >
                    Créer un premier groupe (ex: Atelier Injection)
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {workgroups.map(group => {
                    const isSelected = activeWorkgroupId === group.id;
                    return (
                      <div
                        key={group.id}
                        className={`p-3.5 rounded-ctl border transition-colors flex items-center justify-between ${
                          isSelected
                            ? 'bg-wbg border-ink'
                            : 'bg-panel border-line hover:bg-hov'
                        }`}
                      >
                        <div 
                          className="space-y-1 cursor-pointer flex-1"
                          onClick={() => onSelectWorkgroup(isSelected ? null : group.id)}
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-[12.5px] text-ink">
                              {group.name}
                            </span>
                            <span className="px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-wbg text-mut border border-line">
                              {group.employeeIds.length} collaborateur(s)
                            </span>
                            {isSelected && (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-okbg text-ok">
                                <span className="w-1.5 h-1.5 rounded-full bg-ok" />
                                Actif
                              </span>
                            )}
                            {favoriteWorkgroupId === group.id && (
                              <span className="px-2 py-0.5 rounded-[5px] text-[11px] font-bold bg-accsoft text-accsoftink flex items-center gap-1">
                                <Star className="w-3 h-3 fill-current" strokeWidth={1.9} />
                                Favori par défaut
                              </span>
                            )}
                          </div>
                          {group.description && (
                            <p className="text-[11.5px] text-mut">
                              {group.description}
                            </p>
                          )}
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-1 ml-4">
                          {onSetFavoriteWorkgroup && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onSetFavoriteWorkgroup(group.id);
                              }}
                              className={`p-1.5 rounded-ctl transition-colors cursor-pointer ${
                                favoriteWorkgroupId === group.id
                                  ? 'text-accsoftink bg-accsoft border border-line'
                                  : 'text-mut hover:text-ink hover:bg-wbg'
                              }`}
                              title={
                                favoriteWorkgroupId === group.id
                                  ? 'Groupe favori actif au démarrage (cliquez pour retirer)'
                                  : 'Définir ce groupe comme vue favorite au démarrage'
                              }
                            >
                              <Star className={`w-3.5 h-3.5 ${favoriteWorkgroupId === group.id ? 'fill-current' : ''}`} strokeWidth={1.9} />
                            </button>
                          )}
                          <button
                            onClick={() => handleStartEdit(group)}
                            className="p-1.5 rounded-ctl text-mut hover:text-ink hover:bg-wbg transition-colors cursor-pointer"
                            title="Modifier ce groupe"
                          >
                            <Edit3 className="w-3.5 h-3.5" strokeWidth={1.9} />
                          </button>
                          <button
                            onClick={(e) => handleDeleteGroup(group.id, e)}
                            className="p-1.5 rounded-ctl text-mut hover:text-ko hover:bg-kobg transition-colors cursor-pointer"
                            title="Supprimer ce groupe"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.9} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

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
