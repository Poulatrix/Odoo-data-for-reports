import React, { useState } from 'react';
import { 
  X, 
  Copy, 
  Check, 
  Code, 
  ListTree, 
  FileText 
} from 'lucide-react';
import { OdooFieldDefinition } from '../types/odoo';
import { formatCurrency, formatDate } from '../utils/formatters';

interface RecordDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: Record<string, any> | null;
  modelName: string;
  fieldDefs: Record<string, OdooFieldDefinition>;
}

export const RecordDetailModal: React.FC<RecordDetailModalProps> = ({
  isOpen,
  onClose,
  record,
  modelName,
  fieldDefs
}) => {
  const [activeTab, setActiveTab] = useState<'formatted' | 'raw'>('formatted');
  const [copied, setCopied] = useState(false);

  if (!isOpen || !record) return null;

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(record, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const recordEntries = Object.entries(record);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 animate-in fade-in duration-150">
      <div className="bg-panel rounded-card border border-line w-full max-w-3xl overflow-hidden flex flex-col max-h-[85vh] text-ink">
        
        {/* Header */}
        <div className="px-[18px] py-3.5 border-b border-line flex items-center justify-between bg-hov">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-ctl bg-accsoft text-accsoftink flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" strokeWidth={1.9} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-[14px] font-bold text-ink">
                  {record.name || record.display_name || `Enregistrement #${record.id}`}
                </h3>
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-[5px] bg-wbg text-mut border border-line">
                  ID: {record.id}
                </span>
              </div>
              <p className="text-[11.5px] text-mut">
                Modèle Odoo : {modelName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyJson}
              className="px-2.5 py-1.5 rounded-ctl border border-line bg-panel text-[12px] font-semibold text-ink hover:bg-wbg transition-colors flex items-center gap-1.5 cursor-pointer"
              title="Copier le JSON brut de l'enregistrement"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-ok" strokeWidth={1.9} /> : <Copy className="w-3.5 h-3.5" strokeWidth={1.9} />}
              <span>{copied ? 'Copié !' : 'Copier JSON'}</span>
            </button>
            <button
              onClick={onClose}
              className="w-7 h-7 rounded-ctl text-mut hover:text-ink hover:bg-wbg flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" strokeWidth={1.9} />
            </button>
          </div>
        </div>

        {/* Tab switch */}
        <div className="px-[18px] pt-3 border-b border-line flex gap-4 bg-panel">
          <button
            onClick={() => setActiveTab('formatted')}
            className={`pb-2.5 text-[12px] font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'formatted'
                ? 'border-ink text-ink'
                : 'border-transparent text-mut hover:text-ink'
            }`}
          >
            <ListTree className="w-3.5 h-3.5" strokeWidth={1.9} />
            <span>Vue Structurée des Champs</span>
          </button>
          <button
            onClick={() => setActiveTab('raw')}
            className={`pb-2.5 text-[12px] font-bold border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'raw'
                ? 'border-ink text-ink'
                : 'border-transparent text-mut hover:text-ink'
            }`}
          >
            <Code className="w-3.5 h-3.5" strokeWidth={1.9} />
            <span>Payload JSON Odoo</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-[18px] overflow-y-auto flex-1">
          {activeTab === 'formatted' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {recordEntries.map(([key, val]) => {
                const fieldDef = fieldDefs[key];
                const fieldLabel = fieldDef?.string || key;
                const fieldType = fieldDef?.type || typeof val;

                // Format display based on type
                let renderedVal = String(val ?? '—');
                if (val === null || val === undefined || val === false) {
                  renderedVal = '—';
                } else if (Array.isArray(val) && val.length >= 2) {
                  renderedVal = `[${val[0]}] ${val[1]}`;
                } else if (fieldType === 'monetary' || key.includes('amount') || key.includes('price')) {
                  renderedVal = typeof val === 'number' ? formatCurrency(val) : String(val);
                } else if (fieldType === 'datetime' || fieldType === 'date' || key.includes('date')) {
                  renderedVal = formatDate(String(val), fieldType === 'datetime');
                } else if (typeof val === 'boolean') {
                  renderedVal = val ? 'Oui (True)' : 'Non (False)';
                } else if (typeof val === 'object') {
                  renderedVal = JSON.stringify(val);
                }

                return (
                  <div 
                    key={key} 
                    className="p-3 rounded-ctl bg-wbg border border-line space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12px] font-semibold text-mut">
                        {fieldLabel}
                      </span>
                      <span className="text-[10.5px] font-bold text-ink bg-panel border border-line px-1.5 py-0.5 rounded-[4px]">
                        {key}
                      </span>
                    </div>
                    <div className="text-[12.5px] font-semibold text-ink break-words">
                      {renderedVal}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <pre className="p-4 rounded-ctl bg-wbg border border-line text-ink text-[12px] overflow-x-auto">
              {JSON.stringify(record, null, 2)}
            </pre>
          )}
        </div>

        {/* Footer */}
        <div className="px-[18px] py-3.5 border-t border-line flex justify-end bg-hov">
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
