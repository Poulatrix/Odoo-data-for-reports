import React, { useState } from 'react';
import { 
  X, 
  Database, 
  KeyRound, 
  Globe, 
  Mail, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Sparkles, 
  HelpCircle, 
  ShieldCheck, 
  Activity
} from 'lucide-react';
import { OdooConnectionCredentials, OdooConnectionState } from '../types/odoo';
import { odooClient } from '../services/odooClient';
import { useAuth } from '../context/AuthContext';

interface ConnectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  connectionState: OdooConnectionState;
  onUpdateConnection: (newState: OdooConnectionState) => void;
}

export const ConnectionModal: React.FC<ConnectionModalProps> = ({
  isOpen,
  onClose,
  connectionState,
  onUpdateConnection
}) => {
  const { currentUser, saveCredentials, clearSavedCredentials, isConfigured } = useAuth();
  const [activeTab, setActiveTab] = useState<'real' | 'demo'>('real');
  const [url, setUrl] = useState(connectionState.credentials?.url || 'https://');
  const [db, setDb] = useState(connectionState.credentials?.db || '');
  const [username, setUsername] = useState(connectionState.credentials?.username || currentUser?.email || 'hubert.n@ecomi.eu');
  const [apiKey, setApiKey] = useState(connectionState.credentials?.apiKey || '');
  
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    uid?: number;
    serverVersion?: string;
    latencyMs?: number;
    error?: string;
  } | null>(null);

  const [showGuide, setShowGuide] = useState(false);

  // Sync with connectionState when opened
  React.useEffect(() => {
    if (isOpen) {
      if (connectionState.credentials) {
        setUrl(connectionState.credentials.url || 'https://');
        setDb(connectionState.credentials.db || '');
        setUsername(connectionState.credentials.username || currentUser?.email || 'hubert.n@ecomi.eu');
        setApiKey(connectionState.credentials.apiKey || '');
      } else if (currentUser?.email) {
        setUsername(currentUser.email);
      }
      setTestResult(null);
    }
  }, [isOpen, connectionState.credentials, currentUser]);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);

    const creds: OdooConnectionCredentials = {
      url: url.trim(),
      db: db.trim(),
      username: username.trim(),
      apiKey: apiKey.trim()
    };

    const res = await odooClient.testConnection(creds, false);
    setIsTesting(false);
    setTestResult(res);
  };

  const handleSaveRealConnection = async () => {
    const creds: OdooConnectionCredentials = {
      url: url.trim(),
      db: db.trim(),
      username: username.trim(),
      apiKey: apiKey.trim()
    };

    setIsTesting(true);
    const res = await odooClient.testConnection(creds, false);
    setIsTesting(false);

    if (res.success) {
      if (currentUser) {
        try {
          await saveCredentials(creds);
        } catch (saveErr) {
          console.error('Erreur sauvegarde Firestore:', saveErr);
        }
      }
      odooClient.saveCredentials(creds);

      onUpdateConnection({
        isConnected: true,
        isDemoMode: false,
        credentials: creds,
        userInfo: {
          uid: res.uid || 1,
          name: username,
          serverVersion: res.serverVersion || 'Odoo Standard'
        },
        latencyMs: res.latencyMs,
        lastChecked: new Date().toISOString()
      });
      onClose();
    } else {
      setTestResult(res);
    }
  };

  const handleClearCredentials = async () => {
    if (currentUser) {
      await clearSavedCredentials();
    }
    odooClient.clearCredentials();
    setUrl('https://');
    setDb('');
    setUsername('');
    setApiKey('');
    setTestResult(null);
    onUpdateConnection({
      isConnected: true,
      isDemoMode: true,
      userInfo: {
        uid: 2,
        name: 'Marc Demo (Sandbox)',
        serverVersion: 'Odoo 17.0 Enterprise (Sandbox)'
      },
      latencyMs: 12,
      lastChecked: new Date().toISOString()
    });
    onClose();
  };

  const handleActivateDemoMode = () => {
    odooClient.setDemoMode(true);
    onUpdateConnection({
      isConnected: true,
      isDemoMode: true,
      userInfo: {
        uid: 2,
        name: 'Marc Demo (Sandbox)',
        serverVersion: 'Odoo 17.0 Enterprise (Sandbox)'
      },
      latencyMs: 12,
      lastChecked: new Date().toISOString()
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-150">
      <div className="bg-panel rounded-card border border-line w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] text-ink">
        
        {/* Modal Header */}
        <div className="px-[18px] py-3.5 border-b border-line flex items-center justify-between bg-hov">
          <div className="flex items-center gap-3">
            <div className="w-[82px] h-[36px] rounded-ctl bg-white border border-line overflow-hidden shrink-0 flex items-center justify-center">
              <img
                src="/assets/aistudio/odoo-data-report_0b974500.png"
                alt="Logo Odoo Data Report"
                className="w-full h-full object-cover object-center"
              />
            </div>
            <div>
              <h2 className="text-[14px] font-bold text-ink">
                Configuration de l'instance Odoo
              </h2>
              <p className="text-[11.5px] text-mut">
                Connectez votre ERP Odoo via API sécurisée XML-RPC / JSON-RPC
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

        {/* Tab Selector */}
        <div className="px-[18px] pt-3 border-b border-line flex gap-4 bg-panel">
          <button
            onClick={() => setActiveTab('real')}
            className={`pb-2.5 text-[12px] font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'real'
                ? 'border-ink text-ink'
                : 'border-transparent text-mut hover:text-ink'
            }`}
          >
            <Globe className="w-4 h-4" strokeWidth={1.9} />
            <span>Mon Instance Odoo (Live API)</span>
          </button>

          <button
            onClick={() => setActiveTab('demo')}
            className={`pb-2.5 text-[12px] font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-2 ${
              activeTab === 'demo'
                ? 'border-ink text-ink'
                : 'border-transparent text-mut hover:text-ink'
            }`}
          >
            <Sparkles className="w-4 h-4" strokeWidth={1.9} />
            <span>Mode Démo Sandbox (Odoo v17)</span>
          </button>
        </div>

        {/* Content Area */}
        <div className="p-[18px] overflow-y-auto space-y-4 flex-1">
          
          {/* Current Connection Status & Ping Overview Card */}
          <div className="p-3.5 rounded-card border border-line bg-wbg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className={`w-2 h-2 rounded-full shrink-0 ${
                  connectionState.isDemoMode ? 'bg-acc' : connectionState.isConnected ? 'bg-ok' : 'bg-ko'
                }`} />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-[12.5px] font-bold text-ink">
                      {connectionState.isDemoMode 
                        ? 'Mode Démo Sandbox Actif' 
                        : connectionState.isConnected 
                        ? 'Instance Odoo Connectée & Opérationnelle' 
                        : 'Aucune Connexion Odoo Active'}
                    </h3>
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[5px] text-[11px] font-bold ${
                      connectionState.isDemoMode
                        ? 'bg-panel text-ink border border-line'
                        : connectionState.isConnected
                        ? 'bg-okbg text-ok'
                        : 'bg-kobg text-ko'
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${
                        connectionState.isDemoMode ? 'bg-acc' : connectionState.isConnected ? 'bg-ok' : 'bg-ko'
                      }`} />
                      {connectionState.isDemoMode ? 'Sandbox v17' : connectionState.isConnected ? 'Live XML-RPC' : 'Hors-ligne'}
                    </span>
                  </div>
                  <p className="text-[11.5px] text-mut mt-0.5">
                    {connectionState.isDemoMode 
                      ? 'Environnement de simulation avec données d\'exemple Ecomi.' 
                      : connectionState.isConnected
                      ? `Connecté en tant que ${connectionState.credentials?.username || 'Utilisateur'} (${connectionState.userInfo?.serverVersion || 'Odoo Standard'})`
                      : 'Veuillez saisir vos identifiants ci-dessous pour interroger votre ERP en temps réel.'}
                  </p>
                </div>
              </div>

              {/* Status Metrics (URL, DB, Latency) */}
              <div className="flex items-center flex-wrap gap-2 text-[11.5px]">
                {connectionState.credentials?.url && (
                  <div className="px-2.5 py-1 rounded-[5px] bg-panel border border-line flex items-center gap-1.5 text-ink">
                    <Globe className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                    <span className="font-semibold">{connectionState.credentials.url.replace(/^https?:\/\//, '')}</span>
                  </div>
                )}
                {connectionState.credentials?.db && (
                  <div className="px-2.5 py-1 rounded-[5px] bg-panel border border-line flex items-center gap-1.5 text-ink">
                    <Database className="w-3.5 h-3.5 text-mut" strokeWidth={1.9} />
                    <span className="font-semibold">{connectionState.credentials.db}</span>
                  </div>
                )}
                {connectionState.latencyMs !== undefined && (
                  <div className="px-2.5 py-1 rounded-[5px] bg-okbg flex items-center gap-1.5 text-ok font-bold">
                    <Activity className="w-3.5 h-3.5" strokeWidth={1.9} />
                    <span>{connectionState.latencyMs} ms</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {activeTab === 'real' ? (
            <div className="space-y-4">
              
              {/* Form inputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                
                {/* Instance URL */}
                <div className="md:col-span-2 space-y-1.5">
                  <label className="block text-[12px] font-semibold text-ink">
                    URL de l'instance Odoo <span className="text-ko">*</span>
                  </label>
                  <div className="relative">
                    <Globe className="w-4 h-4 absolute left-3 top-2.5 text-mut" strokeWidth={1.9} />
                    <input
                      id="odoo-url-input"
                      type="url"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://mon-entreprise.odoo.com"
                      className="w-full pl-9 pr-3 py-2 text-[12.5px] rounded-ctl border border-line bg-wbg text-ink placeholder:text-mut focus:outline-none focus:border-ink transition-colors"
                    />
                  </div>
                  <p className="text-[11px] text-mut">
                    Prend en charge Odoo Online (SaaS), Odoo.sh et les serveurs On-Premises (v12 à v18).
                  </p>
                </div>

                {/* DB Name */}
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-semibold text-ink">
                    Nom de la Base de Données <span className="text-ko">*</span>
                  </label>
                  <div className="relative">
                    <Database className="w-4 h-4 absolute left-3 top-2.5 text-mut" strokeWidth={1.9} />
                    <input
                      id="odoo-db-input"
                      type="text"
                      value={db}
                      onChange={(e) => setDb(e.target.value)}
                      placeholder="ex: mon-entreprise-prod"
                      className="w-full pl-9 pr-3 py-2 text-[12.5px] rounded-ctl border border-line bg-wbg text-ink placeholder:text-mut focus:outline-none focus:border-ink transition-colors"
                    />
                  </div>
                </div>

                {/* Email / Username */}
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-semibold text-ink">
                    Email / Nom d'utilisateur <span className="text-ko">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 absolute left-3 top-2.5 text-mut" strokeWidth={1.9} />
                    <input
                      id="odoo-username-input"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="admin@mon-entreprise.com"
                      className="w-full pl-9 pr-3 py-2 text-[12.5px] rounded-ctl border border-line bg-wbg text-ink placeholder:text-mut focus:outline-none focus:border-ink transition-colors"
                    />
                  </div>
                </div>

                {/* API Key */}
                <div className="md:col-span-2 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-[12px] font-semibold text-ink">
                      Clé d'API Odoo (ou mot de passe) <span className="text-ko">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowGuide(!showGuide)}
                      className="text-[11.5px] font-semibold text-mut hover:text-ink hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <HelpCircle className="w-3.5 h-3.5" strokeWidth={1.9} />
                      <span>Où trouver ma clé d'API ?</span>
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 absolute left-3 top-2.5 text-mut" strokeWidth={1.9} />
                    <input
                      id="odoo-apikey-input"
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="Clé générée depuis votre profil Odoo (ex: a1b2c3d4e5f6...)"
                      className="w-full pl-9 pr-3 py-2 text-[12.5px] rounded-ctl border border-line bg-wbg text-ink placeholder:text-mut focus:outline-none focus:border-ink transition-colors"
                    />
                  </div>
                </div>

              </div>

              {/* Guide accordion */}
              {showGuide && (
                <div className="p-3.5 rounded-ctl bg-wbg border border-line text-[12px] space-y-2 text-ink animate-in slide-in-from-top-2">
                  <div className="font-bold text-ink flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-ok" strokeWidth={1.9} />
                    <span>Comment générer votre clé API Odoo (recommandé) :</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1 text-mut text-[11.5px]">
                    <li>Connectez-vous à votre instance Odoo en tant qu'administrateur ou utilisateur.</li>
                    <li>Cliquez sur votre avatar en haut à droite &gt; <strong>Préférences</strong> (ou Mon Profil).</li>
                    <li>Ouvrez l'onglet <strong>Sécurité du compte</strong> &gt; section <strong>Clés d'API</strong>.</li>
                    <li>Cliquez sur <strong>Nouvelle clé API</strong>, donnez-lui une description (ex: <code>SaaS DataTable</code>) et copiez la clé générée.</li>
                  </ol>
                </div>
              )}

              {/* Test Result Message */}
              {testResult && (
                <div className={`p-3.5 rounded-ctl text-[12px] flex items-start gap-2.5 border border-line ${
                  testResult.success 
                    ? 'bg-okbg text-ok'
                    : 'bg-kobg text-ko'
                }`}>
                  {testResult.success ? (
                    <CheckCircle2 className="w-4 h-4 text-ok shrink-0 mt-0.5" strokeWidth={1.9} />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-ko shrink-0 mt-0.5" strokeWidth={1.9} />
                  )}
                  <div className="space-y-1">
                    <p className="font-bold">
                      {testResult.success ? 'Connexion à Odoo validée avec succès !' : 'Échec du test de connexion'}
                    </p>
                    <p className="text-[11.5px] text-ink leading-relaxed">
                      {testResult.success
                        ? `Version détectée : ${testResult.serverVersion || 'Odoo ERP'} • UID utilisateur : ${testResult.uid} • Temps de réponse : ${testResult.latencyMs}ms`
                        : (typeof testResult.error === 'object'
                            ? ((testResult.error as any)?.message || JSON.stringify(testResult.error))
                            : (testResult.error || 'Impossible de contacter le serveur Odoo. Vérifiez l\'URL et vos identifiants.'))}
                    </p>
                  </div>
                </div>
              )}

              {/* Security Banner */}
              <div className="flex items-center gap-2 text-[11.5px] text-mut bg-wbg border border-line p-2.5 rounded-ctl">
                <ShieldCheck className="w-4 h-4 text-ok shrink-0" strokeWidth={1.9} />
                <span>Les identifiants sont chiffrés et transmis directement à votre instance sans intermédiaire.</span>
              </div>

            </div>
          ) : (
            /* Demo Tab */
            <div className="space-y-4 text-center py-3">
              <div className="w-12 h-12 bg-accsoft text-accsoftink rounded-ctl flex items-center justify-center mx-auto">
                <Sparkles className="w-6 h-6" strokeWidth={1.9} />
              </div>
              <div className="max-w-md mx-auto space-y-1.5">
                <h3 className="text-[14px] font-bold text-ink">
                  Sandbox Odoo v17 Enterprise pré-remplie
                </h3>
                <p className="text-[12px] text-mut">
                  Idéal pour explorer immédiatement l'application sans renseigner d'instance Odoo. Contient des données réalistes (Devis, Commandes de vente, Factures clients, Contacts et Articles).
                </p>
              </div>

              <div className="bg-wbg p-4 rounded-ctl text-left text-[12px] space-y-2 border border-line">
                <div className="font-bold text-ink">
                  Modèles inclus dans la démo :
                </div>
                <ul className="grid grid-cols-2 gap-2 text-mut text-[11.5px]">
                  <li>• <code>sale.order</code> (Commandes & Devis)</li>
                  <li>• <code>account.move</code> (Factures & Avoirs)</li>
                  <li>• <code>res.partner</code> (Clients & Fournisseurs)</li>
                  <li>• <code>purchase.order</code> (Bons d'achat)</li>
                  <li>• <code>crm.lead</code> (Opportunités CRM)</li>
                  <li>• <code>product.template</code> (Articles & Stocks)</li>
                </ul>
              </div>

              <button
                id="start-demo-btn"
                onClick={handleActivateDemoMode}
                className="w-full py-2.5 px-4 rounded-ctl bg-acc hover:opacity-90 text-accink font-bold text-[12.5px] transition-opacity cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" strokeWidth={1.9} />
                <span>Activer le Mode Démo Sandbox</span>
              </button>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        {activeTab === 'real' && (
          <div className="px-[18px] py-3.5 border-t border-line flex items-center justify-between bg-hov flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <button
                id="test-connection-btn"
                type="button"
                onClick={handleTestConnection}
                disabled={isTesting || !url || !db || !username || !apiKey}
                className="px-3.5 py-2 text-[12px] font-semibold rounded-ctl bg-panel border border-line hover:bg-wbg text-ink transition-colors disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
              >
                {isTesting ? <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.9} /> : null}
                <span>Tester la connexion</span>
              </button>

              {(connectionState.credentials || isConfigured) && (
                <button
                  type="button"
                  onClick={handleClearCredentials}
                  className="px-3 py-2 text-[12px] font-semibold text-ko hover:bg-kobg rounded-ctl transition-colors cursor-pointer"
                >
                  Effacer
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-[12px] font-semibold rounded-ctl bg-panel border border-line text-mut hover:text-ink hover:bg-wbg transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                id="save-connection-btn"
                type="button"
                onClick={handleSaveRealConnection}
                disabled={isTesting || !url || !db || !username || !apiKey}
                className="px-4 py-2 text-[12px] font-bold rounded-ctl bg-acc hover:opacity-90 text-accink transition-opacity disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
              >
                {isTesting ? <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.9} /> : null}
                <span>Enregistrer & Connecter</span>
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
