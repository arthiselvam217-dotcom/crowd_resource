import React from 'react';

export function StatCard({ title, value, subtitle, icon: Icon, accent = 'default' }) {
  const accentBorder =
    accent === 'forest'
      ? 'border-t-2 border-t-[#1B4332]'
      : accent === 'amber'
      ? 'border-t-2 border-t-[#C2591B]'
      : 'border-t-2 border-t-[#CEC7BA]';

  return (
    <div className={`bg-white border border-[#E2DDD4] ${accentBorder} rounded-md p-4 sm:p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold text-[#6D7671] uppercase tracking-wider">
            {title}
          </p>
          <p className="text-2xl font-bold font-mono text-[#1E2421] mt-1">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-[#4A534E] mt-1">
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <div className="p-2 rounded bg-[#F3F0EA] text-[#1B4332] border border-[#E2DDD4] shrink-0">
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>
    </div>
  );
}
