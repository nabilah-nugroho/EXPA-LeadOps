import {
  AlertTriangle,
  BookCheck,
  Inbox,
  MessageSquareText,
  RotateCcw,
} from 'lucide-react';

export type WorkspaceSection =
  | 'pipeline'
  | 'drafts'
  | 'contacts'
  | 'alerts';

interface SidebarProps {
  activeSection: WorkspaceSection;
  onSelectSection: (section: WorkspaceSection) => void;
  draftsReadyCount: number;
  openAlertsCount: number;
  contactedCount: number;
  totalLeadsCount: number;
  onResetDemo: () => void;
  isResetting: boolean;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  draftsReadyCount,
  openAlertsCount,
  contactedCount,
  totalLeadsCount,
  onResetDemo,
  isResetting,
}: SidebarProps) {
  const navItems: Array<{
    id: WorkspaceSection;
    label: string;
    icon: typeof Inbox;
    count?: number;
    highlightAlert?: boolean;
  }> = [
    {
      id: 'pipeline',
      label: 'Lead Pipeline',
      icon: Inbox,
      count: totalLeadsCount,
    },
    {
      id: 'drafts',
      label: 'WhatsApp Drafts',
      icon: MessageSquareText,
      count: draftsReadyCount,
    },
    {
      id: 'contacts',
      label: 'Contact Log',
      icon: BookCheck,
      count: contactedCount,
    },
    {
      id: 'alerts',
      label: 'Human Alerts',
      icon: AlertTriangle,
      count: openAlertsCount,
      highlightAlert: openAlertsCount > 0,
    },
  ];

  return (
    <aside className="w-full lg:w-64 shrink-0 bg-slate-900 text-slate-100 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-800">
      <div>
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-800/80">
          <svg
            width="26"
            height="26"
            viewBox="0 0 28 28"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="28" height="28" rx="6" fill="#037EF3" />
            <path
              d="M7.5 18.5L13.5 9.5L19.5 18.5H16.2L13.5 14.2L10.8 18.5H7.5Z"
              fill="white"
            />
            <path
              d="M19.5 9.5H21.8V18.5H19.5V9.5Z"
              fill="white"
              fillOpacity="0.85"
            />
          </svg>
          <span className="font-display text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
            EXPA LeadOps
          </span>
        </div>

        <nav
          aria-label="Workspace Navigation"
          className="p-3 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  isActive
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      item.highlightAlert
                        ? 'text-red-400'
                        : isActive
                        ? 'text-blue-400'
                        : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      item.highlightAlert
                        ? 'text-red-300 font-semibold'
                        : isActive
                        ? 'text-slate-200'
                        : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="hidden lg:block p-4 border-t border-slate-800/80 space-y-3">
        <div className="px-2">
          <p className="text-xs font-medium text-slate-200">
            AIESEC Local Committee
          </p>
          <p className="text-xs text-slate-400 mt-0.5">
            EXPA Engagement Automation
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDemo}
          disabled={isResetting}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          <RotateCcw
            className={`w-3.5 h-3.5 ${isResetting ? 'animate-spin' : ''}`}
          />
          {isResetting ? 'Resetting...' : 'Reset Demo Data'}
        </button>
      </div>
    </aside>
  );
}
