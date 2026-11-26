import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type { ExpaLead, HumanAlert } from '../types/expa';
import { formatShortTimestamp } from './StatusText';

interface HumanAlertsViewProps {
  alerts: HumanAlert[];
  leads: ExpaLead[];
  onRetryLead: (
    leadId: string,
    correctedFields: { phone?: string; interestAnswer?: string }
  ) => Promise<void>;
  onResolveAlert: (alertId: string, resolutionNote: string) => Promise<void>;
  onSimulateFailure: () => Promise<void>;
}

export function HumanAlertsView({
  alerts,
  leads,
  onRetryLead,
  onResolveAlert,
  onSimulateFailure,
}: HumanAlertsViewProps) {
  const [filter, setFilter] = useState<'Open' | 'Resolved' | 'All'>('Open');
  const [simulating, setSimulating] = useState(false);

  const visibleAlerts = alerts.filter((a) =>
    filter === 'All' ? true : a.status === filter
  );

  const handleSimulate = async () => {
    setSimulating(true);
    try {
      await onSimulateFailure();
      setFilter('Open');
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Human-in-the-Loop Exception Queue
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pipeline failures, invalid contact numbers, and duplicate conflicts
              are escalated here for human inspection before any outreach draft
              is created.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['Open', 'Resolved', 'All'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === tab
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSimulate}
            disabled={simulating}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            {simulating ? 'Simulating...' : 'Simulate Pipeline Failure'}
          </button>
        </div>
      </div>

      {visibleAlerts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-semibold text-slate-900">
            {filter === 'Open'
              ? 'No open human-in-the-loop alerts'
              : 'No alerts match this filter'}
          </p>
          <p className="mt-1.5 text-xs text-slate-500 max-w-md mx-auto">
            All EXPA registrations passed validation and AI processing. You can
            trigger a test validation failure above to inspect the escalation
            workflow.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleAlerts.map((alert) => {
            const linkedLead = leads.find((l) => l.id === alert.leadId);
            return (
              <AlertCard
                key={alert.id}
                alert={alert}
                linkedLead={linkedLead}
                onRetryLead={onRetryLead}
                onResolveAlert={onResolveAlert}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function AlertCard({
  alert,
  linkedLead,
  onRetryLead,
  onResolveAlert,
}: {
  alert: HumanAlert;
  linkedLead?: ExpaLead;
  onRetryLead: (
    leadId: string,
    correctedFields: { phone?: string; interestAnswer?: string }
  ) => Promise<void>;
  onResolveAlert: (alertId: string, resolutionNote: string) => Promise<void>;
}) {
  const [showRaw, setShowRaw] = useState(false);
  const [phoneFix, setPhoneFix] = useState(linkedLead?.phone ?? '');
  const [answerFix, setAnswerFix] = useState(
    linkedLead?.interestAnswer ?? ''
  );
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canRepairLead =
    alert.status === 'Open' &&
    linkedLead &&
    linkedLead.status === 'Needs Human Action';

  const handleRetry = async () => {
    if (!linkedLead) return;
    setBusy(true);
    setError(null);
    try {
      await onRetryLead(linkedLead.id, {
        phone: phoneFix,
        interestAnswer: answerFix,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Retry failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleResolve = async () => {
    setBusy(true);
    setError(null);
    try {
      await onResolveAlert(
        alert.id,
        note || 'Reviewed and resolved manually by LC coordinator.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resolve alert.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                alert.status === 'Open'
                  ? alert.severity === 'Critical'
                    ? 'text-red-700'
                    : 'text-amber-700'
                  : 'text-emerald-700'
              }`}
            >
              {alert.status === 'Open' ? (
                <AlertTriangle className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              {alert.status}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-700">{alert.errorCode}</span>
            <span aria-hidden="true">·</span>
            <span>Stage: {alert.stage}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {formatShortTimestamp(alert.createdAt)}
            </span>
          </div>

          <h3 className="font-display text-base font-semibold text-slate-900">
            {alert.leadName}{' '}
            <span className="font-mono text-xs font-normal text-slate-500 ml-1">
              {alert.expaId}
            </span>
          </h3>
        </div>

        <button
          type="button"
          onClick={() => setShowRaw((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          <Code className="w-3.5 h-3.5" />
          {showRaw ? 'Hide EXPA Payload' : 'Inspect Payload'}
        </button>
      </div>

      <p className="text-sm text-slate-700 leading-relaxed">{alert.message}</p>

      {showRaw && (
        <pre className="p-3.5 rounded-lg bg-slate-900 text-slate-200 font-mono text-xs overflow-x-auto leading-relaxed">
          {alert.rawPayload}
        </pre>
      )}

      {alert.status === 'Resolved' && alert.resolutionNote && (
        <div className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs text-slate-600">
          <span className="font-medium text-slate-800">Resolution Note: </span>
          {alert.resolutionNote}
          {alert.resolvedAt && (
            <span className="ml-2 font-mono text-slate-400 tabular-nums">
              ({formatShortTimestamp(alert.resolvedAt)})
            </span>
          )}
        </div>
      )}

      {alert.status === 'Open' && (
        <div className="pt-3 border-t border-slate-100 space-y-3">
          {canRepairLead && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Correct WhatsApp Number
                </label>
                <input
                  type="text"
                  value={phoneFix}
                  onChange={(e) => setPhoneFix(e.target.value)}
                  placeholder="+6281234567890"
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  EXPA Interest Answer
                </label>
                <input
                  type="text"
                  value={answerFix}
                  onChange={(e) => setAnswerFix(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                />
              </div>
            </div>
          )}

          {error && <p className="text-xs font-medium text-red-700">{error}</p>}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional coordinator resolution note..."
              className="flex-1 min-w-[220px] px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleResolve}
                disabled={busy}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                Mark Resolved
              </button>

              {canRepairLead && (
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#037EF3] hover:bg-[#0266CC] text-xs font-medium text-white transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`}
                  />
                  {busy ? 'Retrying...' : 'Repair & Retry AI Pipeline'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}
