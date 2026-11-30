import type {
  ContactLogEntry,
  DashboardSnapshot,
  ExpaLead,
  HumanAlert,
  IngestLeadInput,
  InterestCategory,
} from '../types/expa';

async function parseJson<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: (T & { error?: string }) | null = null;
  try {
    data = JSON.parse(text) as T & { error?: string };
  } catch {
    throw new Error(
      `Backend API unavailable (${res.status}). Make sure the Express /api server is running and deployed.`
    );
  }

  if (!res.ok) {
    throw new Error(data.error || `Request failed with status ${res.status}`);
  }
  return data;
}

export async function fetchDashboard(): Promise<DashboardSnapshot> {
  const res = await fetch('/api/dashboard');
  return parseJson<DashboardSnapshot>(res);
}

export async function ingestLead(input: IngestLeadInput): Promise<{
  lead: ExpaLead;
  duplicateOf?: ContactLogEntry;
  alert?: HumanAlert;
  snapshot: DashboardSnapshot;
}> {
  const res = await fetch('/api/leads/ingest', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
  return parseJson(res);
}

export async function syncMockExpaBatch(count = 2): Promise<{
  processed: ExpaLead[];
  snapshot: DashboardSnapshot;
}> {
  const res = await fetch('/api/leads/sync-mock', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ count }),
  });
  return parseJson(res);
}

export async function updateLeadDraft(
  leadId: string,
  updates: { whatsappDraft?: string; classification?: InterestCategory }
): Promise<{ lead: ExpaLead; snapshot: DashboardSnapshot }> {
  const res = await fetch(`/api/leads/${encodeURIComponent(leadId)}/draft`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(updates),
  });
  return parseJson(res);
}

export async function approveAndLogContact(
  leadId: string,
  contactedBy = 'LC Engagement Coordinator'
): Promise<{
  lead: ExpaLead;
  logEntry: ContactLogEntry;
  snapshot: DashboardSnapshot;
}> {
  const res = await fetch(
    `/api/leads/${encodeURIComponent(leadId)}/approve-contact`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contactedBy }),
    }
  );
  return parseJson(res);
}

export async function retryLeadPipeline(
  leadId: string,
  correctedFields: { phone?: string; interestAnswer?: string }
): Promise<{ lead: ExpaLead; snapshot: DashboardSnapshot }> {
  const res = await fetch(`/api/leads/${encodeURIComponent(leadId)}/retry`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(correctedFields),
  });
  return parseJson(res);
}

export async function resolveHumanAlert(
  alertId: string,
  resolutionNote: string
): Promise<{ alert: HumanAlert; snapshot: DashboardSnapshot }> {
  const res = await fetch(
    `/api/alerts/${encodeURIComponent(alertId)}/resolve`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resolutionNote }),
    }
  );
  return parseJson(res);
}

export async function simulatePipelineFailure(): Promise<{
  lead: ExpaLead;
  alert: HumanAlert;
  snapshot: DashboardSnapshot;
}> {
  const res = await fetch('/api/alerts/simulate-failure', {
    method: 'POST',
  });
  return parseJson(res);
}

export async function resetDemoData(): Promise<DashboardSnapshot> {
  const res = await fetch('/api/reset', {
    method: 'POST',
  });
  return parseJson(res);
}
