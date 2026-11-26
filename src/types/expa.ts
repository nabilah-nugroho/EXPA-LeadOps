export type InterestCategory = 'Leadership' | 'Technical' | 'Others';

export type AiesecProgram =
  | 'Global Volunteer'
  | 'Global Talent'
  | 'Global Teacher'
  | 'AIESEC Member';

export type LeadStatus =
  | 'Draft Ready'
  | 'Contacted'
  | 'Duplicate Blocked'
  | 'Needs Human Action';

export interface ExpaLead {
  id: string;
  expaId: string;
  name: string;
  email: string;
  phone: string;
  university: string;
  interestAnswer: string;
  sourceBatch: string;
  registeredAt: string;
  classification: InterestCategory | null;
  classificationReason: string | null;
  suggestedProgram: AiesecProgram | null;
  whatsappDraft: string | null;
  status: LeadStatus;
  errorMessage: string | null;
  updatedAt: string;
}

export interface ContactLogEntry {
  id: string;
  leadId: string;
  expaId: string;
  name: string;
  phoneNormalized: string;
  emailNormalized: string;
  classification: InterestCategory;
  messageSentSnapshot: string;
  contactedBy: string;
  contactedAt: string;
  duplicateAttemptsBlocked: number;
}

export type AlertStage =
  | 'Data Validation'
  | 'AI Classification'
  | 'Draft Generation'
  | 'Duplicate Conflict';

export interface HumanAlert {
  id: string;
  leadId: string;
  expaId: string;
  leadName: string;
  stage: AlertStage;
  severity: 'Critical' | 'Warning';
  errorCode: string;
  message: string;
  rawPayload: string;
  status: 'Open' | 'Resolved';
  createdAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
}

export interface DashboardSnapshot {
  leads: ExpaLead[];
  contactLogs: ContactLogEntry[];
  alerts: HumanAlert[];
  availableMockSignupsCount: number;
}

export interface IngestLeadInput {
  name: string;
  email: string;
  phone: string;
  university: string;
  interestAnswer: string;
  expaId?: string;
}
