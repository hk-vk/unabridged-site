-- The Android waitlist (worker/waitlist.ts). joined is an ISO 8601 time in UTC.
CREATE TABLE waitlist (
  email TEXT PRIMARY KEY,
  joined TEXT NOT NULL
);
