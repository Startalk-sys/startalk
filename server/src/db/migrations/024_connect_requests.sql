CREATE TABLE IF NOT EXISTS connect_requests (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  investor_id   UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  startup_name  VARCHAR(200) NOT NULL,
  why           TEXT NOT NULL,
  funding_stage VARCHAR(100),
  ask_amount    VARCHAR(100),
  status        VARCHAR(20) NOT NULL DEFAULT 'pending',
  conversation_id UUID REFERENCES direct_conversations(id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(sender_id, investor_id)
);

CREATE INDEX IF NOT EXISTS idx_connect_req_investor ON connect_requests(investor_id);
CREATE INDEX IF NOT EXISTS idx_connect_req_sender   ON connect_requests(sender_id);
