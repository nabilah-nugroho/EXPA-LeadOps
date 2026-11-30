import fs from 'fs';
import path from 'path';
import type {
  ContactLogEntry,
  DashboardSnapshot,
  ExpaLead,
  HumanAlert,
  IngestLeadInput,
  InterestCategory,
} from '../src/types/expa.js';
import { classifyAndDraftWithGemini } from './geminiService.js';

interface PersistedState {
  leads: ExpaLead[];
  contactLogs: ContactLogEntry[];
  alerts: HumanAlert[];
  mockQueueIndex: number;
}

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'expa-leadops-data')
  : path.resolve(process.cwd(), 'server', '.data');
const STATE_FILE = path.join(DATA_DIR, 'expa-state.json');

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export function isValidPhone(raw: string): boolean {
  const normalized = normalizePhone(raw);
  return normalized.length >= 9 && normalized.length <= 15;
}

export function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

const MOCK_EXPA_SIGNUP_POOL: IngestLeadInput[] = [
  {
    expaId: 'EXP-2026-5011',
    name: 'Nadia Kusuma',
    email: 'nadia.kusuma@itb.ac.id',
    phone: '+6281398761204',
    university: 'Institut Teknologi Bandung',
    interestAnswer:
      'I build backend APIs with Python and TypeScript and want to contribute to global tech internships.',
  },
  {
    expaId: 'EXP-2026-5012',
    name: 'Rafi Mahendra',
    email: 'rafi.mahendra@ugm.ac.id',
    phone: '+6285712048891',
    university: 'Universitas Gadjah Mada',
    interestAnswer:
      'I want to lead cross-functional student committees and strengthen my public speaking and team management.',
  },
  {
    expaId: 'EXP-2026-5013',
    name: 'Tari Wulandari',
    email: 'tari.wulandari@unpad.ac.id',
    phone: '+6282144509921',
    university: 'Universitas Padjadjaran',
    interestAnswer:
      'I am excited to volunteer abroad, experience new cultures, and teach English to elementary students.',
  },
  {
    expaId: 'EXP-2026-5014',
    name: 'Alya Putri',
    email: 'alya.putri@ui.ac.id',
    phone: '0812-3456-7801',
    university: 'Universitas Indonesia',
    interestAnswer: 'I want to lead a team and join AIESEC leadership track.',
  },
  {
    expaId: 'EXP-2026-5015',
    name: 'Kevin Wijaya',
    email: 'kevin.wijaya@binus.ac.id',
    phone: '+6287833219900',
    university: 'Binus University',
    interestAnswer:
      'Interested in data analytics, cloud automation, and working with an international engineering squad.',
  },
  {
    expaId: 'EXP-2026-5016',
    name: 'Salsabila Zahra',
    email: 'salsa.zahra@unair.ac.id',
    phone: '+6281977320041',
    university: 'Universitas Airlangga',
    interestAnswer:
      'I want to meet youth from different countries and explore sustainability community projects.',
  },
];

function createInitialState(): PersistedState {
  const now = Date.now();
  const iso = (offsetMinutes: number) =>
    new Date(now - offsetMinutes * 60_000).toISOString();

  const leads: ExpaLead[] = [
    {
      id: 'lead-alya',
      expaId: 'EXP-2026-4901',
      name: 'Alya Putri',
      email: 'alya.putri@ui.ac.id',
      phone: '+6281234567801',
      university: 'Universitas Indonesia',
      interestAnswer: 'I want to lead a team',
      sourceBatch: 'EXPA Sync · Morning Batch',
      registeredAt: iso(145),
      classification: 'Leadership',
      classificationReason:
        'Registrant explicitly seeks team leadership and management experience.',
      suggestedProgram: 'AIESEC Member',
      whatsappDraft:
        "Hi Alya! We noticed your interest in leadership. We'd love to share opportunities where you can develop your leadership skills!",
      status: 'Contacted',
      errorMessage: null,
      updatedAt: iso(130),
    },
    {
      id: 'lead-bima',
      expaId: 'EXP-2026-4902',
      name: 'Bima Santoso',
      email: 'bima.santoso@its.ac.id',
      phone: '+6281388204412',
      university: 'Institut Teknologi Sepuluh Nopember',
      interestAnswer: 'I love programming',
      sourceBatch: 'EXPA Sync · Morning Batch',
      registeredAt: iso(95),
      classification: 'Technical',
      classificationReason:
        'Registrant highlights programming as their primary area of interest.',
      suggestedProgram: 'Global Talent',
      whatsappDraft:
        "Hi Bima! Since you're interested in programming, we'd love to introduce you to opportunities to explore your technical skills!",
      status: 'Draft Ready',
      errorMessage: null,
      updatedAt: iso(92),
    },
    {
      id: 'lead-citra',
      expaId: 'EXP-2026-4903',
      name: 'Citra Maharani',
      email: 'citra.maharani@ub.ac.id',
      phone: '+6285644091123',
      university: 'Universitas Brawijaya',
      interestAnswer: 'I want to explore new experiences',
      sourceBatch: 'EXPA Sync · Morning Batch',
      registeredAt: iso(64),
      classification: 'Others',
      classificationReason:
        'Registrant expresses broad curiosity for exploration without a specific leadership or technical track.',
      suggestedProgram: 'Global Volunteer',
      whatsappDraft:
        "Hi Citra! We saw you're excited to explore new experiences. Let's chat about AIESEC cross-cultural programs and upcoming youth exchanges!",
      status: 'Draft Ready',
      errorMessage: null,
      updatedAt: iso(61),
    },
    {
      id: 'lead-dimas',
      expaId: 'EXP-2026-4904',
      name: 'Dimas Pratama',
      email: 'dimas.pratama@undip.ac.id',
      phone: '0812-INVALID',
      university: 'Universitas Diponegoro',
      interestAnswer: 'I want to organize campus entrepreneurship events',
      sourceBatch: 'EXPA Sync · Morning Batch',
      registeredAt: iso(28),
      classification: 'Leadership',
      classificationReason:
        'Organizing entrepreneurship events aligns with leadership and initiative execution.',
      suggestedProgram: 'AIESEC Member',
      whatsappDraft: null,
      status: 'Needs Human Action',
      errorMessage:
        'Malformed WhatsApp phone number in EXPA registration payload ("0812-INVALID"). Verify contact number before generating outreach draft.',
      updatedAt: iso(27),
    },
  ];

  const contactLogs: ContactLogEntry[] = [
    {
      id: 'log-1001',
      leadId: 'lead-alya',
      expaId: 'EXP-2026-4901',
      name: 'Alya Putri',
      phoneNormalized: normalizePhone('+6281234567801'),
      emailNormalized: normalizeEmail('alya.putri@ui.ac.id'),
      classification: 'Leadership',
      messageSentSnapshot:
        "Hi Alya! We noticed your interest in leadership. We'd love to share opportunities where you can develop your leadership skills!",
      contactedBy: 'LC Engagement Coordinator',
      contactedAt: iso(130),
      duplicateAttemptsBlocked: 0,
    },
  ];

  const alerts: HumanAlert[] = [
    {
      id: 'alert-2001',
      leadId: 'lead-dimas',
      expaId: 'EXP-2026-4904',
      leadName: 'Dimas Pratama',
      stage: 'Data Validation',
      severity: 'Critical',
      errorCode: 'INVALID_PHONE_FORMAT',
      message:
        'EXPA phone field ("0812-INVALID") failed E.164 validation. Human coordinator must verify or correct the phone number before drafting WhatsApp outreach.',
      rawPayload: JSON.stringify(
        {
          expaId: 'EXP-2026-4904',
          name: 'Dimas Pratama',
          email: 'dimas.pratama@undip.ac.id',
          phone: '0812-INVALID',
          interestAnswer: 'I want to organize campus entrepreneurship events',
        },
        null,
        2
      ),
      status: 'Open',
      createdAt: iso(27),
      resolvedAt: null,
      resolutionNote: null,
    },
  ];

  return {
    leads,
    contactLogs,
    alerts,
    mockQueueIndex: 0,
  };
}

class AutomationStore {
  private state: PersistedState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): PersistedState {
    try {
      if (fs.existsSync(STATE_FILE)) {
        const raw = fs.readFileSync(STATE_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as PersistedState;
        if (Array.isArray(parsed.leads) && Array.isArray(parsed.contactLogs)) {
          return parsed;
        }
      }
    } catch {
      // Fall back to fresh initial state if file cannot be read
    }
    const fresh = createInitialState();
    this.saveState(fresh);
    return fresh;
  }

  private saveState(nextState: PersistedState = this.state): void {
    this.state = nextState;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      fs.writeFileSync(STATE_FILE, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch {
      // Non-fatal in read-only sandboxes
    }
  }

  public getSnapshot(): DashboardSnapshot {
    return {
      leads: this.state.leads,
      contactLogs: this.state.contactLogs,
      alerts: this.state.alerts,
      availableMockSignupsCount: Math.max(
        0,
        MOCK_EXPA_SIGNUP_POOL.length - this.state.mockQueueIndex
      ),
    };
  }

  public resetDemo(): DashboardSnapshot {
    const fresh = createInitialState();
    this.saveState(fresh);
    return this.getSnapshot();
  }

  private findDuplicateLog(input: {
    phone: string;
    email: string;
    expaId?: string;
  }): ContactLogEntry | undefined {
    const phoneNorm = normalizePhone(input.phone);
    const emailNorm = normalizeEmail(input.email);
    return this.state.contactLogs.find(
      (entry) =>
        (phoneNorm && entry.phoneNormalized === phoneNorm) ||
        (emailNorm && entry.emailNormalized === emailNorm) ||
        (input.expaId && entry.expaId === input.expaId)
    );
  }

  private createAlert(params: {
    lead: ExpaLead;
    stage: HumanAlert['stage'];
    severity: HumanAlert['severity'];
    errorCode: string;
    message: string;
  }): HumanAlert {
    const alert: HumanAlert = {
      id: `alert-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      leadId: params.lead.id,
      expaId: params.lead.expaId,
      leadName: params.lead.name,
      stage: params.stage,
      severity: params.severity,
      errorCode: params.errorCode,
      message: params.message,
      rawPayload: JSON.stringify(
        {
          expaId: params.lead.expaId,
          name: params.lead.name,
          email: params.lead.email,
          phone: params.lead.phone,
          university: params.lead.university,
          interestAnswer: params.lead.interestAnswer,
        },
        null,
        2
      ),
      status: 'Open',
      createdAt: new Date().toISOString(),
      resolvedAt: null,
      resolutionNote: null,
    };
    this.state.alerts.unshift(alert);
    return alert;
  }

  public async ingestLead(
    input: IngestLeadInput,
    sourceBatch = 'Manual EXPA Input'
  ): Promise<{ lead: ExpaLead; duplicateOf?: ContactLogEntry; alert?: HumanAlert }> {
    const now = new Date().toISOString();
    const expaId =
      input.expaId?.trim() ||
      `EXP-2026-${Math.floor(5100 + Math.random() * 4800)}`;

    const baseLead: ExpaLead = {
      id: `lead-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      expaId,
      name: input.name.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      university: input.university.trim() || 'Not specified',
      interestAnswer: input.interestAnswer.trim(),
      sourceBatch,
      registeredAt: now,
      classification: null,
      classificationReason: null,
      suggestedProgram: null,
      whatsappDraft: null,
      status: 'Draft Ready',
      errorMessage: null,
      updatedAt: now,
    };

    // Step 1: Duplicate Prevention Check against Contact Log
    const duplicate = this.findDuplicateLog({
      phone: baseLead.phone,
      email: baseLead.email,
      expaId: baseLead.expaId,
    });

    if (duplicate) {
      duplicate.duplicateAttemptsBlocked += 1;
      baseLead.status = 'Duplicate Blocked';
      baseLead.classification = duplicate.classification;
      baseLead.classificationReason = `Duplicate prevented: already contacted on ${new Date(
        duplicate.contactedAt
      ).toLocaleDateString()} (${duplicate.expaId}).`;
      baseLead.errorMessage = `Skipped AI outreach drafting to prevent duplicate message to ${duplicate.name} (${duplicate.phoneNormalized}).`;
      this.state.leads.unshift(baseLead);

      const alert = this.createAlert({
        lead: baseLead,
        stage: 'Duplicate Conflict',
        severity: 'Warning',
        errorCode: 'DUPLICATE_CONTACT_GUARD',
        message: `Blocked duplicate signup for ${baseLead.name} (${baseLead.phone}). Already logged in Contact Log under ${duplicate.expaId}.`,
      });
      this.saveState();
      return { lead: baseLead, duplicateOf: duplicate, alert };
    }

    // Also check if already in active lead queue (Draft Ready)
    const phoneNorm = normalizePhone(baseLead.phone);
    const emailNorm = normalizeEmail(baseLead.email);
    const existingPending = this.state.leads.find(
      (l) =>
        l.status === 'Draft Ready' &&
        ((phoneNorm && normalizePhone(l.phone) === phoneNorm) ||
          (emailNorm && normalizeEmail(l.email) === emailNorm))
    );
    if (existingPending) {
      baseLead.status = 'Duplicate Blocked';
      baseLead.classification = existingPending.classification;
      baseLead.classificationReason = `Duplicate prevented: pending draft already exists (${existingPending.expaId}).`;
      baseLead.errorMessage = `A draft for ${existingPending.name} is already queued for review.`;
      this.state.leads.unshift(baseLead);
      this.saveState();
      return { lead: baseLead };
    }

    // Step 2: Data Validation Gate
    if (!baseLead.name || !isValidPhone(baseLead.phone)) {
      baseLead.status = 'Needs Human Action';
      baseLead.errorMessage = !baseLead.name
        ? 'Registrant name is missing from EXPA payload.'
        : `Invalid phone number "${baseLead.phone}". Must contain 9–15 digits for WhatsApp delivery.`;
      this.state.leads.unshift(baseLead);
      const alert = this.createAlert({
        lead: baseLead,
        stage: 'Data Validation',
        severity: 'Critical',
        errorCode: 'INVALID_PHONE_FORMAT',
        message: baseLead.errorMessage,
      });
      this.saveState();
      return { lead: baseLead, alert };
    }

    if (!baseLead.interestAnswer || baseLead.interestAnswer.length < 3) {
      baseLead.status = 'Needs Human Action';
      baseLead.errorMessage =
        'EXPA interest answer is empty or too short for reliable AI classification.';
      this.state.leads.unshift(baseLead);
      const alert = this.createAlert({
        lead: baseLead,
        stage: 'Data Validation',
        severity: 'Warning',
        errorCode: 'EMPTY_INTEREST_ANSWER',
        message: baseLead.errorMessage,
      });
      this.saveState();
      return { lead: baseLead, alert };
    }

    // Step 3: Gemini AI Interest Classification & Personalized WhatsApp Draft
    try {
      const aiResult = await classifyAndDraftWithGemini({
        name: baseLead.name,
        university: baseLead.university,
        interestAnswer: baseLead.interestAnswer,
      });

      baseLead.classification = aiResult.classification;
      baseLead.classificationReason = aiResult.classificationReason;
      baseLead.suggestedProgram = aiResult.suggestedProgram;
      baseLead.whatsappDraft = aiResult.whatsappDraft;
      baseLead.status = 'Draft Ready';
      baseLead.updatedAt = new Date().toISOString();

      this.state.leads.unshift(baseLead);
      this.saveState();
      return { lead: baseLead };
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Unexpected AI pipeline failure.';
      baseLead.status = 'Needs Human Action';
      baseLead.errorMessage = errMsg;
      baseLead.updatedAt = new Date().toISOString();
      this.state.leads.unshift(baseLead);

      const alert = this.createAlert({
        lead: baseLead,
        stage: 'AI Classification',
        severity: 'Critical',
        errorCode: 'AI_PIPELINE_ERROR',
        message: `Gemini classification failed for ${baseLead.name}: ${errMsg}`,
      });
      this.saveState();
      return { lead: baseLead, alert };
    }
  }

  public async syncMockBatch(count = 2): Promise<{
    processed: ExpaLead[];
    snapshot: DashboardSnapshot;
  }> {
    const start = this.state.mockQueueIndex;
    const batch = MOCK_EXPA_SIGNUP_POOL.slice(start, start + count);
    if (batch.length === 0) {
      // Wrap around with fresh unique IDs if user keeps syncing
      const recycled = MOCK_EXPA_SIGNUP_POOL.slice(0, count).map((item, idx) => ({
        ...item,
        expaId: `EXP-2026-${Math.floor(6000 + Math.random() * 900 + idx)}`,
      }));
      const processed: ExpaLead[] = [];
      for (const item of recycled) {
        const res = await this.ingestLead(item, 'EXPA Webhook · Live Sync');
        processed.push(res.lead);
      }
      return { processed, snapshot: this.getSnapshot() };
    }

    this.state.mockQueueIndex = start + batch.length;
    const processed: ExpaLead[] = [];
    for (const item of batch) {
      const res = await this.ingestLead(item, 'EXPA Webhook · Live Sync');
      processed.push(res.lead);
    }
    this.saveState();
    return { processed, snapshot: this.getSnapshot() };
  }

  public updateDraft(
    leadId: string,
    updates: { whatsappDraft?: string; classification?: InterestCategory }
  ): ExpaLead {
    const lead = this.state.leads.find((l) => l.id === leadId);
    if (!lead) {
      throw new Error('Lead not found.');
    }
    if (typeof updates.whatsappDraft === 'string') {
      lead.whatsappDraft = updates.whatsappDraft;
    }
    if (updates.classification) {
      lead.classification = updates.classification;
    }
    lead.updatedAt = new Date().toISOString();
    this.saveState();
    return lead;
  }

  public approveAndLogContact(
    leadId: string,
    contactedBy = 'LC Engagement Coordinator'
  ): { lead: ExpaLead; logEntry: ContactLogEntry } {
    const lead = this.state.leads.find((l) => l.id === leadId);
    if (!lead) {
      throw new Error('Lead not found.');
    }
    if (!lead.whatsappDraft || !lead.whatsappDraft.trim()) {
      throw new Error('Cannot log contact without a WhatsApp message draft.');
    }
    if (!isValidPhone(lead.phone)) {
      throw new Error('Cannot log contact with an invalid phone number.');
    }

    const existingDuplicate = this.findDuplicateLog({
      phone: lead.phone,
      email: lead.email,
      expaId: lead.expaId,
    });
    if (existingDuplicate) {
      existingDuplicate.duplicateAttemptsBlocked += 1;
      lead.status = 'Duplicate Blocked';
      lead.errorMessage = `Duplicate prevented: ${existingDuplicate.name} was already contacted on ${new Date(
        existingDuplicate.contactedAt
      ).toLocaleString()}.`;
      this.saveState();
      throw new Error(lead.errorMessage);
    }

    const now = new Date().toISOString();
    const logEntry: ContactLogEntry = {
      id: `log-${Date.now()}`,
      leadId: lead.id,
      expaId: lead.expaId,
      name: lead.name,
      phoneNormalized: normalizePhone(lead.phone),
      emailNormalized: normalizeEmail(lead.email),
      classification: lead.classification ?? 'Others',
      messageSentSnapshot: lead.whatsappDraft.trim(),
      contactedBy,
      contactedAt: now,
      duplicateAttemptsBlocked: 0,
    };

    lead.status = 'Contacted';
    lead.errorMessage = null;
    lead.updatedAt = now;

    this.state.contactLogs.unshift(logEntry);
    this.saveState();
    return { lead, logEntry };
  }

  public async retryLeadPipeline(
    leadId: string,
    correctedFields?: { phone?: string; interestAnswer?: string }
  ): Promise<ExpaLead> {
    const lead = this.state.leads.find((l) => l.id === leadId);
    if (!lead) {
      throw new Error('Lead not found.');
    }
    if (correctedFields?.phone !== undefined) {
      lead.phone = correctedFields.phone.trim();
    }
    if (correctedFields?.interestAnswer !== undefined) {
      lead.interestAnswer = correctedFields.interestAnswer.trim();
    }

    if (!isValidPhone(lead.phone)) {
      lead.status = 'Needs Human Action';
      lead.errorMessage = `Phone number "${lead.phone}" is still invalid. Enter 9–15 digits.`;
      lead.updatedAt = new Date().toISOString();
      this.saveState();
      throw new Error(lead.errorMessage);
    }

    if (!lead.interestAnswer || lead.interestAnswer.length < 3) {
      lead.status = 'Needs Human Action';
      lead.errorMessage = 'Interest answer must be at least 3 characters.';
      lead.updatedAt = new Date().toISOString();
      this.saveState();
      throw new Error(lead.errorMessage);
    }

    const aiResult = await classifyAndDraftWithGemini({
      name: lead.name,
      university: lead.university,
      interestAnswer: lead.interestAnswer,
    });

    lead.classification = aiResult.classification;
    lead.classificationReason = aiResult.classificationReason;
    lead.suggestedProgram = aiResult.suggestedProgram;
    lead.whatsappDraft = aiResult.whatsappDraft;
    lead.status = 'Draft Ready';
    lead.errorMessage = null;
    lead.updatedAt = new Date().toISOString();

    // Mark open alerts for this lead as resolved
    for (const alert of this.state.alerts) {
      if (alert.leadId === lead.id && alert.status === 'Open') {
        alert.status = 'Resolved';
        alert.resolvedAt = lead.updatedAt;
        alert.resolutionNote = 'Corrected payload & re-processed via Gemini AI.';
      }
    }

    this.saveState();
    return lead;
  }

  public resolveAlert(
    alertId: string,
    resolutionNote: string
  ): HumanAlert {
    const alert = this.state.alerts.find((a) => a.id === alertId);
    if (!alert) {
      throw new Error('Alert not found.');
    }
    alert.status = 'Resolved';
    alert.resolvedAt = new Date().toISOString();
    alert.resolutionNote = resolutionNote.trim() || 'Reviewed and acknowledged by coordinator.';
    this.saveState();
    return alert;
  }

  public simulateFailureCase(): { lead: ExpaLead; alert: HumanAlert } {
    const now = new Date().toISOString();
    const idNum = Math.floor(7000 + Math.random() * 900);
    const lead: ExpaLead = {
      id: `lead-${Date.now()}`,
      expaId: `EXP-2026-${idNum}`,
      name: 'Fajar Nugroho',
      email: 'fajar.nugroho@telkomuniversity.ac.id',
      phone: '+62-MISSING',
      university: 'Telkom University',
      interestAnswer:
        'I want to build automation scripts and lead campus tech workshops.',
      sourceBatch: 'EXPA Webhook · Exception Test',
      registeredAt: now,
      classification: null,
      classificationReason: null,
      suggestedProgram: null,
      whatsappDraft: null,
      status: 'Needs Human Action',
      errorMessage:
        'EXPA webhook payload contained an unparseable phone number ("+62-MISSING"). Pipeline halted before outreach drafting.',
      updatedAt: now,
    };

    this.state.leads.unshift(lead);
    const alert = this.createAlert({
      lead,
      stage: 'Data Validation',
      severity: 'Critical',
      errorCode: 'INVALID_PHONE_FORMAT',
      message: lead.errorMessage!,
    });
    this.saveState();
    return { lead, alert };
  }
}

export const automationStore = new AutomationStore();
