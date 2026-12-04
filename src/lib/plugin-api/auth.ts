import { createHash, timingSafeEqual } from "crypto";

/**
 * Vérifie le token personnel du plugin Mac (`Authorization: Bearer <PLUGIN_API_TOKEN>`).
 * Comparaison en temps constant sur des empreintes SHA-256 (longueurs égales).
 */
export function isAuthorizedPluginRequest(request: Request): boolean {
  const expected = process.env.PLUGIN_API_TOKEN;
  if (!expected) return false;

  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match) return false;

  const a = createHash("sha256").update(match[1].trim()).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}
