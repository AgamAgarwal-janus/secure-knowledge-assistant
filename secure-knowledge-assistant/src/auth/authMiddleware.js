import { authenticateApiKey } from './apiKeyAuth.js';

export function authMiddleware(req, res, next) {
  const apiKey = req.headers['x-api-key'];

  const user = authenticateApiKey(apiKey);

  if (!user) {
    return res.status(401).json({
      error: 'Unauthorized',
    });
  }

  req.user = user;

  next();
}
