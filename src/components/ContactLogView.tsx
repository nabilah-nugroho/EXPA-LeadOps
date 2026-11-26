import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { ContactLogEntry, IngestLeadInput } from '../types/expa';
import { CategoryLabel, formatShortTimestamp } from './StatusText';

interface ContactLogViewProps {
  contactLogs: ContactLogEntry[];
  onTestDuplicateGuard: (input: IngestLeadInput) => Promise<void>;
}

export function ContactLogView({
  contactLogs,
  onTestDuplicateGuard,
}: ContactLogViewProps) {
  const [testingDup, setTestingDup] = useState(false);

  const handleTestDuplicate = async () => {
    const target = contactLogs[0];
    if (!target) return;
    setTestingDup(true);
    try {
      await onTestDuplicateGuard({
        name: target.name,
        email: target.emailNormalized,
        phone: target.phoneNormalized,
        university: 'Duplicate Verification Check',
        interestAnswer: 'I want to register again for AIESEC leadership.',
      });
    } finally {
      setTestingDup(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Contact Logging & Duplicate Prevention Ledger
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Every approved outreach is indexed by normalized WhatsApp number,
              email, and EXPA ID. Incoming repeat signups are automatically
              blocked before drafting.
            </p>
          </div>
        </div>

        {contactLogs.length > 0 && (
          <button
            type="button"
            onClick={handleTestDuplicate}
            disabled={testingDup}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {testingDup
              ? 'Testing Duplicate Guard...'
              : `Test Duplicate Guard (${contactLogs[0].name.split(' ')[0]})`}
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {contactLogs.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm font-medium text-slate-900">
              No contacts logged yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Approve a WhatsApp draft in the Lead Pipeline or Drafts view to
              record outreach and activate duplicate prevention.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                  <th className="py-2.5 pl-5 pr-3 whitespace-nowrap">
                    EXPA ID
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap">
                    Registrant
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap">
                    Dedupe Keys (Phone / Email)
                  </th>
                  <th className="py-2.5 px-3 whitespace-nowrap">Category</th>
                  <th className="py-2.5 px-3 min-w-[260px]">
                    Approved Message Snapshot
                  </th>
                  <th className="py-2.5 px-3 text-right whitespace-nowrap">
                    Blocked
                  </th>
                  <th className="py-2.5 pl-3 pr-5 text-right whitespace-nowrap">
                    Contacted At
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {contactLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/80">
                    <td className="py-3.5 pl-5 pr-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                      {entry.expaId}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-medium text-slate-900">
                        {entry.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        by {entry.contactedBy}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="font-mono text-slate-800 tabular-nums">
                        +{entry.phoneNormalized}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {entry.emailNormalized}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <CategoryLabel category={entry.classification} />
                    </td>
                    <td className="py-3.5 px-3 text-slate-700 max-w-sm">
                      <p className="line-clamp-2 leading-relaxed">
                        {entry.messageSentSnapshot}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span
                        className={
                          entry.duplicateAttemptsBlocked > 0
                            ? 'font-semibold text-amber-700'
                            : 'text-slate-400'
                        }
                      >
                        {entry.duplicateAttemptsBlocked}
                      </span>
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                      {formatShortTimestamp(entry.contactedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
