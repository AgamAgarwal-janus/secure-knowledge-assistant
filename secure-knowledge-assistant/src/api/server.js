import dotenv from 'dotenv';
dotenv.config({ quiet: true });

import express from 'express';
import cors from 'cors';

const { authenticateApiKey } = await import('../auth/apiKeyAuth.js');

const { default: knowledgeGraph } = await import('../graph/knowledgeGraph.js');

const { logAudit } = await import('../utils/auditLogger.js');

const app = express();

const PORT = process.env.PORT || 3001;

app.use(
  cors({
    origin: 'http://localhost:3000',
  }),
);

app.use(express.json({ limit: '20kb' }));

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'secure-knowledge-assistant',
  });
});

// Authentication middleware
async function authenticate(req, res, next) {
  const apiKey = req.headers['x-api-key'];

  const user = authenticateApiKey(apiKey);

  if (!user) {
    try {
      await logAudit({
        tool: 'authentication',
        outcome: 'unauthorized',
      });
    } catch (error) {
      return next(error);
    }

    return res.status(401).json({
      error: 'Unauthorized',
    });
  }

  req.user = user;

  next();
}

// Get authenticated user
app.get('/api/me', authenticate, (req, res) => {
  res.json({
    team: req.user.team,
  });
});

// Ask knowledge assistant
app.post('/api/ask', authenticate, async (req, res, next) => {
  const startTime = Date.now();

  const { question } = req.body ?? {};

  let outcome = 'error';

  try {
    if (
      typeof question !== 'string' ||
      !question.trim() ||
      question.length > 2000
    ) {
      outcome = 'invalid_input';

      return res.status(400).json({
        error: 'Invalid question',
      });
    }

    const result = await knowledgeGraph.invoke({
      question: question.trim(),
      team: req.user.team,
    });

    outcome = result.answer === "I don't know" ? 'refused' : 'success';

    await logAudit({
      team: req.user.team,
      tool: 'ask',
      query: question,
      outcome,
      durationMs: Date.now() - startTime,
    });

    return res.json({
      answer: result.answer,
      citations: result.citations,
      team: req.user.team,
      durationMs: Date.now() - startTime,
    });
  } catch (error) {
    return next(error);
  } finally {
    if (outcome === 'error' || outcome === 'invalid_input') {
      try {
        await logAudit({
          team: req.user.team,
          tool: 'ask',
          query: question,
          outcome,
          durationMs: Date.now() - startTime,
        });
      } catch {
        console.error('Audit logging failed');
      }
    }
  }
});

// Global error handler
app.use((error, req, res, next) => {
  console.error('API request failed');

  if (res.headersSent) {
    return next(error);
  }

  res.status(error.status === 400 ? 400 : 500).json({
    error: 'Unable to process request',
  });
});

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Knowledge API running on port ${PORT}`);
});
