import aj from '../../config/arcjet/arcjet.js';
import { slidingWindow } from '@arcjet/node';
import logger from '../../config/logger/winston.js';

const arcjetMiddleware = async (req, res, next) => {
  if (!aj) {
    return next();
  }

  try {
    const role = req.user?.role || 'guest';
    let limit;
    let message;

    switch (role) {
      case 'admin':
        limit = 20;
        message = 'Admin rate limit exceeded';
        break;
      case 'user':
        limit = 10;
        message = 'User rate limit exceeded';
        break;
      case 'guest':
        limit = 5;
        message = 'Guest rate limit exceeded';
        break;
    }
    const client = aj.withRule(slidingWindow({ mode: 'LIVE', interval: '1m', max: limit }));
    const decision = await client.protect(req);
    if (decision.isErrored()) {
      logger.error(`Arcjet could not evaluate request: ${decision.reason.message}`);
      return res.status(503).json({
        message: 'Security check unavailable',
        error: decision.reason.message,
      });
    }

    if (decision.isDenied() && decision.reason.isBot()) {
      logger.error(`Request blocked by Arcjet: ${decision.reason}`, { ip: req.ip, method: req.method, path: req.path, agent: req.get('user-agent') });
      return res.status(403).json({ error: 'Access denied', message: decision.reason });
    }
    if (decision.isDenied() && decision.reason.isRateLimit()) {
      logger.error(`Request blocked by Arcjet: ${decision.reason}`, { ip: req.ip, method: req.method, path: req.path, agent: req.get('user-agent') });
      return res.status(429).json({ error: 'Too many requests', message });
    }
    if (decision.isDenied() && decision.reason.isShield()) {
      logger.error(`Request blocked by Arcjet: ${decision.reason}`, { ip: req.ip, method: req.method, path: req.path, agent: req.get('user-agent') });
      return res.status(403).json({ error: 'Access denied', message: decision.reason });
    }

    next();
  } catch (error) {
    logger.error(`Error in Arcjet middleware: ${error.message}`, { stack: error.stack });
    return res.status(500).json({ message: 'Internal server error' });
  }
};

export default arcjetMiddleware;