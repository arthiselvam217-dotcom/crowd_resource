import React from 'react';

export function UrgencyBadge({ urgency, size = 'sm' }) {
  const level = (urgency || 'low').toLowerCase();

  const configs = {
    critical: {
      label: 'Critical',
      classes: 'bg-[#FDF2EA] border-[#C2591B]/40 text-[#9A3D0A]',
      dot: 'bg-[#C2591B]'
    },
    high: {
      label: 'High',
      classes: 'bg-[#FEF7EC] border-[#D9822B]/35 text-[#8A4D0F]',
      dot: 'bg-[#D9822B]'
    },
    medium: {
      label: 'Medium',
      classes: 'bg-[#F3F4F6] border-[#CBD2D0] text-[#37413D]',
      dot: 'bg-[#5B6862]'
    },
    low: {
      label: 'Low',
      classes: 'bg-[#F7F5F0] border-[#DCD7CC] text-[#5C6560]',
      dot: 'bg-[#8B938E]'
    }
  };

  const config = configs[level] || configs.low;
  const pad = size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs';

  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold rounded border ${config.classes} ${pad}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} aria-hidden="true" />
      {config.label}
    </span>
  );
}

export function RequestStatusBadge({ status, size = 'sm' }) {
  const st = (status || 'pending').toLowerCase();

  const configs = {
    pending: {
      label: 'Pending Review',
      classes: 'bg-[#FEF7EC] border-[#E5C08D] text-[#8A4D0F]'
    },
    ranked: {
      label: 'Ranked',
      classes: 'bg-[#EBF3EE] border-[#B9D3C4] text-[#1B4332]'
    },
    allocated: {
      label: 'Allocated',
      classes: 'bg-[#EBF3EE] border-[#1B4332]/30 text-[#1B4332]'
    },
    rejected: {
      label: 'Rejected',
      classes: 'bg-[#FDF2F2] border-[#E5B4B4] text-[#991B1B]'
    }
  };

  const config = configs[st] || configs.pending;
  const pad = size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-0.5 text-xs';

  return (
    <span className={`inline-flex items-center font-semibold rounded border ${config.classes} ${pad}`}>
      {config.label}
    </span>
  );
}

export function InventoryBadge({ available }) {
  if (available <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded border bg-[#FDF2F2] border-[#E5B4B4] text-[#991B1B]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#B91C1C]" aria-hidden="true" />
        Out of Stock
      </span>
    );
  }

  if (available <= 3) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded border bg-[#FDF2EA] border-[#F0CBB2] text-[#9A3D0A]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#C2591B]" aria-hidden="true" />
        Low Stock ({available})
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-xs font-semibold rounded border bg-[#EBF3EE] border-[#B9D3C4] text-[#1B4332]">
      <span className="w-1.5 h-1.5 rounded-full bg-[#1B4332]" aria-hidden="true" />
      Available ({available})
    </span>
  );
}

export function RankPositionBadge({ position }) {
  if (!position) {
    return <span className="text-[#6D7671] text-xs font-mono">—</span>;
  }

  const isTop = position === 1;
  const isPriority = position <= 3;

  return (
    <span
      className={`inline-flex items-center justify-center min-w-[2.25rem] px-2 py-0.5 rounded font-mono text-xs font-semibold border ${
        isTop
          ? 'bg-[#1B4332] text-[#FAF8F5] border-[#1B4332]'
          : isPriority
          ? 'bg-[#FDF2EA] text-[#9A3D0A] border-[#F0CBB2]'
          : 'bg-[#F3F0EA] text-[#1E2421] border-[#DCD7CC]'
      }`}
    >
      #{position}
    </span>
  );
}
