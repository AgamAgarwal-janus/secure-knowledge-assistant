import { logAudit } from './auditLogger.js';

export async function withAudit({ user, tool, query = '' }, operation) {
  const startTime = Date.now();

  let outcome = 'error';

  try {
    const result = await operation();

    if (
      result?.found === false ||
      (Array.isArray(result) && result.length === 0)
    ) {
      outcome = 'not_found';
    } else {
      outcome = 'success';
    }

    return result;
  } catch (error) {
    if (error.message === 'Unauthorized') {
      outcome = 'unauthorized';
    } else if (error.message === 'Invalid input') {
      outcome = 'invalid_input';
    }

    throw error;
  } finally {
    await logAudit({
      team: user?.team,
      tool,
      query,
      outcome,
      durationMs: Date.now() - startTime,
    });
  }
}
