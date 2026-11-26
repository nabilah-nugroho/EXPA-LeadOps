import { Plus, RefreshCw } from 'lucide-react';
import type { WorkspaceSection } from './Sidebar';

interface TopBarProps {
  activeSection: WorkspaceSection;
  onSyncMockBatch: () => void;
  isSyncing: boolean;
  availableMockCount: number;
  onOpenNewSignup: () => void;
}

const SECTION_TITLES: Record<WorkspaceSection, string> = {
  pipeline: 'Lead Pipeline',
  drafts: 'WhatsApp Drafts',
  contacts: 'Contact Log',
  alerts: 'Human Alerts',
};

export function TopBar({
  activeSection,
  onSyncMockBatch,
  isSyncing,
  availableMockCount,
  onOpenNewSignup,
}: TopBarProps) {
  return (
    <header className="min-h-16 bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-2 text-sm text-slate-500 min-w-0">
        <span className="whitespace-nowrap">Operations</span>
        <span aria-hidden="true" className="text-slate-300">
          /
        </span>
        <span className="whitespace-nowrap hidden sm:inline">
          EXPA Automation
        </span>
        <span aria-hidden="true" className="text-slate-300 hidden sm:inline">
          /
        </span>
        <h1 className="font-display font-semibold text-slate-900 truncate">
          {SECTION_TITLES[activeSection]}
        </h1>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onSyncMockBatch}
          disabled={isSyncing}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`}
          />
          {isSyncing
            ? 'Classifying Signups...'
            : availableMockCount > 0
            ? `Sync EXPA Signups (${availableMockCount})`
            : 'Sync EXPA Signups'}
        </button>

        <button
          type="button"
          onClick={onOpenNewSignup}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#037EF3] hover:bg-[#0266CC] text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          <Plus className="w-3.5 h-3.5" />
          New EXPA Signup
        </button>
      </div>
    </header>
  );
}
