import { badRequest, handleRoute, ok } from "@/shared/api/http";
import { requireUser } from "@/shared/auth";
import { whatsappSessionService } from "@/entities/whatsapp-session";

/** Format ID yang sama dengan validasi di Baileys, mencegah path traversal. */
const SAFE_ID_PATTERN = /^[A-Za-z0-9_-]+$/;

/**
 * Proxy aman (BFF) untuk mengambil status sesi WhatsApp dari service Baileys.
 *
 * Tanpa query `sessionId`, sesi diturunkan dari user yang sedang login. Dengan
 * `sessionId` (mis. sesi yang baru dibuat lewat "Link WhatsApp"), status sesi
 * itu yang diambil; kepemilikannya tetap diverifikasi Baileys lewat signature
 * owner. API Key Baileys hanya dipakai di sisi server.
 */
export async function GET(request: Request) {
  return handleRoute(async () => {
    const user = await requireUser();
    const sessionId = new URL(request.url).searchParams.get("sessionId");

    if (sessionId === null) {
      const resolvedSession = await whatsappSessionService.resolveSession(
        user.id,
      );

      return ok(resolvedSession, "Status sesi berhasil diambil");
    }

    if (!SAFE_ID_PATTERN.test(sessionId)) {
      return badRequest("sessionId tidak valid");
    }

    const session = await whatsappSessionService.getStatus(user.id, sessionId);

    return ok({ sessionId, session }, "Status sesi berhasil diambil");
  });
}
