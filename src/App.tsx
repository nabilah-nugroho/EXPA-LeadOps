import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { ContactLogView } from './components/ContactLogView';
import { HumanAlertsView } from './components/HumanAlertsView';
import { LeadPipelineView } from './components/LeadPipelineView';
import { NewSignupModal } from './components/NewSignupModal';
import { PipelineOverviewStrip } from './components/PipelineOverviewStrip';
import { Sidebar, type WorkspaceSection } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { WhatsAppDraftsView } from './components/WhatsAppDraftsView';
import {
  approveAndLogContact,
  fetchDashboard,
  ingestLead,
  resetDemoData,
  resolveHumanAlert,
  retryLeadPipeline,
  simulatePipelineFailure,
  syncMockExpaBatch,
  updateLeadDraft,
} from './lib/api';
import type {
  DashboardSnapshot,
  IngestLeadInput,
  InterestCategory,
} from './types/expa';

interface BannerNotice {
  type: 'success' | 'warning' | 'error';
  message: string;
}

export default function App() {
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] =
    useState<WorkspaceSection>('pipeline');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(
    'lead-bima'
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [banner, setBanner] = useState<BannerNotice | null>(null);

  const loadData = useCallback(async () => {
    try {
      const data = await fetchDashboard();
      setSnapshot(data);
    } catch (err) {
      setBanner({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to connect to EXPA LeadOps backend.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSyncMockBatch = async () => {
    setIsSyncing(true);
    setBanner(null);
    try {
      const result = await syncMockExpaBatch(2);
      setSnapshot(result.snapshot);
      if (result.processed.length > 0) {
        setSelectedLeadId(result.processed[0].id);
        setActiveSection('pipeline');
      }
      const blocked = result.processed.filter(
        (l) => l.status === 'Duplicate Blocked'
      ).length;
      const failed = result.processed.filter(
        (l) => l.status === 'Needs Human Action'
      ).length;

      if (failed > 0) {
        setBanner({
          type: 'warning',
          message: `Synced ${result.processed.length} EXPA signups. ${failed} triggered a Human-in-the-Loop Alert.`,
        });
      } else if (blocked > 0) {
        setBanner({
          type: 'warning',
          message: `Synced ${result.processed.length} EXPA signups. Duplicate guard blocked ${blocked} repeat contact.`,
        });
      } else {
        setBanner({
          type: 'success',
          message: `Processed ${result.processed.length} new EXPA signups via Gemini AI and prepared WhatsApp drafts.`,
        });
      }
    } catch (err) {
      setBanner({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Failed to sync EXPA batch.',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleIngestLead = async (input: IngestLeadInput) => {
    const result = await ingestLead(input);
    setSnapshot(result.snapshot);
    setSelectedLeadId(result.lead.id);
    setActiveSection('pipeline');

    if (result.lead.status === 'Duplicate Blocked') {
      setBanner({
        type: 'warning',
        message: `Duplicate prevented for ${result.lead.name} — already present in Contact Log.`,
      });
    } else if (result.lead.status === 'Needs Human Action') {
      setBanner({
        type: 'error',
        message: `Pipeline escalated ${result.lead.name} to Human Alerts: ${result.lead.errorMessage}`,
      });
    } else {
      setBanner({
        type: 'success',
        message: `Classified ${result.lead.name} as ${result.lead.classification} and generated WhatsApp draft.`,
      });
    }
  };

  const handleSaveDraft = async (
    leadId: string,
    updates: { whatsappDraft?: string; classification?: InterestCategory }
  ) => {
    const res = await updateLeadDraft(leadId, updates);
    setSnapshot(res.snapshot);
  };

  const handleApproveContact = async (leadId: string) => {
    const res = await approveAndLogContact(leadId);
    setSnapshot(res.snapshot);
    setBanner({
      type: 'success',
      message: `${res.lead.name} logged in Contact Log (${res.logEntry.expaId}). Duplicate guard enabled.`,
    });
  };

  const handleRetryLead = async (
    leadId: string,
    correctedFields: { phone?: string; interestAnswer?: string }
  ) => {
    const res = await retryLeadPipeline(leadId, correctedFields);
    setSnapshot(res.snapshot);
    setSelectedLeadId(res.lead.id);
    setBanner({
      type: 'success',
      message: `${res.lead.name} repaired, classified as ${res.lead.classification}, and moved to Draft Ready.`,
    });
  };

  const handleResolveAlert = async (alertId: string, resolutionNote: string) => {
    const res = await resolveHumanAlert(alertId, resolutionNote);
    setSnapshot(res.snapshot);
    setBanner({
      type: 'success',
      message: `Alert ${res.alert.errorCode} marked as resolved.`,
    });
  };

  const handleSimulateFailure = async () => {
    const res = await simulatePipelineFailure();
    setSnapshot(res.snapshot);
    setSelectedLeadId(res.lead.id);
    setBanner({
      type: 'warning',
      message: `Human-in-the-loop alert created for ${res.lead.name} (${res.alert.errorCode}).`,
    });
  };

  const handleResetDemo = async () => {
    setIsResetting(true);
    setBanner(null);
    try {
      const fresh = await resetDemoData();
      setSnapshot(fresh);
      setSelectedLeadId(fresh.leads[1]?.id ?? fresh.leads[0]?.id ?? null);
      setBanner({
        type: 'success',
        message: 'Workspace reset to default AIESEC EXPA dataset.',
      });
    } finally {
      setIsResetting(false);
    }
  };

  const leads = snapshot?.leads ?? [];
  const contactLogs = snapshot?.contactLogs ?? [];
  const alerts = snapshot?.alerts ?? [];
  const draftsReadyCount = leads.filter((l) => l.status === 'Draft Ready').length;
  const openAlertsCount = alerts.filter((a) => a.status === 'Open').length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        draftsReadyCount={draftsReadyCount}
        openAlertsCount={openAlertsCount}
        contactedCount={contactLogs.length}
        totalLeadsCount={leads.length}
        onResetDemo={handleResetDemo}
        isResetting={isResetting}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar
          activeSection={activeSection}
          onSyncMockBatch={handleSyncMockBatch}
          isSyncing={isSyncing}
          availableMockCount={snapshot?.availableMockSignupsCount ?? 0}
          onOpenNewSignup={() => setIsNewModalOpen(true)}
        />

        <main className="flex-1 p-5 sm:p-6 max-w-[1440px] w-full mx-auto space-y-5">
          {banner && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-3 flex items-center justify-between gap-3 text-xs font-medium ${
                banner.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : banner.type === 'warning'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {banner.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                ) : (
                  <AlertCircle
                    className={`w-4 h-4 shrink-0 ${
                      banner.type === 'warning'
                        ? 'text-amber-700'
                        : 'text-red-700'
                    }`}
                  />
                )}
                <span>{banner.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setBanner(null)}
                aria-label="Dismiss message"
                className="p-1 rounded hover:bg-black/5 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="space-y-5 animate-pulse">
              <div className="h-28 bg-white border border-slate-200 rounded-xl" />
              <div className="h-96 bg-white border border-slate-200 rounded-xl" />
            </div>
          ) : (
            <>
              <PipelineOverviewStrip
                leads={leads}
                contactLogs={contactLogs}
                alerts={alerts}
                onJumpToAlerts={() => setActiveSection('alerts')}
                onJumpToDrafts={() => setActiveSection('drafts')}
              />

              {activeSection === 'pipeline' && (
                <LeadPipelineView
                  leads={leads}
                  selectedLeadId={selectedLeadId}
                  onSelectLead={setSelectedLeadId}
                  onSaveDraft={handleSaveDraft}
                  onApproveContact={handleApproveContact}
                  onRetryLead={handleRetryLead}
                  onOpenNewSignup={() => setIsNewModalOpen(true)}
                />
              )}

              {activeSection === 'drafts' && (
                <WhatsAppDraftsView
                  leads={leads}
                  onSaveDraft={handleSaveDraft}
                  onApproveContact={handleApproveContact}
                  onSyncMockBatch={handleSyncMockBatch}
                />
              )}

              {activeSection === 'contacts' && (
                <ContactLogView
                  contactLogs={contactLogs}
                  onTestDuplicateGuard={handleIngestLead}
                />
              )}

              {activeSection === 'alerts' && (
                <HumanAlertsView
                  alerts={alerts}
                  leads={leads}
                  onRetryLead={handleRetryLead}
                  onResolveAlert={handleResolveAlert}
                  onSimulateFailure={handleSimulateFailure}
                />
              )}
            </>
          )}
        </main>
      </div>

      <NewSignupModal
        isOpen={isNewModalOpen}
        onClose={() => setIsNewModalOpen(false)}
        onSubmit={handleIngestLead}
      />
    </div>
  );
}
