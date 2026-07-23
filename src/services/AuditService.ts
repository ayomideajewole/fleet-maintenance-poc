import { PrismaClient, AuditLog } from "@prisma/client";
import { logger } from "../plugins/logger";

export class AuditService {
  constructor(private prisma: PrismaClient) {}

  async record(event: string, payload: unknown): Promise<void> {
    // Prisma's Json columns can't take raw Date objects, so round-trip
    // through JSON to get plain, serializable values.
    const serializedPayload = JSON.parse(JSON.stringify(payload));

    await this.prisma.auditLog.create({ data: { event, payload: serializedPayload } });
    logger.debug({ event }, "audit log recorded");
  }

  listAll(): Promise<AuditLog[]> {
    return this.prisma.auditLog.findMany({ orderBy: { createdAt: "desc" } });
  }
}
