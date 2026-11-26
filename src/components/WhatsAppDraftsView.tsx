import { useState } from 'react';
import { Check, CheckCircle2, Copy, ExternalLink, Save } from 'lucide-react';
import type { ExpaLead, InterestCategory } from '../types/expa';
import {
  buildWhatsAppLink,
  CategoryLabel,
  formatShortTimestamp,
} from './StatusText';

interface WhatsAppDraftsViewProps {
  leads: ExpaLead[];
  onSaveDraft: (
    leadId: string,
    updates: { whatsappDraft?: string; classification?: InterestCategory }
  ) => Promise<void>;
  onApproveContact: (leadId: string) => Promise<void>;
  onSyncMockBatch: () => void;
}

export function WhatsAppDraftsView({
  leads,
  onSaveDraft,
  onApproveContact,
  onSyncMockBatch,
}: WhatsAppDraftsViewProps) {
  const readyLeads = leads.filter((l) => l.status === 'Draft Ready');

  if (readyLeads.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
        <p className="text-sm font-semibold text-slate-900">
          No WhatsApp drafts awaiting review
        </p>
        <p className="mt-1.5 text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
          All personalized drafts have been approved and logged, or new EXPA
          signups have not been synced yet. Sync a mock EXPA batch to generate
          new drafts.
        </p>
        <button
          type="button"
          onClick={onSyncMockBatch}
          className="mt-5 inline-flex items-center px-4 py-2 rounded-lg bg-[#037EF3] hover:bg-[#0266CC] text-xs font-medium text-white transition-colors whitespace-nowrap"
        >
          Sync EXPA Signups
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">
            Outreach Draft Review Queue
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Messages remain drafts for human review and are never auto-sent.
            Approve to log outreach and enable duplicate protection.
          </p>
        </div>
        <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
          {readyLeads.length} pending{' '}
          {readyLeads.length === 1 ? 'draft' : 'drafts'}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {readyLeads.map((lead) => (
          <DraftReviewCard
            key={lead.id}
            lead={lead}
            onSaveDraft={onSaveDraft}
            onApproveContact={onApproveContact}
          />
        ))}
      </div>
    </div>
  );
}

function DraftReviewCard({
  lead,
  onSaveDraft,
  onApproveContact,
}: {
  lead: ExpaLead;
  onSaveDraft: (
    leadId: string,
    updates: { whatsappDraft?: string; classification?: InterestCategory }
  ) => Promise<void>;
  onApproveContact: (leadId: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState(lead.whatsappDraft ?? '');
  const [saving, setSaving] = useState(false);
  const [approving, setApproving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const isDirty = draft !== (lead.whatsappDraft ?? '');

  const handleSave = async () => {
    setSaving(true);
    setStatusMessage(null);
    try {
      await onSaveDraft(lead.id, { whatsappDraft: draft });
      setStatusMessage('Draft updated.');
    } finally {
      setSaving(false);
    }
  };

  const handleApprove = async () => {
    setApproving(true);
    setStatusMessage(null);
    try {
      if (isDirty) {
        await onSaveDraft(lead.id, { whatsappDraft: draft });
      }
      await onApproveContact(lead.id);
    } catch (err) {
      setStatusMessage(
        err instanceof Error ? err.message : 'Unable to log contact.'
      );
    } finally {
      setApproving(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatusMessage('Clipboard unavailable.');
    }
  };

  return (
    <article className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono tabular-nums">{lead.expaId}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{lead.phone}</span>
            </div>
            <h3 className="mt-1 font-display text-base font-semibold text-slate-900 truncate">
              {lead.name}
            </h3>
            <p className="text-xs text-slate-500">
              {lead.university} · {formatShortTimestamp(lead.registeredAt)}
            </p>
          </div>
          <CategoryLabel category={lead.classification} />
        </div>

        <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
          <span className="font-medium text-slate-700">EXPA Answer: </span>
          &ldquo;{lead.interestAnswer}&rdquo;
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-slate-700">
              WhatsApp Message Draft
            </label>
            <span className="font-mono text-[11px] text-slate-400 tabular-nums">
              {draft.length} chars
            </span>
          </div>
          <textarea
            rows={4}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      <div className="space-y-2.5 pt-2 border-t border-slate-100">
        {statusMessage && (
          <p className="text-xs font-medium text-slate-600">{statusMessage}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              {copied ? 'Copied' : 'Copy'}
            </button>

            <a
              href={buildWhatsAppLink(lead.phone, draft)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open WhatsApp
            </a>

            {isDirty && (
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <Save className="w-3.5 h-3.5" />
                {saving ? 'Saving...' : 'Save'}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={handleApprove}
            disabled={approving || !draft.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#037EF3] hover:bg-[#0266CC] text-xs font-medium text-white transition-colors disabled:opacity-50 whitespace-nowrap"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            {approving ? 'Logging...' : 'Approve & Log'}
          </button>
        </div>
      </div>
    </article>
  );
}
