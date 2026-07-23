# Fleet Maintenance Platform (POC)

A small backend proving out how an AI-assisted fleet maintenance platform could
work: ingest vehicle data, detect upcoming MOT expiries, generate a friendly
reminder with an AI service, book a garage slot, and keep an audit trail —
all decoupled through an in-memory event bus.

This is a proof of concept built to demonstrate architecture, not a
production system. See [Assumptions](#assumptions) and
[Future Improvements](#future-improvements) for what's deliberately left out.

## Architecture

```
                        ┌─────────────────────┐
                        │   node-cron          │
                        │  DailyMaintenanceJob  │  (also triggerable via
                        └──────────┬───────────┘   POST /scheduler/run)
                                   │
                                   ▼
                     MaintenanceScheduler.checkUpcomingMOTs()
                        (finds vehicles due within N days)
                                   │
                                   ▼
                         EventBus.publish(MOT_DUE)
                       (Promise.allSettled — one failing
                        subscriber can't block another)
                    ┌──────────────┼──────────────┐
                    ▼              ▼              ▼
           ReminderService   BookingService   AuditService
                    │              │              │
                    ▼              ▼              │
              AIService      MockGarageProvider    │
           (generates SMS-    (simulated latency,  │
            style message)     returns booking)    │
                    │              │              │
                    ▼              ▼              │
              Reminder saved  Booking saved        │
                    │              │              │
                    └──publish─────┴──publish──────┤
                  REMINDER_CREATED  BOOKING_CREATED │
                          │              │          │
                          └──────────────┴──────────┘
                                   │
                                   ▼
                          AuditLog row written
                        (one per domain event)
```

Ingestion is a separate, synchronous flow:

```
POST /maintenance/sync → VehicleService → MotApiClient (MockMotProvider)
                                        → VehicleRepository.upsert (by registrationNumber)
                                        → { imported, updated }
```

### Layers

| Layer | Responsibility |
|---|---|
| `routes/` | HTTP boundary — Zod validation, status codes, delegates to services |
| `services/` | Business logic and orchestration |
| `repositories/` | Prisma queries, one per aggregate that needs more than trivial access |
| `integrations/` | Abstractions (`MotApiClient`, `BookingApiClient`) over external systems, with mock implementations |
| `events/` | In-memory `EventBus` decoupling the scheduler from its downstream effects |
| `jobs/` | node-cron wiring |
| `schemas/` | Zod request schemas |
| `types/` | Shared TypeScript types, including the event payload map |

Services that only ever need straightforward Prisma access (`BookingService`,
`AuditService`) talk to `PrismaClient` directly rather than going through a
repository — a repository there would just be a pass-through layer with no
logic of its own.

## Setup

Requires Node 20+ and Docker.

```bash
npm install
cp .env.example .env        # defaults work out of the box
docker compose up -d        # starts Postgres on localhost:5433
npx prisma migrate dev      # creates the schema
npm run dev                 # starts the API on :3300
```

Try the flow:

```bash
curl -X POST localhost:3300/maintenance/sync   # ingest sample vehicles
curl localhost:3300/maintenance/upcoming       # see who's due
curl -X POST localhost:3300/scheduler/run      # trigger reminders + bookings
curl localhost:3300/reminders
curl localhost:3300/bookings
curl localhost:3300/audit
```

The cron job (`MAINTENANCE_CRON`, default `* * * * *`) also runs this
automatically every minute so the effect is visible without calling
`/scheduler/run`.

### Environment variables

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | — | Postgres connection string |
| `PORT` | `3300` | API port |
| `USE_MOCK_AI` | `true` | Use `MockOpenAIService` instead of calling OpenAI |
| `OPENAI_API_KEY` | — | Only used if `USE_MOCK_AI=false` |
| `MOT_DUE_WINDOW_DAYS` | `30` | How far ahead to flag an MOT as due |
| `MAINTENANCE_CRON` | `* * * * *` | Cron expression for the scheduler (every minute, for demo purposes) |

## REST endpoints

| Method | Path | Description |
|---|---|---|
| `POST` | `/maintenance/sync` | Fetch vehicles from the mock MOT provider, upsert them |
| `GET` | `/vehicles` | List vehicles |
| `POST` | `/vehicles` | Create a vehicle manually |
| `GET` | `/vehicles/:id` | Get a vehicle |
| `GET` | `/maintenance/upcoming` | Vehicles due within the configured window (read-only) |
| `POST` | `/scheduler/run` | Run the due-MOT check now and publish `MOT_DUE` events |
| `GET` | `/reminders` | List generated reminders |
| `GET` | `/bookings` | List confirmed bookings |
| `GET` | `/audit` | List audit log entries |
| `GET` | `/mot/vehicles` | The mock MOT provider's own endpoint (inspect raw source data) |
| `POST` | `/garage/book` | The mock garage network's own booking endpoint |

## Design decisions

- **Event bus over direct calls.** `MaintenanceScheduler` doesn't know a
  reminder or a booking happens — it just publishes `MOT_DUE`.
  `ReminderService`, `BookingService`, and `AuditService` subscribe
  independently. This keeps the scheduler simple and means adding, say, a
  Slack notification later is a new subscriber, not a change to existing
  code.
- **`Promise.allSettled` in the bus.** If `ReminderService` fails (e.g. the
  AI call throws), `BookingService` and `AuditService` still run. Failures
  are logged, not swallowed.
- **Two mock provider endpoints double as real routes** (`GET /mot/vehicles`,
  `POST /garage/book`). They represent what the *external* system's API
  would look like, and are useful to poke at directly. Internally,
  `VehicleService` and `BookingService` call the same provider classes
  in-process rather than over HTTP — no reason to pay for a loopback HTTP
  call in a monolith.
- **AI is abstracted behind `AIService`.** `MockOpenAIService` is deterministic
  and free, so the demo works without an API key. `OpenAIService` is a real,
  working implementation behind the same interface, selected via
  `USE_MOCK_AI`, and falls back to the mock on any API failure.
- **Repositories only where they earn their keep.** `VehicleRepository` and
  `ReminderRepository` exist because vehicle upserts and reminder creation
  have some shape to them. `BookingService`/`AuditService` use `PrismaClient`
  directly — an extra layer there would just forward calls.
- **Zod for both request validation and env parsing.** Bad input fails fast
  with a 400 and a clear field-level error; a bad `.env` fails at boot
  instead of at some unrelated runtime call.

## Assumptions

- MOT data ingestion is pull-based and idempotent by registration number —
  no webhook from the DVSA is modeled.
- "Due" means `motExpiryDate <= now + MOT_DUE_WINDOW_DAYS`, which also
  captures already-overdue vehicles (not just ones with a positive number of
  days remaining).
- One garage booking flow, no concept of the owner declining or
  rescheduling — a real system would need a two-way confirmation loop.
- No auth — every endpoint is open, per the brief.
- The cron interval is set to every minute for demo visibility; in the
  spec's own "daily" framing this would be a once-a-day job.

## Future improvements

- **Redis + BullMQ** in place of the in-memory `EventBus` and node-cron, so
  events and scheduled jobs survive a process restart and can be retried
  with backoff.
- **Real DVSA MOT History API** integration behind the existing
  `MotApiClient` interface — no changes needed above that boundary.
- **Webhooks** from the MOT/garage providers instead of polling, with
  signature verification.
- **Real OpenAI usage in production**, with prompt versioning and output
  validation (the current `OpenAIService` is functional but unmonitored).
- **Multi-provider model layer.** `AIService` is already an interface, so a
  provider-agnostic implementation (e.g. OpenAI as primary, Anthropic or a
  local model as fallback) could sit behind it and fail over automatically
  if one provider is down or rate-limited, instead of degrading straight to
  the canned mock message.
- **Retry queues** for failed reminder sends or booking calls, instead of
  logging and moving on.
- **Idempotency keys** on `/maintenance/sync` and `/scheduler/run` so a
  retried request (or an overlapping cron tick) can't double-book a vehicle.
- **A distributed event bus** (e.g. an outbox pattern + Kafka/SNS) once this
  runs on more than one instance, since the current bus is per-process
  memory only.
