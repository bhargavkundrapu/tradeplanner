const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

/**
 * Basic in-memory rate limiter.
 * @param key Unique key to identify the client (e.g. IP address or user ID)
 * @param limit Maximum number of allowed requests in the window
 * @param windowMs Time window in milliseconds (default 1 minute)
 * @returns boolean True if the client is rate-limited, false otherwise
 */
export function isRateLimited(key: string, limit: number = 10, windowMs: number = 60000): boolean {
  const now = Date.now();
  const clientData = rateLimitMap.get(key);

  if (!clientData) {
    rateLimitMap.set(key, {
      count: 1,
      resetTime: now + windowMs,
    });
    return false;
  }

  if (now > clientData.resetTime) {
    // Window expired, reset counter
    rateLimitMap.set(key, {
      count: 1,
      resetTime: now + windowMs,
    });
    return false;
  }

  clientData.count++;
  if (clientData.count > limit) {
    return true;
  }

  return false;
}
