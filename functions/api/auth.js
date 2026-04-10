// functions/api/auth.js
// 驗證使用者身份（用公司信箱登入）

export async function onRequestPost(context) {
  const { request, env } = context;
  const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
  };

  try {
    const { email } = await request.json();

    if (!email || !email.includes("@")) {
      return new Response(JSON.stringify({ ok: false, error: "請輸入有效的公司信箱" }), { headers: CORS, status: 400 });
    }

    // 查詢資料庫
    const user = await env.DB.prepare("SELECT * FROM users WHERE email = ?").bind(email.toLowerCase().trim()).first();

    if (!user) {
      return new Response(JSON.stringify({ ok: false, error: "此信箱尚未獲得授權，請聯絡主管" }), { headers: CORS, status: 403 });
    }

    return new Response(JSON.stringify({ ok: true, user }), { headers: CORS });
  } catch (e) {
    return new Response(JSON.stringify({ ok: false, error: "系統錯誤：" + e.message }), { headers: CORS, status: 500 });
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
