import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import type { InterestCategory } from './src/types/expa.js';
import { automationStore } from './server/store.js';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json());

  // Health & Dashboard Snapshot
  app.get('/api/dashboard', (_req, res) => {
    res.json(automationStore.getSnapshot());
  });

  // Ingest a single EXPA registration
  app.post('/api/leads/ingest', async (req, res) => {
    try {
      const { name, email, phone, university, interestAnswer, expaId } = req.body ?? {};
      if (typeof name !== 'string' || typeof email !== 'string' || typeof phone !== 'string') {
        res.status(400).json({ error: 'Name, email, and phone fields are required.' });
        return;
      }

      const result = await automationStore.ingestLead({
        name,
        email,
        phone,
        university: typeof university === 'string' ? university : '',
        interestAnswer: typeof interestAnswer === 'string' ? interestAnswer : '',
        expaId: typeof expaId === 'string' ? expaId : undefined,
      });

      res.json({
        ...result,
        snapshot: automationStore.getSnapshot(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to ingest EXPA signup.';
      res.status(500).json({ error: message });
    }
  });

  // Sync a batch of mock EXPA signups through the real Gemini pipeline
  app.post('/api/leads/sync-mock', async (req, res) => {
    try {
      const count = Number(req.body?.count) || 2;
      const clampedCount = Math.min(Math.max(count, 1), 3);
      const result = await automationStore.syncMockBatch(clampedCount);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to sync mock EXPA signups.';
      res.status(500).json({ error: message });
    }
  });

  // Update WhatsApp draft or manual classification override
  app.patch('/api/leads/:id/draft', (req, res) => {
    try {
      const { id } = req.params;
      const { whatsappDraft, classification } = req.body ?? {};
      const lead = automationStore.updateDraft(id, {
        whatsappDraft: typeof whatsappDraft === 'string' ? whatsappDraft : undefined,
        classification: classification as InterestCategory | undefined,
      });
      res.json({ lead, snapshot: automationStore.getSnapshot() });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update draft.';
      res.status(404).json({ error: message });
    }
  });

  // Approve draft & log contact in Contact Log (enforces duplicate prevention)
  app.post('/api/leads/:id/approve-contact', (req, res) => {
    try {
      const { id } = req.params;
      const contactedBy =
        typeof req.body?.contactedBy === 'string' && req.body.contactedBy.trim()
          ? req.body.contactedBy.trim()
          : 'LC Engagement Coordinator';
      const result = automationStore.approveAndLogContact(id, contactedBy);
      res.json({
        ...result,
        snapshot: automationStore.getSnapshot(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to log contact.';
      res.status(400).json({ error: message, snapshot: automationStore.getSnapshot() });
    }
  });

  // Retry failed lead with optional corrected phone/interest answer
  app.post('/api/leads/:id/retry', async (req, res) => {
    try {
      const { id } = req.params;
      const { phone, interestAnswer } = req.body ?? {};
      const lead = await automationStore.retryLeadPipeline(id, {
        phone: typeof phone === 'string' ? phone : undefined,
        interestAnswer: typeof interestAnswer === 'string' ? interestAnswer : undefined,
      });
      res.json({ lead, snapshot: automationStore.getSnapshot() });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Retry failed.';
      res.status(400).json({ error: message, snapshot: automationStore.getSnapshot() });
    }
  });

  // Resolve a Human-in-the-loop Alert
  app.post('/api/alerts/:id/resolve', (req, res) => {
    try {
      const { id } = req.params;
      const resolutionNote =
        typeof req.body?.resolutionNote === 'string' ? req.body.resolutionNote : '';
      const alert = automationStore.resolveAlert(id, resolutionNote);
      res.json({ alert, snapshot: automationStore.getSnapshot() });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to resolve alert.';
      res.status(404).json({ error: message });
    }
  });

  // Trigger a deterministic pipeline validation failure to demonstrate Human-in-the-loop Alerts
  app.post('/api/alerts/simulate-failure', (_req, res) => {
    const result = automationStore.simulateFailureCase();
    res.json({
      ...result,
      snapshot: automationStore.getSnapshot(),
    });
  });

  // Reset demo data
  app.post('/api/reset', (_req, res) => {
    const snapshot = automationStore.resetDemo();
    res.json(snapshot);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EXPA LeadOps server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
