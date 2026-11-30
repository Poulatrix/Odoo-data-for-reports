import React, { useState } from 'react';
import { 
  ShieldCheck, 
  Lock, 
  Mail, 
  User, 
  ArrowRight, 
  Eye, 
  EyeOff, 
  KeyRound, 
  Sparkles, 
  CheckCircle2, 
  AlertCircle,
  Server,
  RefreshCw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface LoginPageProps {
  onExploreDemo?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onExploreDemo }) => {
  const { signIn, signUp, resetPassword, setDemoMode } = useAuth();

  const [isRegister, setIsRegister] = useState(false);
  const [isForgotPassword, setIsForgotPassword] = useState(false);
  
  // Default SaaS reference credentials as requested
  const [email, setEmail] = useState('hubert.n@ecomi.eu');
  const [password, setPassword] = useState('Ecomi123*');
  const [displayName, setDisplayName] = useState('Nicolas Hubert (Ecomi)');
  const [showPassword, setShowPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      if (isForgotPassword) {
        if (!email.trim()) {
          setErrorMsg('Veuillez renseigner votre adresse email.');
          setLoading(false);
          return;
        }
        await resetPassword(email.trim());
        setSuccessMsg('Un lien de réinitialisation a été envoyé à votre adresse email.');
        setLoading(false);
        return;
      }

      if (isRegister) {
        if (!email.trim() || !password) {
          setErrorMsg('Veuillez remplir tous les champs obligatoires.');
          setLoading(false);
          return;
        }
        if (password.length < 6) {
          setErrorMsg('Le mot de passe doit comporter au moins 6 caractères.');
          setLoading(false);
          return;
        }
        await signUp(email.trim(), password, displayName.trim());
        setSuccessMsg('Compte créé avec succès ! Chargement de votre espace...');
      } else {
        if (!email.trim() || !password) {
          setErrorMsg('Veuillez saisir votre email et votre mot de passe.');
          setLoading(false);
          return;
        }
        
        try {
          await signIn(email.trim(), password);
        } catch (signInErr: any) {
          const code = signInErr.code || '';
          // If the account does not exist yet on initial run, automatically provision/register it
          if (
            (code === 'auth/user-not-found' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') &&
            email.trim().toLowerCase() === 'hubert.n@ecomi.eu'
          ) {
            try {
              await signUp(email.trim(), password, displayName.trim() || 'Nicolas Hubert (Ecomi)');
              setSuccessMsg('Compte initialisé et connecté avec succès !');
              return;
            } catch (signUpErr: any) {
              throw signUpErr;
            }
          } else {
            throw signInErr;
          }
        }
      }
    } catch (err: any) {
      console.error('Erreur authentification:', err);
      let message = 'Une erreur est survenue lors de la connexion.';
      const code = err.code || '';
      if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential' || code === 'auth/invalid-login-credentials') {
        message = 'Email ou mot de passe incorrect.';
      } else if (code === 'auth/email-already-in-use') {
        message = 'Cette adresse email est déjà associée à un compte. Veuillez vous connecter.';
      } else if (code === 'auth/invalid-email') {
        message = 'Format d\'adresse email invalide.';
      } else if (code === 'auth/weak-password') {
        message = 'Le mot de passe doit comporter au moins 6 caractères.';
      } else if (err.message) {
        message = err.message;
      }
      setErrorMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAccess = () => {
    setDemoMode(true);
    if (onExploreDemo) {
      onExploreDemo();
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-app text-ink">
      <div className="w-full max-w-md">
        
        {/* Brand Header */}
        <div className="text-center mb-6 space-y-2.5">
          <div className="mx-auto w-48 h-[84px] rounded-card bg-white border border-line overflow-hidden flex items-center justify-center">
            <img
              src="/assets/aistudio/odoo-data-report_0b974500.png"
              alt="Logo Odoo Data Report - Ecomi Drive"
              className="w-full h-full object-cover object-center"
            />
          </div>
          <h1 className="text-[21px] font-extrabold tracking-[-0.02em] text-ink">
            Ecomi Drive
          </h1>
          <p className="text-[12px] text-mut font-medium max-w-xs mx-auto">
            « Accroche-toi à ta culotte, c'est moi qui pilote ! »
          </p>
        </div>

        {/* Auth Card */}
        <div className="bg-panel border border-line rounded-card p-6 sm:p-7">
          
          {/* Header switch Login / Register */}
          {!isForgotPassword && (
            <div className="flex items-center p-1 bg-wbg rounded-ctl border border-line mb-5">
              <button
                type="button"
                onClick={() => {
                  setIsRegister(false);
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`flex-1 py-2 text-[12px] font-bold rounded-[5px] transition-colors cursor-pointer ${
                  !isRegister
                    ? 'bg-ink text-panel'
                    : 'text-mut hover:text-ink'
                }`}
              >
                Se connecter
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsRegister(true);
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className={`flex-1 py-2 text-[12px] font-bold rounded-[5px] transition-colors cursor-pointer ${
                  isRegister
                    ? 'bg-ink text-panel'
                    : 'text-mut hover:text-ink'
                }`}
              >
                Créer un compte
              </button>
            </div>
          )}

          {isForgotPassword && (
            <div className="mb-5 flex items-center justify-between pb-3 border-b border-line">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-ink" strokeWidth={1.9} />
                <h2 className="text-[14px] font-bold text-ink">Réinitialiser le mot de passe</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsForgotPassword(false);
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className="text-[12px] font-semibold text-ink hover:underline cursor-pointer"
              >
                Retour
              </button>
            </div>
          )}

          {/* Notifications */}
          {errorMsg && (
            <div className="mb-4 p-3 rounded-ctl bg-kobg border border-line text-ko text-[12px] font-semibold flex items-start gap-2 animate-in fade-in duration-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-ko mt-0.5" strokeWidth={1.9} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 rounded-ctl bg-okbg border border-line text-ok text-[12px] font-semibold flex items-start gap-2 animate-in fade-in duration-200">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-ok mt-0.5" strokeWidth={1.9} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {isRegister && !isForgotPassword && (
              <div>
                <label className="block text-[12px] font-semibold text-ink mb-1.5">
                  Nom complet / Collaborateur
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-2.5 text-mut" strokeWidth={1.9} />
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Ex: Nicolas Hubert"
                    className="w-full pl-9 pr-3 py-2 bg-wbg border border-line rounded-ctl text-[12.5px] text-ink placeholder:text-mut focus:outline-none focus:border-ink transition-colors"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-[12px] font-semibold text-ink mb-1.5">
                Adresse Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-2.5 text-mut" strokeWidth={1.9} />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nom@entreprise.com"
                  className="w-full pl-9 pr-3 py-2 bg-wbg border border-line rounded-ctl text-[12.5px] text-ink placeholder:text-mut focus:outline-none focus:border-ink transition-colors"
                />
              </div>
            </div>

            {!isForgotPassword && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[12px] font-semibold text-ink">
                    Mot de passe
                  </label>
                  {!isRegister && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotPassword(true);
                        setErrorMsg(null);
                        setSuccessMsg(null);
                      }}
                      className="text-[11px] font-semibold text-mut hover:text-ink hover:underline transition-colors cursor-pointer"
                    >
                      Mot de passe oublié ?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-2.5 text-mut" strokeWidth={1.9} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    className="w-full pl-9 pr-10 py-2 bg-wbg border border-line rounded-ctl text-[12.5px] text-ink placeholder:text-mut focus:outline-none focus:border-ink transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-mut hover:text-ink cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.9} /> : <Eye className="w-4 h-4" strokeWidth={1.9} />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-2.5 px-4 bg-acc hover:opacity-90 text-accink text-[12.5px] font-bold rounded-ctl transition-opacity flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <RefreshCw className="w-4 h-4 animate-spin" strokeWidth={1.9} />
              ) : (
                <>
                  <span>
                    {isForgotPassword
                      ? 'Envoyer le lien de réinitialisation'
                      : isRegister
                      ? 'Créer mon compte sécurisé'
                      : 'Accéder à mon espace Odoo'}
                  </span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.9} />
                </>
              )}
            </button>

          </form>

          {/* Sandbox Demo Quick Access */}
          <div className="mt-5 pt-4 border-t border-line text-center">
            <p className="text-[11.5px] text-mut mb-2">
              Vous souhaitez tester l'application sans identifiant ?
            </p>
            <button
              type="button"
              onClick={handleDemoAccess}
              className="w-full py-2 px-3 bg-panel hover:bg-hov text-ink rounded-ctl text-[12px] font-semibold border border-line transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-mut" strokeWidth={1.9} />
              <span>Tester en Mode Sandbox Démonstration</span>
            </button>
          </div>

          {/* Security Guarantee Badges */}
          <div className="mt-5 pt-4 border-t border-line grid grid-cols-2 gap-2 text-[11px] font-medium text-mut">
            <div className="flex items-center gap-1.5 bg-wbg p-2 rounded-ctl border border-line">
              <ShieldCheck className="w-4 h-4 text-ok shrink-0" strokeWidth={1.9} />
              <span>Row-Level Security (RLS)</span>
            </div>
            <div className="flex items-center gap-1.5 bg-wbg p-2 rounded-ctl border border-line">
              <Server className="w-4 h-4 text-ink shrink-0" strokeWidth={1.9} />
              <span>Exécution XML-RPC Serveur</span>
            </div>
          </div>

        </div>

        {/* Footer info */}
        <p className="text-center text-[11px] text-mut mt-4">
          Vos identifiants d'API Odoo sont isolés dans la base de données et ne sont jamais stockés en clair dans le localStorage.
        </p>

      </div>
    </div>
  );
};
