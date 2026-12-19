const MODEL = "gemini-3.5-flash-lite";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}

function isValidHistory(history) {
  if (!Array.isArray(history)) return false;
  if (history.length > 12) return false;

  return history.every((item) =>
    item &&
    (item.role === "user" || item.role === "model") &&
    Array.isArray(item.parts) &&
    item.parts.length > 0 &&
    typeof item.parts[0].text === "string" &&
    item.parts[0].text.length <= 12000
  );
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/api/health") {
      return json({ ok: true, configured: Boolean(env.GEMINI_API_KEY) });
    }

    if (url.pathname !== "/api/chat") {
      return env.ASSETS.fetch(request);
    }

    if (request.method !== "POST") {
      return json({ error: "Method not allowed." }, 405);
    }

    if (!env.GEMINI_API_KEY) {
      return json({ error: "The Gemini API key has not been configured in Cloudflare." }, 503);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Invalid JSON request." }, 400);
    }

    const message = typeof body.message === "string" ? body.message.trim() : "";
    const history = body.history ?? [];

    if (!message) return json({ error: "Please enter a message." }, 400);
    if (message.length > 12000) return json({ error: "Message is too long." }, 400);
    if (!isValidHistory(history)) return json({ error: "Invalid conversation history." }, 400);

    const contents = [...history, { role: "user", parts: [{ text: message }] }];

    try {
      const geminiResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": env.GEMINI_API_KEY
          },
          body: JSON.stringify({
            contents,
            systemInstruction: {
              parts: [{
                text: "You are a helpful, friendly AI assistant. Give clear, accurate answers. Explain difficult topics in simple language when appropriate."
              }]
            },
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 1200
            }
          })
        }
      );

      const result = await geminiResponse.json();

      if (!geminiResponse.ok) {
        const messageFromGoogle = result?.error?.message || "Gemini API request failed.";
        return json({ error: messageFromGoogle }, geminiResponse.status);
      }

      const reply = (result?.candidates?.[0]?.content?.parts || [])
        .map((part) => typeof part.text === "string" ? part.text : "")
        .join("")
        .trim();

      if (!reply) {
        return json({ error: "Gemini did not return a text response. Try another prompt." }, 502);
      }

      return json({ reply });
    } catch {
      return json({ error: "Could not connect to Gemini. Please try again." }, 502);
    }
  }
};
