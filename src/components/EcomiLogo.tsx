import React from 'react';

interface EcomiLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
}

export const EcomiLogo: React.FC<EcomiLogoProps> = ({
  className = '',
  size = 'md',
  showSubtitle = true,
}) => {
  const dimensions =
    size === 'sm'
      ? 'w-[84px] h-[34px] rounded-ctl'
      : size === 'lg'
      ? 'w-[144px] h-[58px] rounded-card'
      : 'w-[108px] h-[44px] rounded-ctl';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <div
        className={`${dimensions} bg-white border border-line overflow-hidden shrink-0 flex items-center justify-center`}
      >
        <img
          src="/assets/aistudio/odoo-data-report_0b974500.png"
          alt="Logo Odoo Data Report - Ecomi Drive"
          className="w-full h-full object-cover object-center"
        />
      </div>

      {showSubtitle && (
        <div className="flex flex-col leading-none">
          <span className="inline-flex w-fit px-1.5 py-0.5 rounded-[5px] text-[10px] font-bold bg-accsoft text-accsoftink uppercase tracking-[0.08em]">
            Ecomi Drive
          </span>
          <span
            className="font-semibold text-mut uppercase mt-1 tracking-[0.12em]"
            style={{ fontSize: size === 'sm' ? '7.5px' : size === 'lg' ? '10px' : '8.5px' }}
          >
            Injection Moulds
          </span>
        </div>
      )}
    </div>
  );
};

export default EcomiLogo;
