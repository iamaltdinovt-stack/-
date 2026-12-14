// Telegram webhook scaffold for Cloudflare Workers.
// This version safely receives group text messages and stores recent messages in KV.
// It DOES NOT parse timetable changes or publish schedule updates yet.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "GET" && url.pathname === "/") {
      return new Response("9A Telegram webhook is running.", { status: 200 });
    }
    if (request.method !== "POST" || url.pathname !== "/telegram") {
      return new Response("Not found", { status: 404 });
    }
    const secret = request.headers.get("X-Telegram-Bot-Api-Secret-Token");
    if (!env.TELEGRAM_WEBHOOK_SECRET || secret !== env.TELEGRAM_WEBHOOK_SECRET) {
      return new Response("Unauthorized", { status: 401 });
    }
    let update;
    try { update = await request.json(); }
    catch { return new Response("Bad JSON", { status: 400 }); }

    const msg = update.message || update.edited_message;
    if (msg && msg.chat && msg.text && env.MESSAGES) {
      const record = {
        date: new Date().toISOString(),
        chat_id: String(msg.chat.id),
        chat_title: msg.chat.title || "",
        from: msg.from?.username || msg.from?.first_name || "unknown",
        text: msg.text.slice(0, 4000)
      };
      const key = `msg:${Date.now()}:${update.update_id || "na"}`;
      await env.MESSAGES.put(key, JSON.stringify(record), { expirationTtl: 60 * 60 * 24 * 14 });
      await env.MESSAGES.put("latest", JSON.stringify(record), { expirationTtl: 60 * 60 * 24 * 14 });
    }
    return new Response("OK", { status: 200 });
  }
};
