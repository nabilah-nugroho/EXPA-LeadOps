import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  RefreshCw,
  Save,
  ShieldBan,
  X,
} from 'lucide-react';
import type { ExpaLead, InterestCategory } from '../types/expa';
import {
  buildWhatsAppLink,
  CategoryLabel,
  formatShortTimestamp,
  WorkflowStatusText,
} from './StatusText';

interface LeadInspectorProps {
  lead: ExpaLead | null;
  onClose: () => void;
  onSaveDraft: (
    leadId: string,
    updates: { whatsappDraft?: string; classification?: InterestCategory }
  ) => Promise<void>;
  onApproveContact: (leadId: string) => Promise<void>;
  onRetryLead: (
    leadId: string,
    correctedFields: { phone?: string; interestAnswer?: string }
  ) => Promise<void>;
}

export function LeadInspector({
  lead,
  onClose,
  onSaveDraft,
  onApproveContact,
  onRetryLead,
}: LeadInspectorProps) {
  const [draftText, setDraftText] = useState('');
  const [categoryOverride, setCategoryOverride] =
    useState<InterestCategory>('Others');
  const [repairPhone, setRepairPhone] = useState('');
  const [repairAnswer, setRepairAnswer] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    if (lead) {
      setDraftText(lead.whatsappDraft ?? '');
      setCategoryOverride(lead.classification ?? 'Others');
      setRepairPhone(lead.phone);
      setRepairAnswer(lead.interestAnswer);
      setFeedback(null);
      setCopied(false);
    }
  }, [lead]);

  if (!lead) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center text-center min-h-[420px]">
        <p className="text-sm font-medium text-slate-900">
          Select an EXPA registrant
        </p>
        <p className="mt-1.5 text-xs text-slate-500 max-w-xs leading-relaxed">
          Click any row in the lead queue to inspect AI classification, review
          and edit the personalized WhatsApp draft, or resolve pipeline alerts.
        </p>
      </div>
    );
  }

  const handleSave = async () => {
    setIsSaving(true);
    setFeedback(null);
    try {
      await onSaveDraft(lead.id, {
        whatsappDraft: draftText,
        classification: categoryOverride,
      });
      setFeedback({ type: 'success', text: 'Draft & classification saved.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save draft.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleApprove = async () => {
    setIsApproving(true);
    setFeedback(null);
    try {
      if (draftText !== (lead.whatsappDraft ?? '')) {
        await onSaveDraft(lead.id, {
          whatsappDraft: draftText,
          classification: categoryOverride,
        });
      }
      await onApproveContact(lead.id);
      setFeedback({
        type: 'success',
        text: 'Outreach logged in Contact Log. Duplicate guard is now active.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to log contact.',
      });
    } finally {
      setIsApproving(false);
    }
  };

  const handleRetry = async () => {
    setIsRetrying(true);
    setFeedback(null);
    try {
      await onRetryLead(lead.id, {
        phone: repairPhone,
        interestAnswer: repairAnswer,
      });
      setFeedback({
        type: 'success',
        text: 'Payload repaired and re-classified via Gemini AI.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Retry failed.',
      });
    } finally {
      setIsRetrying(false);
    }
  };

  const handleCopyDraft = async () => {
    if (!draftText.trim()) return;
    try {
      await navigator.clipboard.writeText(draftText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setFeedback({
        type: 'error',
        text: 'Clipboard access unavailable in this browser context.',
      });
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl flex flex-col">
      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono tabular-nums">{lead.expaId}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{lead.sourceBatch}</span>
          </div>
          <h2 className="mt-1 font-display text-base font-semibold text-slate-900 truncate">
            {lead.name}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close inspector"
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-5 space-y-5">
        {/* Metadata List */}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-xs border-b border-slate-100 pb-5">
          <div>
            <dt className="text-slate-400">WhatsApp Number</dt>
            <dd className="mt-0.5 font-mono text-slate-900 tabular-nums break-all">
              {lead.phone}
            </dd>
          </div>
          <div>
            <dt className="text-slate-400">Registered</dt>
            <dd className="mt-0.5 font-mono text-slate-900 tabular-nums">
              {formatShortTimestamp(lead.registeredAt)}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-slate-400">Email & University</dt>
            <dd className="mt-0.5 text-slate-700 break-words">
              {lead.email} · {lead.university}
            </dd>
          </div>
          <div className="col-span-2">
            <dt className="text-slate-400">EXPA Interest Answer</dt>
            <dd className="mt-1 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 leading-relaxed">
              &ldquo;{lead.interestAnswer || 'Empty response'}&rdquo;
            </dd>
          </div>
        </dl>

        {/* Workflow Status & Classification */}
        <div className="space-y-3 border-b border-slate-100 pb-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              Workflow State
            </span>
            <WorkflowStatusText status={lead.status} />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500">
              AI Interest Classification
            </span>
            {lead.status === 'Draft Ready' ? (
              <select
                aria-label="Interest Category"
                value={categoryOverride}
                onChange={(e) =>
                  setCategoryOverride(e.target.value as InterestCategory)
                }
                className="text-xs font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="Leadership">Leadership</option>
                <option value="Technical">Technical</option>
                <option value="Others">Others</option>
              </select>
            ) : (
              <CategoryLabel category={lead.classification} />
            )}
          </div>

          {lead.suggestedProgram && (
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-medium text-slate-500">
                Recommended Program
              </span>
              <span className="font-medium text-slate-900">
                {lead.suggestedProgram}
              </span>
            </div>
          )}

          {lead.classificationReason && (
            <p className="text-xs text-slate-600 leading-relaxed">
              {lead.classificationReason}
            </p>
          )}
        </div>

        {/* Exception / Duplicate Block Callout */}
        {lead.status === 'Duplicate Blocked' && (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
              <ShieldBan className="w-4 h-4 text-slate-600 shrink-0" />
              Duplicate Outreach Prevented
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {lead.errorMessage}
            </p>
          </div>
        )}

        {lead.status === 'Needs Human Action' && (
          <div className="rounded-lg border border-red-200 bg-red-50/70 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-red-800">
              <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
              Human-in-the-Loop Intervention Required
            </div>
            <p className="text-xs text-red-700 leading-relaxed">
              {lead.errorMessage}
            </p>

            <div className="space-y-2.5 pt-1">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Correct WhatsApp Number
                </label>
                <input
                  type="text"
                  value={repairPhone}
                  onChange={(e) => setRepairPhone(e.target.value)}
                  placeholder="+6281234567890"
                  className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Interest Answer
                </label>
                <textarea
                  rows={2}
                  value={repairAnswer}
                  onChange={(e) => setRepairAnswer(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <button
                type="button"
                onClick={handleRetry}
                disabled={isRetrying}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#037EF3] hover:bg-[#0266CC] text-xs font-medium text-white transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${isRetrying ? 'animate-spin' : ''}`}
                />
                {isRetrying
                  ? 'Re-running Gemini AI...'
                  : 'Repair & Re-run AI Pipeline'}
              </button>
            </div>
          </div>
        )}

        {/* Personalized WhatsApp Draft Editor */}
        {(lead.status === 'Draft Ready' || lead.status === 'Contacted') && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="inspector-wa-draft"
                className="text-xs font-semibold text-slate-900"
              >
                Personalized WhatsApp Draft
              </label>
              <span className="text-xs text-slate-500">
                Draft only · Not auto-sent
              </span>
            </div>

            <textarea
              id="inspector-wa-draft"
              rows={4}
              value={draftText}
              disabled={lead.status === 'Contacted'}
              onChange={(e) => setDraftText(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-50 disabled:text-slate-600"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyDraft}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copied ? 'Copied' : 'Copy Draft'}
                </button>

                <a
                  href={buildWhatsAppLink(lead.phone, draftText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open WhatsApp
                </a>
              </div>

              {lead.status === 'Draft Ready' && (
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSaving ? 'Saving...' : 'Save Edit'}
                </button>
              )}
            </div>

            {lead.status === 'Draft Ready' ? (
              <button
                type="button"
                onClick={handleApprove}
                disabled={isApproving || !draftText.trim()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#037EF3] hover:bg-[#0266CC] text-xs font-medium text-white transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                {isApproving
                  ? 'Logging Contact...'
                  : 'Approve & Log as Contacted'}
              </button>
            ) : (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 px-3.5 py-2.5 text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>
                  Logged in Contact Log. Future signups with this phone or email
                  will be blocked automatically.
                </span>
              </div>
            )}
          </div>
        )}

        {feedback && (
          <p
            className={`text-xs font-medium ${
              feedback.type === 'success' ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {feedback.text}
          </p>
        )}
      </div>
    </div>
  );
}
