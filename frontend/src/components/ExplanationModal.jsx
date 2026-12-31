import React from 'react';
import { X, Info } from 'lucide-react';
import { UrgencyBadge, RequestStatusBadge } from './StatusBadge';

export function ExplanationModal({ isOpen, onClose, explanationData }) {
  if (!isOpen || !explanationData) return null;

  const {
    id,
    resource_name,
    requested_quantity,
    urgency,
    user_name,
    priority_score,
    ranking_position,
    explanation,
    breakdown,
    status
  } = explanationData;

  const urg = breakdown?.urgency || { points: 0, maxPoints: 50, description: '' };
  const comm = breakdown?.community || { points: 0, maxPoints: 30, votes: 0, description: '' };
  const avail = breakdown?.availability || { points: 0, maxPoints: 20, status: '', description: '' };

  const urgPercent = Math.min(100, (urg.points / (urg.maxPoints || 50)) * 100);
  const commPercent = Math.min(100, (comm.points / (comm.maxPoints || 30)) * 100);
  const availPercent = Math.min(100, (avail.points / (avail.maxPoints || 20)) * 100);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E2421]/50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="explanation-modal-title"
    >
      <div className="relative w-full max-w-2xl bg-white border border-[#DCD7CC] rounded-md shadow-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-[#E2DDD4] bg-[#FAF8F5]">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#1B4332]">
              <span>Ranking Methodology Audit</span>
              <span className="text-[#6D7671] font-mono">• Request #{id}</span>
            </div>
            <h2 id="explanation-modal-title" className="text-lg font-bold text-[#1E2421] mt-1">
              {ranking_position
                ? `Why Request #${id} holds Rank #${ranking_position}`
                : `Score Breakdown for Request #${id}`}
            </h2>
            <p className="text-xs text-[#4A534E] mt-0.5">
              Resource: <span className="font-semibold text-[#1E2421]">{resource_name}</span> ({requested_quantity} unit{requested_quantity === 1 ? '' : 's'}) requested by{' '}
              <span className="font-semibold text-[#1E2421]">{user_name || 'Community Member'}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close ranking explanation"
            className="p-1.5 rounded text-[#6D7671] hover:text-[#1E2421] hover:bg-[#EFECE5] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Score Summary Row */}
          <div className="p-4 rounded border border-[#E2DDD4] bg-[#FAF8F5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6D7671]">
                Computed Priority Score
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className="text-3xl font-bold font-mono text-[#1B4332]">
                  {typeof priority_score === 'number' ? priority_score.toFixed(1) : priority_score}
                </span>
                <span className="text-xs font-mono text-[#6D7671]">/ 100.0 pts</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="text-left sm:text-right mr-1">
                <div className="text-[11px] text-[#6D7671]">Queue Position</div>
                <div className="text-sm font-bold font-mono text-[#C2591B]">
                  {ranking_position ? `Rank #${ranking_position}` : 'Archived'}
                </div>
              </div>
              <UrgencyBadge urgency={urgency} />
              <RequestStatusBadge status={status} />
            </div>
          </div>

          {/* Dynamic Natural Language Explanation */}
          <div className="p-4 rounded border-l-4 border-l-[#1B4332] border border-[#E2DDD4] bg-white">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1B4332] mb-1">
              Plain-Language Explanation
            </h3>
            <p className="text-sm text-[#1E2421] leading-relaxed">
              {explanation || 'Score computed from urgency severity, community support, and inventory capacity.'}
            </p>
          </div>

          {/* Proportional 3-Factor Breakdown */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#6D7671]">
              Weighted Factor Breakdown
            </h3>

            {/* Urgency */}
            <div className="p-3.5 rounded border border-[#E2DDD4] bg-white">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="text-sm font-semibold text-[#1E2421]">
                  1. Urgency Severity <span className="text-xs font-normal text-[#6D7671]">(50% weight)</span>
                </div>
                <div className="text-sm font-mono font-semibold text-[#C2591B]">
                  +{Number(urg.points || 0).toFixed(1)} / {urg.maxPoints} pts
                </div>
              </div>
              <div className="w-full h-2 bg-[#EFECE5] rounded-sm overflow-hidden mb-1.5">
                <div
                  className="h-full bg-[#C2591B]"
                  style={{ width: `${urgPercent}%` }}
                />
              </div>
              <p className="text-xs text-[#4A534E]">{urg.description}</p>
            </div>

            {/* Community Votes */}
            <div className="p-3.5 rounded border border-[#E2DDD4] bg-white">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="text-sm font-semibold text-[#1E2421]">
                  2. Community Support <span className="text-xs font-normal text-[#6D7671]">(30% weight)</span>
                </div>
                <div className="text-sm font-mono font-semibold text-[#1B4332]">
                  +{Number(comm.points || 0).toFixed(1)} / {comm.maxPoints} pts
                </div>
              </div>
              <div className="w-full h-2 bg-[#EFECE5] rounded-sm overflow-hidden mb-1.5">
                <div
                  className="h-full bg-[#2D6A4F]"
                  style={{ width: `${commPercent}%` }}
                />
              </div>
              <p className="text-xs text-[#4A534E]">{comm.description}</p>
            </div>

            {/* Resource Availability */}
            <div className="p-3.5 rounded border border-[#E2DDD4] bg-white">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="text-sm font-semibold text-[#1E2421]">
                  3. Resource Availability <span className="text-xs font-normal text-[#6D7671]">(20% weight)</span>
                </div>
                <div className="text-sm font-mono font-semibold text-[#1B4332]">
                  +{Number(avail.points || 0).toFixed(1)} / {avail.maxPoints} pts
                </div>
              </div>
              <div className="w-full h-2 bg-[#EFECE5] rounded-sm overflow-hidden mb-1.5">
                <div
                  className="h-full bg-[#1B4332]"
                  style={{ width: `${availPercent}%` }}
                />
              </div>
              <p className="text-xs text-[#4A534E]">{avail.description}</p>
            </div>
          </div>

          {/* Formula Reference */}
          <div className="p-3 rounded border border-[#E2DDD4] bg-[#FAF8F5] text-xs text-[#4A534E] flex items-start gap-2">
            <Info className="w-4 h-4 text-[#1B4332] shrink-0 mt-0.5" />
            <span>
              <strong className="text-[#1E2421]">Scoring Formula:</strong> Priority Score = Urgency (max 50) + Normalized Community Votes (max 30) + Resource Availability Capacity (max 20). Ties are ordered by earliest submission timestamp.
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#E2DDD4] bg-[#FAF8F5] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded text-xs font-semibold bg-[#1B4332] hover:bg-[#143326] text-[#FAF8F5] transition-colors"
          >
            Close Audit
          </button>
        </div>
      </div>
    </div>
  );
}
