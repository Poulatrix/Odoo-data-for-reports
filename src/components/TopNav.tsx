import React, { useState, useEffect } from 'react';
import {
  Search,
  RefreshCw,
  Bell,
  Settings,
  Menu,
  X
} from 'lucide-react';
import { OdooConnectionState } from '../types/odoo';
import { NavBadges } from './Sidebar';

interface TopNavProps {
  activeView?: 'home' | 'report' | 'timesheets' | 'moulds' | 'billing' | 'wip-outflow' | 'explorer';
  onOpenMobileMenu: () => void;
  onRefreshData: () => void;
  isRefreshing: boolean;
  onOpenSettings: () => void;
  onOpenRulesModal: () => void;
  connectionState: OdooConnectionState;
  badges?: NavBadges;
  onSearchGlobal?: (query: string) => void;
  globalSearchQuery?: string;
}

const VIEW_META: Record<
  NonNullable<TopNavProps['activeView']>,
  { title: string; subtitle: string }
> = {
  home: {
    title: 'Tableau de bord',
    subtitle: 'Consolidation temps réel des affaires, encours, pointages et logistique'
  },
  billing: {
    title: 'Bilan Facturation',
    subtitle: 'Ventes facturées, sorties d’encours achats et marge mensuelle'
  },
  'wip-outflow': {
    title: "Sorties d'Encours",
    subtitle: 'Achats et sous-traitances rattachés aux facturations clients'
  },
  report: {
    title: 'Affaires à Facturer',
    subtitle: 'Commandes ouvertes, valorisation des heures et marge prévisionnelle'
  },
  timesheets: {
    title: 'Contrôle Pointages',
    subtitle: 'Matrice journalière des heures et suivi des anomalies RH'
  },
  moulds: {
    title: 'Poids Moules Neufs',
    subtitle: 'Contrôle logistique des masses saisies sur les commandes récentes'
  },
  explorer: {
    title: 'Explorateur Odoo',
    subtitle: 'Consultation directe des modèles et enregistrements Odoo v17'
  }
};

export const TopNav: React.FC<TopNavProps> = ({
  activeView = 'home',
  onOpenMobileMenu,
  onRefreshData,
  isRefreshing,
  onOpenSettings,
  onOpenRulesModal,
  connectionState,
  badges = {} as NavBadges,
  onSearchGlobal,
  globalSearchQuery = ''
}) => {
  const [searchValue, setSearchValue] = useState(globalSearchQuery);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    setSearchValue(globalSearchQuery);
  }, [globalSearchQuery]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setSearchValue(val);
    onSearchGlobal?.(val);
  };

  const handleClearSearch = () => {
    setSearchValue('');
    onSearchGlobal?.('');
  };

  const meta = VIEW_META[activeView] || VIEW_META.home;
  const mouldAnomalies = badges.mouldAnomaliesCount ?? 2;
  const timesheetAnomalies = badges.timesheetAnomaliesCount ?? 8;
  const hasAlerts = mouldAnomalies > 0 || timesheetAnomalies > 0;

  return (
    <header className="sticky top-0 z-30 bg-app border-b border-line transition-colors">
      <div className="px-4 sm:px-7 py-3 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Mobile Menu Trigger + Page Title (h1) & Subtitle */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            className="lg:hidden w-[34px] h-[34px] flex items-center justify-center rounded-ctl border border-line bg-panel text-mut hover:text-ink hover:bg-hov transition-colors cursor-pointer shrink-0"
            title="Ouvrir le menu"
            aria-label="Ouvrir le menu"
          >
            <Menu className="w-4 h-4" strokeWidth={1.9} />
          </button>

          {/* Compact Logo visible on mobile/tablet when sidebar is collapsed */}
          <div className="lg:hidden w-[50px] h-[34px] rounded-ctl bg-white border border-line overflow-hidden shrink-0 flex items-center justify-center">
            <img
              src="/assets/aistudio/odoo-data-report_0b974500.png"
              alt="Odoo Data Report Logo"
              className="w-full h-full object-cover object-center"
            />
          </div>

          <div className="min-w-0">
            <h1 className="text-[21px] font-extrabold tracking-[-0.02em] text-ink leading-tight truncate">
              {meta.title}
            </h1>
            <p className="text-[12px] font-medium text-mut truncate mt-0.5">
              {meta.subtitle}
              <span className="hidden sm:inline">
                {' '}· {connectionState.isDemoMode ? 'Mode Sandbox' : 'Odoo ERP Connecté'}
              </span>
            </p>
          </div>
        </div>

        {/* Right: Global Search + Synchro Odoo + Bell + Settings */}
        <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
          {/* Search Input */}
          <div className="relative flex-1 sm:flex-initial min-w-[230px] sm:w-[250px] lg:w-[280px]">
            <Search
              className="w-4 h-4 text-mut absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.9}
            />
            <input
              type="text"
              value={searchValue}
              onChange={handleSearchChange}
              placeholder="Recherche globale (N° affaire, moule, client)..."
              className="w-full h-[34px] pl-9 pr-8 text-[12.5px] font-medium rounded-ctl bg-panel border border-line text-ink placeholder:text-mut focus:outline-none focus:border-ink transition-colors"
            />
            {searchValue && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-mut hover:text-ink cursor-pointer"
                aria-label="Effacer la recherche"
              >
                <X className="w-3.5 h-3.5" strokeWidth={1.9} />
              </button>
            )}
          </div>

          {/* Primary Action: Synchro Odoo */}
          <button
            type="button"
            onClick={onRefreshData}
            disabled={isRefreshing}
            className="h-[34px] inline-flex items-center gap-2 px-3.5 rounded-ctl bg-acc text-accink text-[12.5px] font-bold hover:opacity-90 transition-opacity cursor-pointer disabled:opacity-50 shrink-0"
            title="Forcer la synchronisation avec les tables Odoo"
          >
            <RefreshCw
              className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
              strokeWidth={1.9}
            />
            <span className="hidden sm:inline">Synchro Odoo</span>
          </button>

          {/* Notifications / Alerts Bell Square Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className="w-[34px] h-[34px] flex items-center justify-center rounded-ctl border border-line bg-panel text-mut hover:text-ink hover:bg-hov transition-colors relative cursor-pointer"
              title="Centre de notifications & alertes"
              aria-label="Centre de notifications & alertes"
            >
              <Bell className="w-4 h-4" strokeWidth={1.9} />
              {hasAlerts && (
                <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-ko" />
              )}
            </button>

            {/* Notification Dropdown Popover */}
            {showNotifications && (
              <div
                className="absolute right-0 mt-2 w-80 rounded-card bg-panel border border-line p-4 z-50"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between pb-3 border-b border-line">
                  <span className="text-[13px] font-bold text-ink">Alertes Odoo Live</span>
                  <button
                    type="button"
                    onClick={() => setShowNotifications(false)}
                    className="w-6 h-6 flex items-center justify-center rounded-ctl text-mut hover:text-ink hover:bg-hov cursor-pointer"
                    aria-label="Fermer"
                  >
                    <X className="w-3.5 h-3.5" strokeWidth={1.9} />
                  </button>
                </div>

                <div className="py-3 space-y-2.5">
                  <div className="flex items-start gap-2.5 text-[12px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-ko shrink-0 mt-1.5" />
                    <div>
                      <p className="font-semibold text-ink">
                        {mouldAnomalies} anomalies de poids moules
                      </p>
                      <p className="text-[11px] font-medium text-mut">
                        Poids à 0 kg sur commandes récentes.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5 text-[12px]">
                    <span className="w-1.5 h-1.5 rounded-full bg-ko shrink-0 mt-1.5" />
                    <div>
                      <p className="font-semibold text-ink">Pointages RH à valider</p>
                      <p className="text-[11px] font-medium text-mut">
                        {timesheetAnomalies} collaborateurs avec heures incomplètes.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="pt-2.5 border-t border-line">
                  <button
                    type="button"
                    onClick={() => {
                      setShowNotifications(false);
                      onOpenRulesModal();
                    }}
                    className="w-full py-1.5 px-3 rounded-ctl bg-wbg hover:bg-hov border border-line text-[12px] font-semibold text-ink transition-colors cursor-pointer"
                  >
                    Consulter les règles de calcul
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Odoo Settings Square Button */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-[34px] h-[34px] flex items-center justify-center rounded-ctl border border-line bg-panel text-mut hover:text-ink hover:bg-hov transition-colors cursor-pointer"
            title="Paramètres de connexion Odoo"
            aria-label="Paramètres de connexion Odoo"
          >
            <Settings className="w-4 h-4" strokeWidth={1.9} />
          </button>
        </div>
      </div>
    </header>
  );
};
