import { useMemo, useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import type { ExpaLead, InterestCategory, LeadStatus } from '../types/expa';
import { LeadInspector } from './LeadInspector';
import {
  CategoryLabel,
  formatShortTimestamp,
  WorkflowStatusText,
} from './StatusText';

interface LeadPipelineViewProps {
  leads: ExpaLead[];
  selectedLeadId: string | null;
  onSelectLead: (leadId: string | null) => void;
  onSaveDraft: (
    leadId: string,
    updates: { whatsappDraft?: string; classification?: InterestCategory }
  ) => Promise<void>;
  onApproveContact: (leadId: string) => Promise<void>;
  onRetryLead: (
    leadId: string,
    correctedFields: { phone?: string; interestAnswer?: string }
  ) => Promise<void>;
  onOpenNewSignup: () => void;
}

type StatusFilter = 'All' | LeadStatus;
type CategoryFilter = 'All' | InterestCategory;

const STATUS_TABS: StatusFilter[] = [
  'All',
  'Draft Ready',
  'Contacted',
  'Needs Human Action',
  'Duplicate Blocked',
];

export function LeadPipelineView({
  leads,
  selectedLeadId,
  onSelectLead,
  onSaveDraft,
  onApproveContact,
  onRetryLead,
  onOpenNewSignup,
}: LeadPipelineViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      if (statusFilter !== 'All' && lead.status !== statusFilter) return false;
      if (
        categoryFilter !== 'All' &&
        lead.classification !== categoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        lead.name.toLowerCase().includes(q) ||
        lead.expaId.toLowerCase().includes(q) ||
        lead.university.toLowerCase().includes(q) ||
        lead.interestAnswer.toLowerCase().includes(q) ||
        lead.phone.toLowerCase().includes(q)
      );
    });
  }, [leads, statusFilter, categoryFilter, searchQuery]);

  const selectedLead = useMemo(
    () => leads.find((l) => l.id === selectedLeadId) ?? null,
    [leads, selectedLeadId]
  );

  return (
    <div className="space-y-4">
      {/* Filter & Search Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Filter leads by workflow status"
          className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, EXPA ID, or answer..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
            />
          </div>

          <select
            aria-label="Filter by AI interest category"
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as CategoryFilter)
            }
            className="px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="All">All Categories</option>
            <option value="Leadership">Leadership</option>
            <option value="Technical">Technical</option>
            <option value="Others">Others</option>
          </select>
        </div>
      </div>

      {/* Main Split Workspace: Table + Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_400px] gap-5 items-start">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredLeads.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-sm font-medium text-slate-900">
                No EXPA registrants match your filter
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Adjust your status or search query, or ingest a new EXPA signup
                to run AI classification.
              </p>
              <button
                type="button"
                onClick={onOpenNewSignup}
                className="mt-4 inline-flex items-center px-4 py-2 rounded-lg bg-[#037EF3] hover:bg-[#0266CC] text-xs font-medium text-white transition-colors whitespace-nowrap"
              >
                New EXPA Signup
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-2.5 pl-4 pr-3 whitespace-nowrap">
                      EXPA ID
                    </th>
                    <th className="py-2.5 px-3 whitespace-nowrap">
                      Registrant
                    </th>
                    <th className="py-2.5 px-3 min-w-[210px]">
                      EXPA Interest Answer
                    </th>
                    <th className="py-2.5 px-3 whitespace-nowrap">
                      AI Category
                    </th>
                    <th className="py-2.5 px-3 whitespace-nowrap">
                      Workflow State
                    </th>
                    <th className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                      Time
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredLeads.map((lead) => {
                    const isSelected = lead.id === selectedLead?.id;
                    return (
                      <tr
                        key={lead.id}
                        onClick={() => onSelectLead(lead.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-blue-50/60'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 pl-4 pr-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                          {lead.expaId}
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-medium text-slate-900">
                            {lead.name}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate max-w-[160px]">
                            {lead.university}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-slate-700 max-w-[260px]">
                          <p className="line-clamp-2 leading-snug">
                            {lead.interestAnswer}
                          </p>
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <CategoryLabel category={lead.classification} />
                        </td>
                        <td className="py-3 px-3 whitespace-nowrap">
                          <WorkflowStatusText status={lead.status} />
                        </td>
                        <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-500 tabular-nums">
                            {formatShortTimestamp(lead.registeredAt)}
                            <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <LeadInspector
          lead={selectedLead}
          onClose={() => onSelectLead(null)}
          onSaveDraft={onSaveDraft}
          onApproveContact={onApproveContact}
          onRetryLead={onRetryLead}
        />
      </div>
    </div>
  );
}
