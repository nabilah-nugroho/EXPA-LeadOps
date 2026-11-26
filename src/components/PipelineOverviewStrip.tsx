import type { ContactLogEntry, ExpaLead, HumanAlert } from '../types/expa';

interface PipelineOverviewStripProps {
  leads: ExpaLead[];
  contactLogs: ContactLogEntry[];
  alerts: HumanAlert[];
  onJumpToAlerts: () => void;
  onJumpToDrafts: () => void;
}

export function PipelineOverviewStrip({
  leads,
  contactLogs,
  alerts,
  onJumpToAlerts,
  onJumpToDrafts,
}: PipelineOverviewStripProps) {
  const leadershipCount = leads.filter(
    (l) => l.classification === 'Leadership'
  ).length;
  const technicalCount = leads.filter(
    (l) => l.classification === 'Technical'
  ).length;
  const othersCount = leads.filter((l) => l.classification === 'Others').length;

  const draftsReadyCount = leads.filter(
    (l) => l.status === 'Draft Ready'
  ).length;
  const blockedTotal =
    leads.filter((l) => l.status === 'Duplicate Blocked').length +
    contactLogs.reduce((acc, log) => acc + log.duplicateAttemptsBlocked, 0);
  const openAlerts = alerts.filter((a) => a.status === 'Open');

  return (
    <section
      aria-label="Pipeline Summary"
      className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
    >
      <div className="p-5">
        <p className="text-xs font-medium text-slate-500">
          EXPA Registrants Processed
        </p>
        <p className="mt-1.5 text-2xl font-display font-semibold text-slate-900 tabular-nums">
          {leads.length}
        </p>
        <p className="mt-2 text-xs text-slate-500 tabular-nums">
          {leadershipCount} Leadership · {technicalCount} Technical ·{' '}
          {othersCount} Others
        </p>
      </div>

      <div className="p-5">
        <p className="text-xs font-medium text-slate-500">
          WhatsApp Drafts Ready
        </p>
        <p className="mt-1.5 text-2xl font-display font-semibold text-slate-900 tabular-nums">
          {draftsReadyCount}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            Awaiting coordinator review
          </span>
          {draftsReadyCount > 0 && (
            <button
              type="button"
              onClick={onJumpToDrafts}
              className="text-xs font-medium text-[#037EF3] hover:underline whitespace-nowrap"
            >
              Review drafts
            </button>
          )}
        </div>
      </div>

      <div className="p-5">
        <p className="text-xs font-medium text-slate-500">
          Contacted & Deduplicated
        </p>
        <p className="mt-1.5 text-2xl font-display font-semibold text-slate-900 tabular-nums">
          {contactLogs.length}
        </p>
        <p className="mt-2 text-xs text-slate-500 tabular-nums">
          {blockedTotal} duplicate outreach{' '}
          {blockedTotal === 1 ? 'attempt' : 'attempts'} blocked
        </p>
      </div>

      <div className="p-5">
        <p className="text-xs font-medium text-slate-500">
          Human-in-the-Loop Alerts
        </p>
        <p
          className={`mt-1.5 text-2xl font-display font-semibold tabular-nums ${
            openAlerts.length > 0 ? 'text-red-700' : 'text-slate-900'
          }`}
        >
          {openAlerts.length}
        </p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs text-slate-500">
            {openAlerts.length > 0
              ? 'Requires manual verification'
              : 'All exceptions resolved'}
          </span>
          {openAlerts.length > 0 && (
            <button
              type="button"
              onClick={onJumpToAlerts}
              className="text-xs font-medium text-red-700 hover:underline whitespace-nowrap"
            >
              Inspect queue
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
