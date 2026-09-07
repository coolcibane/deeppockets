/// `welfare_request` — **backend only**.
///
/// The reference schema marks this table `[B ONLY] Never stored on device` and
/// gives the reason: NFR-05 and BR-03. It is tokenised by design — there is no
/// foreign key to `app_user`, so no join path exists from a welfare request to
/// any peer-visible entity. Caching it on the handset would put a record of a
/// student asking for a meal voucher on the same device a friend might pick up,
/// which is exactly the outcome the tokenisation was designed to prevent.
///
/// The brief for this session asks that every table in the schema be preserved.
/// This file preserves the definition, in the shape a drift table would take,
/// but it is deliberately **not** registered in [DeepPocketsDatabase] and no
/// migration creates it. When the backend work starts, this is the shape to
/// build there.
///
/// ```sql
/// CREATE TABLE welfare_request (
///     request_id      TEXT PRIMARY KEY,
///     student_token   TEXT NOT NULL,          -- one-way token, not user_id
///     service_type    TEXT NOT NULL CHECK (service_type IN
///                         ('FOOD_GARDEN','MEAL_VOUCHER','PEER_TUTORING')),
///     justification   TEXT,
///     status          TEXT NOT NULL DEFAULT 'SUBMITTED'
///                     CHECK (status IN ('SUBMITTED','RECEIVED','ACTIONED','CLOSED')),
///     submitted_at    TEXT NOT NULL
/// );
/// CREATE INDEX idx_welfare_token ON welfare_request(student_token);
/// ```
///
/// The two enums it needs already exist in the domain layer as
/// `WelfareServiceType` and `WelfareStatus`, so the request can be built and
/// posted from the device without any of it being written to local storage.
library;
