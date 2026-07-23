import { EventPayloadMap } from "../types";
import { logger } from "../plugins/logger";

type Handler<E extends keyof EventPayloadMap> = (
  payload: EventPayloadMap[E],
) => Promise<void> | void;

/**
 * Minimal in-memory pub/sub bus. Handlers for an event run concurrently via
 * Promise.allSettled so one failing subscriber (e.g. the AI call) can't stop
 * the others (e.g. the booking) from completing.
 */
export class EventBus {
  private handlers = new Map<keyof EventPayloadMap, Handler<any>[]>();

  subscribe<E extends keyof EventPayloadMap>(event: E, handler: Handler<E>): void {
    const list = this.handlers.get(event) ?? [];
    list.push(handler);
    this.handlers.set(event, list);
  }

  unsubscribe<E extends keyof EventPayloadMap>(event: E, handler: Handler<E>): void {
    const list = this.handlers.get(event);
    if (!list) return;
    this.handlers.set(
      event,
      list.filter((existing) => existing !== handler),
    );
  }

  async publish<E extends keyof EventPayloadMap>(
    event: E,
    payload: EventPayloadMap[E],
  ): Promise<void> {
    const list = this.handlers.get(event) ?? [];
    const results = await Promise.allSettled(list.map((handler) => handler(payload)));

    for (const result of results) {
      if (result.status === "rejected") {
        logger.error({ event, err: result.reason }, "event handler failed");
      }
    }
  }
}
