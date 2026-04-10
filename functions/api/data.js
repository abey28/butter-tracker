// functions/api/data.js
// 方案C：後端依角色篩選資料
// - Staff GET：只回傳自己的 clients + deals
// - Staff PUT：只覆寫自己的 clients + deals，不影響其他人
// - Manager GET：回傳所有人資料
// - Manager PUT：覆寫所有資料

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-User-Email",
  "Content-Type": "application/json",
};

async function getUser(env, email) {
  if (!email) return null;
  return await env.DB.prepare("SELECT * FROM users WHERE email = ?")
    .bind(email.toLowerCase().trim()).first();
}

function readFullData(env) {
  return env.DB.prepare("SELECT value FROM kv_store WHERE key = 'butter_data'").first();
}

// GET: 讀取資料（Staff 只拿自己的，Manager 拿全部）
export async function onRequestGet(context) {
  const { request, env } = context;
  const email = request.headers.get("X-User-Email");
  const user = await getUser(env, email);
  if (!user) return new Response(JSON.stringify({ ok: false, error: "未授權" }), { headers: CORS, status: 401 });

  try {
    const row = await readFullData(env);
    if (!row) {
      return new Response(JSON.stringify({ ok: true, record: null, user }), { headers: CORS });
    }

    const fullData = JSON.parse(row.value);

    if (user.role === "manager") {
      // 主管：回傳全部資料
      return new Response(JSON.stringify({ ok: true, record: fullData, user }), { headers: CORS });
    } else {
      // Staff：只回傳自己名下的 clients + deals
      // 比對方式：clients.sales === user.name，deals.sales === user.name
      const myClients = (fullData.clients || []).filter(c => c.sales === user.name);
      const myDeals   = (fullData.deals   || []).filter(d => d.sales === user.name);
      const filtered  = { ...fullData, clients: myClients, deals: myDeals };
      return new Response(JSON.stringify({ ok: true, record: filtered, user }), { headers: CORS });
    }
  } catch(e) {
    return new Response(JSON.stringify({ ok: false, error: e.message }), { headers: CORS, status: 500 });
  }
}

// PUT: 儲存資料
// - Manager：整份覆寫
// - Staff：只覆寫自己的 clients + deals，其他人的資料保持不動
export async function onRequestPut(context) {
  const { request, env } = context;
  const email = request.headers.get("X-User-Email");
  const user = await getUser(env, email);
  if (!user) return new Response(JSON.stringify({ ok: false, error: "未授權" }), { headers: CORS, status: 401 });

  try {
    const body = await request.json();

    let finalData;

    if (user.role === "manager") {
      // 主管：直接覆寫整份
      finalData = { ...body, lastUpdated: new Date().toISOString() };
    } else {
      // Staff：先讀出現有完整資料
      const row = await readFullData(env);
      const existing = row ? JSON.parse(row.value) : { clients: [], deals: [] };

      // 把現有資料中屬於其他人的部分保留
      const othersClients = (existing.clients || []).filter(c => c.sales !== user.name);
      const othersDeals   = (existing.deals   || []).filter(d => d.sales !== user.name);

      // Staff 送來的資料只允許包含自己的 clients/deals
      // 額外防護：確保 Staff 送來的資料 sales 欄位都是自己
      const myClients = (body.clients || []).filter(c => c.sales === user.name);
      const myDeals   = (body.deals   || []).filter(d => d.sales === user.name);

      // 合併：其他人的資料 + 自己的新資料
      finalData = {
        ...existing,
        clients: [...othersClients, ...myClients],
        deals:   [...othersDeals,   ...myDeals],
        lastUpdated: new Date().toISOString(),
      };
    }

    const value = JSON.stringify(finalData);
    await env.DB.prepare(`
      INSERT INTO kv_store (key, value) VALUES ('butter_data', ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value
    `).bind(value).run();

    return new Response(JSON.stringify({ ok: true }), { headers: CORS });
  } catch(e) {
    return new Response(JSON.stringify({ ok: false, error: e.message }), { headers: CORS, status: 500 });
  }
}

export async function onRequestOptions() {
  return new Response(null, { headers: CORS });
}
