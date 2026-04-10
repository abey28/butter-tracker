// functions/api/users.js
// 使用者管理（只有主管可以用）

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-User-Email",
  "Content-Type": "application/json",
};

async function getUser(env, email) {
  if (!email) return null;
  return await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email.toLowerCase().trim()).first();
}

// GET: 取得所有使用者（只有主管）
export async function onRequestGet(context) {
  const { request, env } = context;
  const email = request.headers.get("X-User-Email");
  const user = await getUser(env, email);

  if (!user || user.role !== "manager") {
    return new Response(JSON.stringify({ ok: false, error: "只有主管可以管理使用者" }), { headers: CORS, status: 403 });
  }

  const users = await env.DB.prepare("SELECT email, name, role, created_at FROM users ORDER BY role DESC, name").all();
  return new Response(JSON.stringify({ ok: true, users: users.results }), { headers: CORS });
}

// POST: 新增或編輯使用者（只有主管）
export async function onRequestPost(context) {
  const { request, env } = context;
  const email = request.headers.get("X-User-Email");
  const user = await getUser(env, email);

  if (!user || user.role !== "manager") {
    return new Response(JSON.stringify({ ok: false, error: "只有主管可以新增使用者" }), { headers: CORS, status: 403 });
  }

  const { newEmail, name, role, editMode } = await request.json();

  if (!newEmail || !name) {
    return new Response(JSON.stringify({ ok: false, error: "信箱和姓名不能空白" }), { headers: CORS, status: 400 });
  }

  try {
    if (editMode) {
      // 編輯模式：更新姓名和角色
      await env.DB.prepare("UPDATE users SET name = ?, role = ? WHERE email = ?")
        .bind(name, role || "staff", newEmail.toLowerCase().trim()).run();
    } else {
      // 新增模式
      await env.DB.prepare("INSERT INTO users (email, name, role) VALUES (?, ?, ?)")
        .bind(newEmail.toLowerCase().trim(), name, role || "staff").run();
    }
    return new Response(JSON.stringify({ ok: true }), { headers: CORS });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: editMode ? "更新失敗" : "此信箱已存在" }), { headers: CORS, status: 400 });
  }
}

// DELETE: 移除使用者（只有主管）
export async function onRequestDelete(context) {
  const { request, env } = context;
  const email = request.headers.get("X-User-Email");
  const user = await getUser(env, email);

  if (!user || user.role !== "manager") {
    return new Response(JSON.stringify({ ok: false, error: "只有主管可以刪除使用者" }), { headers: CORS, status: 403 });
  }

  const { targetEmail } = await request.json();
  await env.DB.prepare("DELETE FROM users WHERE email = ?").bind(targetEmail).run();
  return new Response(JSON.stringify({ ok: true }), { headers: CORS });
}

export async function onRequestOptions() {
  return new Response(null, { headers: CORS });
}
