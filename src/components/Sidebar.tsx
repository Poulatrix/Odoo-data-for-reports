import React from 'react';
import {
  LayoutDashboard,
  BarChart3,
  PackageMinus,
  FileSpreadsheet,
  Clock,
  Scale,
  Info,
  Sun,
  Moon,
  LogOut,
  Database,
  X
} from 'lucide-react';
import { OdooConnectionState } from '../types/odoo';

export interface NavBadges {
  uninvoicedOrdersCount?: number;
  timesheetAnomaliesCount?: number;
  mouldAnomaliesCount?: number;
}

interface SidebarProps {
  activeView: 'home' | 'report' | 'timesheets' | 'moulds' | 'billing' | 'wip-outflow' | 'explorer';
  onSelectView: (view: 'home' | 'report' | 'timesheets' | 'moulds' | 'billing' | 'wip-outflow' | 'explorer') => void;
  connectionState: OdooConnectionState;
  badges?: NavBadges;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  userName?: string | null;
  userEmail?: string | null;
  onOpenRulesModal: () => void;
  onOpenSettings: () => void;
  onOpenSecurity?: () => void;
  onLogout?: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  connectionState,
  badges = {} as NavBadges,
  isDarkMode,
  onToggleDarkMode,
  userName = 'Nicolas Hubert',
  onOpenRulesModal,
  onOpenSecurity,
  onLogout,
  isOpenMobile = false,
  onCloseMobile
}) => {
  const navItems = [
    {
      id: 'home' as const,
      label: 'Accueil / Dashboard',
      icon: LayoutDashboard,
      count: undefined as number | undefined,
      countLabel: undefined as string | undefined,
      isAnomaly: false
    },
    {
      id: 'billing' as const,
      label: 'Bilan Facturation',
      icon: BarChart3,
      count: undefined as number | undefined,
      countLabel: undefined as string | undefined,
      isAnomaly: false
    },
    {
      id: 'wip-outflow' as const,
      label: "Sorties d'Encours",
      icon: PackageMinus,
      count: undefined as number | undefined,
      countLabel: undefined as string | undefined,
      isAnomaly: false
    },
    {
      id: 'report' as const,
      label: 'Affaires à Facturer',
      icon: FileSpreadsheet,
      count: badges.uninvoicedOrdersCount,
      countLabel: badges.uninvoicedOrdersCount ? String(badges.uninvoicedOrdersCount) : undefined,
      isAnomaly: false
    },
    {
      id: 'timesheets' as const,
      label: 'Contrôle Pointages',
      icon: Clock,
      count: badges.timesheetAnomaliesCount,
      countLabel: badges.timesheetAnomaliesCount ? `${badges.timesheetAnomaliesCount} NOK` : undefined,
      isAnomaly: true
    },
    {
      id: 'moulds' as const,
      label: 'Poids Moules Neufs',
      icon: Scale,
      count: badges.mouldAnomaliesCount,
      countLabel: badges.mouldAnomaliesCount ? String(badges.mouldAnomaliesCount) : undefined,
      isAnomaly: true
    }
  ];

  // User initials for square avatar
  const initials = userName
    ? userName.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
    : 'NH';

  const sidebarContent = (
    <aside className="w-[236px] h-full flex flex-col justify-between bg-sb border-r border-sbline select-none">
      {/* Top Part: Logo & Navigation */}
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto no-scrollbar px-3.5 py-4">
        {/* Brand Header */}
        <div className="flex items-center justify-between pb-5 pt-0.5 gap-2">
          <div
            onClick={() => {
              onSelectView('home');
              onCloseMobile?.();
            }}
            className="flex items-center gap-2.5 cursor-pointer group min-w-0"
          >
            <div className="w-[54px] h-[34px] rounded-ctl bg-white border border-line overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src="/assets/aistudio/odoo-data-report_0b974500.png"
                alt="Odoo Data Report Logo"
                className="w-full h-full object-cover object-center"
              />
            </div>

            <div className="flex flex-col min-w-0 leading-none">
              <span className="text-[15px] font-extrabold tracking-tight text-ink truncate">
                Ecomi Drive
              </span>
              <span className="text-[9.5px] font-bold uppercase tracking-[0.08em] text-mut mt-1 truncate">
                ERP · ODOO
              </span>
            </div>
          </div>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-ctl text-mut hover:text-ink hover:bg-sbhov cursor-pointer"
              aria-label="Fermer le menu"
            >
              <X className="w-4 h-4" strokeWidth={1.9} />
            </button>
          )}
        </div>

        {/* Section Label */}
        <div className="px-2 pb-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-mut">
            Menu principal
          </span>
        </div>

        {/* Nav Links */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const hasCount = item.count !== undefined && item.count > 0 && item.countLabel;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onCloseMobile?.();
                }}
                className={`w-full min-h-[34px] flex items-center justify-between px-2.5 py-2 gap-2.5 rounded-ctl text-[13px] font-semibold transition-colors cursor-pointer text-left ${
                  isActive
                    ? 'bg-acc text-accink'
                    : 'text-sbink hover:text-ink hover:bg-sbhov'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? 'text-accink' : 'text-mut'}`}
                    strokeWidth={1.9}
                  />
                  <span className="truncate">{item.label}</span>
                </div>
                {hasCount && (
                  <span
                    className={`shrink-0 px-1.5 py-0.5 rounded-[4px] text-[10.5px] font-bold leading-none ${
                      item.isAnomaly
                        ? 'bg-kobg text-ko'
                        : isActive
                        ? 'bg-panel/80 text-ink'
                        : 'bg-wbg text-mut'
                    }`}
                  >
                    {item.countLabel}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Discreet Secondary Link to Odoo Technical Explorer */}
        <div className="mt-4 pt-3 border-t border-sbline">
          <button
            type="button"
            onClick={() => {
              onSelectView('explorer');
              onCloseMobile?.();
            }}
            className={`w-full min-h-[34px] flex items-center justify-between px-2.5 py-2 gap-2.5 rounded-ctl text-[13px] font-semibold transition-colors cursor-pointer text-left ${
              activeView === 'explorer'
                ? 'bg-acc text-accink'
                : 'text-sbink hover:text-ink hover:bg-sbhov'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Database
                className={`w-4 h-4 shrink-0 ${activeView === 'explorer' ? 'text-accink' : 'text-mut'}`}
                strokeWidth={1.9}
              />
              <span className="truncate">Explorateur Odoo</span>
            </div>
            <span
              className={`shrink-0 px-1.5 py-0.5 rounded-[4px] text-[10.5px] font-bold leading-none ${
                activeView === 'explorer' ? 'bg-panel/80 text-ink' : 'bg-wbg text-mut'
              }`}
            >
              v17
            </span>
          </button>
        </div>
      </div>

      {/* Bottom Part: Portail Odoo Live & User Profile */}
      <div className="p-3.5 border-t border-sbline space-y-3 shrink-0">
        {/* Portail Odoo Live Card */}
        <div className="p-2.5 rounded-card bg-panel border border-line space-y-2">
          <div className="flex items-center gap-2">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                connectionState.isConnected ? 'bg-ok' : 'bg-ko'
              }`}
            />
            <span className="text-[12px] font-bold text-ink truncate">
              Portail Odoo Live
            </span>
          </div>

          <p className="text-[11px] font-medium text-mut leading-snug">
            {connectionState.isDemoMode
              ? "Mode Sandbox (Données d'exemple Odoo 17)."
              : "Connecté en direct au serveur ERP d'usine."}
          </p>

          <button
            type="button"
            onClick={onOpenRulesModal}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-ctl bg-wbg hover:bg-hov border border-line text-ink text-[12px] font-semibold transition-colors cursor-pointer"
          >
            <Info className="w-4 h-4 text-mut" strokeWidth={1.9} />
            <span>Règles de calcul</span>
          </button>
        </div>

        {/* User Profile Bar with Dark Mode Toggle & Logout */}
        <div className="pt-2.5 border-t border-sbline flex items-center justify-between gap-2">
          <div
            onClick={onOpenSecurity}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer group flex-1"
            title="Profil utilisateur • Modifier mot de passe"
          >
            <div className="w-[30px] h-[30px] rounded-ctl bg-acc text-accink font-bold text-[11px] flex items-center justify-center shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-[13px] font-semibold text-ink truncate">
                {userName}
              </p>
              <p className="text-[10.5px] font-medium text-mut truncate">
                Ecomi Admin
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="w-[30px] h-[30px] flex items-center justify-center rounded-ctl border border-line bg-panel text-mut hover:text-ink hover:bg-hov transition-colors cursor-pointer"
              title={isDarkMode ? 'Passer en Mode Jour' : 'Passer en Mode Nuit'}
              aria-label={isDarkMode ? 'Passer en Mode Jour' : 'Passer en Mode Nuit'}
            >
              {isDarkMode ? (
                <Sun className="w-4 h-4" strokeWidth={1.9} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.9} />
              )}
            </button>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="w-[30px] h-[30px] flex items-center justify-center rounded-ctl border border-line bg-panel text-mut hover:text-ko hover:bg-kobg transition-colors cursor-pointer"
                title="Se déconnecter"
                aria-label="Se déconnecter"
              >
                <LogOut className="w-4 h-4" strokeWidth={1.9} />
              </button>
            )}
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop Fixed Left Sidebar */}
      <div className="hidden lg:block fixed inset-y-0 left-0 z-40 w-[236px]">
        {sidebarContent}
      </div>

      {/* Mobile Drawer Backdrop & Sidebar */}
      {isOpenMobile && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-ink/40 transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="relative flex-1 flex flex-col max-w-[236px] w-full">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
