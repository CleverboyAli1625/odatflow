import type { Request } from 'express';
import { ipKeyGenerator } from 'express-rate-limit';
import { isIP } from 'node:net';

export function parseForwardedFor(
  headerValue: string | string[] | undefined
): string | null {
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (!raw) return null;

  // RFC 7239 Forwarded sarlavhasidan birinchi "for=" qiymatini ajratib olish
  const firstEntry = raw.split(',')[0] ?? '';
  const match = firstEntry.match(/(?:^|;)\s*for=(?:"([^"]+)"|([^;\s,]+))/i);
  const candidate = (match?.[1] ?? match?.[2] ?? '').trim();
  if (!candidate || candidate.toLowerCase() === 'unknown' || candidate.startsWith('_')) {
    return null;
  }

  // IPv6 "[addr]:port" yoki "[addr]" formatini tozalash
  if (candidate.startsWith('[')) {
    const endBracket = candidate.indexOf(']');
    if (endBracket > 1) {
      const ipv6 = candidate.slice(1, endBracket);
      return isIP(ipv6) ? ipv6 : null;
    }
    return null;
  }

  if (isIP(candidate)) return candidate;

  // IPv4 "1.2.3.4:port" formatidan portni olib tashlash
  const lastColon = candidate.lastIndexOf(':');
  if (lastColon > 0) {
    const withoutPort = candidate.slice(0, lastColon);
    if (isIP(withoutPort) === 4) return withoutPort;
  }

  return null;
}

export function getClientKey(req: Request): string {
  const forwardedIp = parseForwardedFor(req.headers.forwarded);
  const ip = forwardedIp || req.ip || req.socket?.remoteAddress || '127.0.0.1';
  return isIP(ip) ? ipKeyGenerator(ip) : ip;
}
