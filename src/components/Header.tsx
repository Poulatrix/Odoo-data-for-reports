import React from 'react';
import {
  Settings,
  RefreshCw,
  Sun,
  Moon,
  FileSpreadsheet,
  Clock,
  Scale,
  BarChart3,
  LayoutDashboard,
  PackageMinus,
  Plus,
  User,
  LogOut,
} from 'lucide-react';
import { EcomiLogo } from './EcomiLogo';
import { OdooModelConfig, OdooConnectionState } from '../types/odoo';
import { SUPPORTED_MODELS } from '../data/odooModels';

interface HeaderProps {
  currentModel: OdooModelConfig;
  onSelectModel: (model: OdooModelConfig) => void;
  activeView: 'home' | 'report' | 'timesheets' | 'moulds' | 'billing' | 'wip-outflow' | 'explorer';
  onSelectView: (view: 'home' | 'report' | 'timesheets' | 'moulds' | 'billing' | 'wip-outflow' | 'explorer') => void;
  connectionState: OdooConnectionState;
  onOpenSettings: () => void;
  onOpenCustomModel: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onRefreshData: () => void;
  isRefreshing: boolean;
  cacheInfo?: { fromCache?: boolean; executionTimeMs?: number };
  userEmail?: string | null;
  userName?: string | null;
  onOpenSecurity?: () => void;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentModel,
  onSelectModel,
  activeView,
  onSelectView,
  connectionState,
  onOpenSettings,
  onOpenCustomModel,
  isDarkMode,
  onToggleDarkMode,
  onRefreshData,
  isRefreshing,
  userEmail,
  userName,
  onOpenSecurity,
  onLogout,
}) => {
  return (
    <header className="bg-panel border-b border-line sticky top-0 z-30 transition-colors">
      {/* Top Navbar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Brand */}
          <div className="flex items-center space-x-3 cursor-pointer group" onClick={() => onSelectView('home')}>
            <EcomiLogo size="md" showSubtitle={true} />
            <div className="h-7 w-px bg-line mx-1 hidden sm:block" />
            <div className="hidden sm:flex flex-col justify-center">
              <div className="flex items-center space-x-1.5">
                <span className="text-[12px] font-bold tracking-tight text-ink">
                  Portail Odoo
                </span>
                <span className="px-1.5 py-0.5 rounded-[5px] text-[10px] font-bold bg-okbg text-ok">
                  Live
                </span>
              </div>
              <p
                className="text-[10px] text-mut font-medium tracking-tight italic flex items-center gap-1 group-hover:text-ink transition-colors"
                title="« Accroche-toi à ta culotte, c'est moi qui pilote ! »"
              >
                <span>« Accroche-toi à ta culotte, c'est moi qui pilote ! »</span>
              </p>
            </div>
          </div>

          {/* Right Action Tools */}
          <div className="flex items-center space-x-2">
            <button
              id="refresh-data-btn"
              onClick={onRefreshData}
              disabled={isRefreshing}
              className="p-2 rounded-ctl text-mut hover:text-ink hover:bg-hov transition-colors border border-line cursor-pointer disabled:opacity-50"
              title="Rafraîchir les données (contourne le cache)"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-ink' : ''}`} strokeWidth={1.9} />
            </button>

            {/* Bascule Mode Jour / Mode Nuit */}
            <div
              className="flex items-center p-0.5 rounded-ctl border border-line bg-wbg"
              title={isDarkMode ? 'Mode Nuit actif (cliquer pour Mode Jour)' : 'Mode Jour actif (cliquer pour Mode Nuit)'}
            >
              <button
                type="button"
                id="toggle-light-mode-btn"
                onClick={() => isDarkMode && onToggleDarkMode()}
                className={`flex items-center space-x-1 px-2 py-1 rounded-[5px] text-xs font-semibold transition-all cursor-pointer ${
                  !isDarkMode ? 'bg-panel text-ink' : 'text-mut hover:text-ink'
                }`}
                title="Passer en Mode Jour"
              >
                <Sun className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span className="hidden md:inline text-[11px]">Jour</span>
              </button>
              <button
                type="button"
                id="toggle-dark-mode-btn"
                onClick={() => !isDarkMode && onToggleDarkMode()}
                className={`flex items-center space-x-1 px-2 py-1 rounded-[5px] text-xs font-semibold transition-all cursor-pointer ${
                  isDarkMode ? 'bg-panel text-ink' : 'text-mut hover:text-ink'
                }`}
                title="Passer en Mode Nuit"
              >
                <Moon className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span className="hidden md:inline text-[11px]">Nuit</span>
              </button>
            </div>

            {/* Bouton Paramètres Odoo */}
            <button
              id="open-settings-btn"
              onClick={onOpenSettings}
              className="flex items-center space-x-2 px-3 py-2 rounded-ctl bg-acc text-accink font-bold text-xs transition-opacity hover:opacity-90 cursor-pointer"
              title={`Paramètres Odoo (${connectionState.isDemoMode ? 'Mode Démo Sandbox' : connectionState.isConnected ? 'Connecté' : 'Non connecté'})`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  connectionState.isDemoMode ? 'bg-accink' : connectionState.isConnected ? 'bg-ok' : 'bg-ko'
                }`}
              />
              <Settings className="w-3.5 h-3.5" strokeWidth={1.9} />
              <span>Paramètres Odoo</span>
            </button>

            {userEmail && (
              <div className="flex items-center space-x-2 pl-2 border-l border-line">
                <button
                  type="button"
                  onClick={onOpenSecurity}
                  className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-ctl bg-wbg hover:bg-hov border border-line text-ink text-xs transition-colors cursor-pointer"
                  title={`Connecté en tant que ${userEmail} • Cliquer pour modifier le mot de passe`}
                >
                  <User className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                  <span className="font-semibold max-w-[150px] truncate">
                    {userName || userEmail.split('@')[0]}
                  </span>
                </button>
              </div>
            )}

            {onLogout && (
              <button
                id="logout-btn"
                onClick={onLogout}
                className="p-2 rounded-ctl text-ko hover:bg-kobg transition-colors border border-line cursor-pointer"
                title="Se déconnecter"
              >
                <LogOut className="w-4 h-4" strokeWidth={1.9} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Sub-Bar */}
      <div className="bg-app border-t border-line">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-2 overflow-x-auto no-scrollbar gap-2">
            {/* Left: Modules & Views */}
            <div className="flex items-center space-x-1">
              <button
                id="header-tab-home"
                onClick={() => onSelectView('home')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-ctl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeView === 'home'
                    ? 'bg-acc text-accink'
                    : 'text-mut hover:text-ink hover:bg-hov'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>Accueil / Dashboard</span>
              </button>

              <button
                id="header-tab-billing"
                onClick={() => onSelectView('billing')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-ctl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeView === 'billing'
                    ? 'bg-acc text-accink'
                    : 'text-mut hover:text-ink hover:bg-hov'
                }`}
              >
                <BarChart3 className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>Bilan Facturation</span>
              </button>

              <button
                id="header-tab-wip-outflow"
                onClick={() => onSelectView('wip-outflow')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-ctl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeView === 'wip-outflow'
                    ? 'bg-acc text-accink'
                    : 'text-mut hover:text-ink hover:bg-hov'
                }`}
                title="Achats et sous-traitances rattachés aux ventes facturées par mois"
              >
                <PackageMinus className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>Sorties d'Encours Achats</span>
              </button>

              <button
                id="header-tab-report"
                onClick={() => onSelectView('report')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-ctl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeView === 'report'
                    ? 'bg-acc text-accink'
                    : 'text-mut hover:text-ink hover:bg-hov'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>Affaires à Facturer</span>
              </button>

              <button
                id="header-tab-timesheets"
                onClick={() => onSelectView('timesheets')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-ctl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeView === 'timesheets'
                    ? 'bg-acc text-accink'
                    : 'text-mut hover:text-ink hover:bg-hov'
                }`}
              >
                <Clock className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>Contrôle des Pointages</span>
              </button>

              <button
                id="header-tab-moulds"
                onClick={() => onSelectView('moulds')}
                className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-ctl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activeView === 'moulds'
                    ? 'bg-acc text-accink'
                    : 'text-mut hover:text-ink hover:bg-hov'
                }`}
              >
                <Scale className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>Poids Moules Neufs</span>
              </button>

              <div className="h-4 w-px bg-line mx-1" />

              {SUPPORTED_MODELS.map((m) => {
                const isActive = activeView === 'explorer' && currentModel.id === m.id;
                return (
                  <button
                    key={m.id}
                    id={`model-tab-${m.id.replace('.', '-')}`}
                    onClick={() => {
                      onSelectView('explorer');
                      onSelectModel(m);
                    }}
                    className={`flex items-center space-x-2 px-3 py-1.5 rounded-ctl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-panel text-ink border border-line'
                        : 'text-mut hover:text-ink hover:bg-hov'
                    }`}
                  >
                    <span>{m.name}</span>
                    <span className="text-[10px] text-mut">{m.technicalName}</span>
                  </button>
                );
              })}

              <button
                id="custom-model-tab"
                onClick={() => {
                  onSelectView('explorer');
                  onOpenCustomModel();
                }}
                className="flex items-center space-x-1 px-2.5 py-1.5 rounded-ctl text-xs font-semibold text-mut hover:text-ink hover:bg-hov border border-dashed border-line transition-colors cursor-pointer"
                title="Interroger un autre modèle technique Odoo (ex: stock.picking, mrp.production)"
              >
                <Plus className="w-3 h-3" strokeWidth={1.9} />
                <span>Autre Modèle Odoo</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
