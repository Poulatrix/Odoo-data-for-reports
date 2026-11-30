import React, { useState } from 'react';
import { 
  X, 
  KeyRound, 
  Lock, 
  User as UserIcon, 
  Mail, 
  CheckCircle2, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Shield, 
  Send
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface SecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const SecurityModal: React.FC<SecurityModalProps> = ({ isOpen, onClose }) => {
  const { currentUser, updateUserPassword, updateProfileName, resetPassword } = useAuth();

  const [displayName, setDisplayName] = useState(currentUser?.displayName || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Reset form when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setDisplayName(currentUser?.displayName || '');
      setNewPassword('');
      setConfirmPassword('');
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      if (displayName.trim() && displayName.trim() !== currentUser?.displayName) {
        await updateProfileName(displayName.trim());
      }

      if (newPassword) {
        if (newPassword.length < 6) {
          setErrorMsg('Le nouveau mot de passe doit comporter au moins 6 caractères.');
          setLoading(false);
          return;
        }
        if (newPassword !== confirmPassword) {
          setErrorMsg('Les deux mots de passe ne correspondent pas.');
          setLoading(false);
          return;
        }
        await updateUserPassword(newPassword);
        setNewPassword('');
        setConfirmPassword('');
      }

      setSuccessMsg('Vos informations de sécurité ont été mises à jour avec succès !');
    } catch (err: any) {
      console.error('Erreur mise à jour sécurité:', err);
      let msg = 'Impossible de mettre à jour le mot de passe.';
      if (err.code === 'auth/requires-recent-login') {
        msg = 'Cette action nécessite une reconnexion récente pour des raisons de sécurité. Veuillez vous reconnecter puis réessayer.';
      } else if (err.message) {
        msg = err.message;
      }
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetLink = async () => {
    if (!currentUser?.email) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await resetPassword(currentUser.email);
      setSuccessMsg(`Un lien de réinitialisation sécurisé a été envoyé à ${currentUser.email}.`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Erreur lors de l\'envoi du lien de réinitialisation.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-150">
      <div className="bg-panel border border-line rounded-card w-full max-w-md overflow-hidden text-ink">
        
        {/* Header */}
        <div className="px-[18px] py-3.5 border-b border-line flex items-center justify-between bg-hov">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <h2 className="text-[14px] font-bold text-ink">Sécurité & Profil Utilisateur</h2>
              <p className="text-[11.5px] text-mut">
                Gérez vos identifiants et votre mot de passe d'accès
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
        <div className="p-[18px] space-y-4">
          
          {/* Email Info Badge */}
          <div className="p-3 bg-wbg border border-line rounded-ctl flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Mail className="w-4 h-4 text-mut shrink-0" strokeWidth={1.9} />
              <div className="truncate">
                <span className="text-[10px] text-mut uppercase tracking-[0.06em] block font-bold">Email de référence</span>
                <span className="text-[12.5px] font-bold text-ink truncate block">
                  {currentUser?.email || 'hubert.n@ecomi.eu'}
                </span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-[11px] font-bold bg-okbg text-ok rounded-[5px] shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-ok" />
              Actif
            </span>
          </div>

          {/* Alerts */}
          {errorMsg && (
            <div className="p-3 rounded-ctl bg-kobg border border-line text-ko text-[12px] font-semibold flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 text-ko mt-0.5" strokeWidth={1.9} />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-ctl bg-okbg border border-line text-ok text-[12px] font-semibold flex items-start gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-ok mt-0.5" strokeWidth={1.9} />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleUpdateProfile} className="space-y-3.5">
            <div>
              <label className="block text-[12px] font-semibold text-ink mb-1">
                Nom d'affichage
              </label>
              <div className="relative">
                <UserIcon className="w-4 h-4 absolute left-3 top-2.5 text-mut" strokeWidth={1.9} />
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Nicolas Hubert"
                  className="w-full pl-9 pr-3 py-2 bg-wbg border border-line rounded-ctl text-[12.5px] text-ink placeholder:text-mut focus:outline-none focus:border-ink transition-colors"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-line">
              <div className="flex items-center gap-1.5 mb-2.5">
                <KeyRound className="w-4 h-4 text-mut" strokeWidth={1.9} />
                <span className="text-[12.5px] font-bold text-ink">
                  Modifier le mot de passe
                </span>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[11.5px] font-semibold text-mut mb-1">
                    Nouveau mot de passe
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3 top-2.5 text-mut" strokeWidth={1.9} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 caractères"
                      className="w-full pl-9 pr-9 py-2 bg-wbg border border-line rounded-ctl text-[12.5px] text-ink placeholder:text-mut focus:outline-none focus:border-ink transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-2.5 text-mut hover:text-ink cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" strokeWidth={1.9} /> : <Eye className="w-4 h-4" strokeWidth={1.9} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[11.5px] font-semibold text-mut mb-1">
                    Confirmer le mot de passe
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3 top-2.5 text-mut" strokeWidth={1.9} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Retapez le nouveau mot de passe"
                      className="w-full pl-9 pr-3 py-2 bg-wbg border border-line rounded-ctl text-[12.5px] text-ink placeholder:text-mut focus:outline-none focus:border-ink transition-colors"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-line flex items-center justify-between gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleSendResetLink}
                className="text-[11.5px] font-semibold text-mut hover:text-ink hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" strokeWidth={1.9} />
                <span>M'envoyer un lien de réinitialisation</span>
              </button>

              <button
                type="submit"
                disabled={loading || (!newPassword && displayName === currentUser?.displayName)}
                className="px-4 py-2 bg-acc hover:opacity-90 disabled:opacity-50 text-accink text-[12.5px] font-bold rounded-ctl transition-opacity cursor-pointer"
              >
                {loading ? 'Enregistrement...' : 'Enregistrer les modifications'}
              </button>
            </div>
          </form>

        </div>

      </div>
    </div>
  );
};
