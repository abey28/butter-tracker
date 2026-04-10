-- 建立使用者權限表
CREATE TABLE IF NOT EXISTS users (
  email TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff',
  created_at TEXT DEFAULT (datetime('now'))
);

-- 建立 KV 儲存表（用來存整份 clients+deals JSON，取代 JSONBin）
CREATE TABLE IF NOT EXISTS kv_store (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- 預設人員帳號（請修改為實際信箱）
INSERT OR IGNORE INTO users (email, name, role) VALUES
  ('spliu@thec.tw', '劉世平', 'manager'),
  ('slin@thec.tw', '林宗柏', 'manager'),
  ('alin@thec.tw', '林慶宗', 'staff'),
  ('tlee@thec.tw', '李穎婷', 'staff');
