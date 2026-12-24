export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "کلید Gemini هنوز در تنظیمات سرور ثبت نشده است." });
  }

  try {
    const incoming = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages = incoming
      .filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .slice(-20)
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content.slice(0, 8000) }]
      }));

    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return res.status(400).json({ error: "پیام معتبر ارسال نشده است." });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "x-goog-api-key": apiKey,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{
              text: "You are NOVA AI, a helpful, clear, and safe assistant. Reply in the language used by the user. For Persian, use natural conversational Persian. Keep answers appropriate for a teenage audience."
            }]
          },
          contents: messages,
          generationConfig: {
            maxOutputTokens: 1200,
            temperature: 0.7
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini API error:", data?.error?.message || response.status);
      return res.status(response.status >= 500 ? 502 : 400).json({
        error: "ارتباط با سرویس Gemini ناموفق بود. کلید API و دسترسی مدل را بررسی کن."
      });
    }

    const reply = (data.candidates?.[0]?.content?.parts || [])
      .filter((part) => typeof part.text === "string")
      .map((part) => part.text)
      .join("\n")
      .trim();

    if (!reply) {
      console.error("Gemini returned no text:", data?.promptFeedback || "No candidate text");
      return res.status(502).json({ error: "پاسخ متنی از Gemini دریافت نشد." });
    }

    return res.status(200).json({ reply });
  } catch (error) {
    console.error("NOVA server error:", error);
    return res.status(500).json({ error: "خطای داخلی سرور رخ داد." });
  }
}
