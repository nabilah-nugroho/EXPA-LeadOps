import { useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import type { IngestLeadInput } from '../types/expa';

interface NewSignupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (input: IngestLeadInput) => Promise<void>;
}

const TEST_PRESETS: Array<{ label: string; data: IngestLeadInput }> = [
  {
    label: 'Leadership Lead',
    data: {
      name: 'Nabila Putri',
      email: 'nabila.putri@ui.ac.id',
      phone: '+6281290011223',
      university: 'Universitas Indonesia',
      interestAnswer:
        'I want to lead a student committee and build confidence managing diverse teams.',
    },
  },
  {
    label: 'Technical Lead',
    data: {
      name: 'Bagus Prakoso',
      email: 'bagus.prakoso@itb.ac.id',
      phone: '+6285677889900',
      university: 'Institut Teknologi Bandung',
      interestAnswer:
        'I enjoy building full-stack TypeScript web apps and automating API workflows.',
    },
  },
  {
    label: 'Duplicate Test (Alya)',
    data: {
      name: 'Alya Putri',
      email: 'alya.putri@ui.ac.id',
      phone: '0812-3456-7801',
      university: 'Universitas Indonesia',
      interestAnswer: 'I want to lead a team',
    },
  },
  {
    label: 'Invalid Phone Failure',
    data: {
      name: 'Raka Wijaya',
      email: 'raka.wijaya@ugm.ac.id',
      phone: '081-BROKEN',
      university: 'Universitas Gadjah Mada',
      interestAnswer: 'I want to explore international volunteering.',
    },
  },
];

export function NewSignupModal({
  isOpen,
  onClose,
  onSubmit,
}: NewSignupModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [university, setUniversity] = useState('');
  const [interestAnswer, setInterestAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const applyPreset = (data: IngestLeadInput) => {
    setName(data.name);
    setEmail(data.email);
    setPhone(data.phone);
    setUniversity(data.university);
    setInterestAnswer(data.interestAnswer);
    setError(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !phone.trim()) {
      setError('Name, email, and WhatsApp phone number are required.');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        name,
        email,
        phone,
        university,
        interestAnswer,
      });
      setName('');
      setEmail('');
      setPhone('');
      setUniversity('');
      setInterestAnswer('');
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to process EXPA signup.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-signup-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2
              id="new-signup-title"
              className="font-display text-base font-semibold text-slate-900"
            >
              Ingest New EXPA Registration
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Runs duplicate check, data validation, Gemini AI classification,
              and personalized WhatsApp drafting.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-2">
              Quick Scenario Presets
            </p>
            <div className="flex flex-wrap gap-1.5">
              {TEST_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => applyPreset(preset.data)}
                  className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Alya Putri"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                WhatsApp Number
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+6281234567890"
                className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@university.ac.id"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                University
              </label>
              <input
                type="text"
                value={university}
                onChange={(e) => setUniversity(e.target.value)}
                placeholder="e.g. Universitas Indonesia"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              EXPA Signup Answer (Why do you want to join AIESEC?)
            </label>
            <textarea
              rows={3}
              value={interestAnswer}
              onChange={(e) => setInterestAnswer(e.target.value)}
              placeholder="e.g. I want to lead a team and organize global youth projects."
              className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 leading-relaxed"
            />
          </div>

          {error && <p className="text-xs font-medium text-red-700">{error}</p>}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#037EF3] hover:bg-[#0266CC] text-xs font-medium text-white transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {submitting
                ? 'Running AI Pipeline...'
                : 'Process & Draft Message'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
