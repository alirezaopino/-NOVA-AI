export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "کلید API هنوز در تنظیمات سرور ثبت نشده است." });
  }

  try {
    const incoming = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const messages = incoming
      .filter((m) => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .slice(-20)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 8000) }));

    if (!messages.length || messages[messages.length - 1].role !== "user") {
      return res.status(400).json({ error: "پیام معتبر ارسال نشده است." });
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini",
        instructions: "You are NOVA AI, a helpful, clear, and safe assistant. Reply in the language used by the user. For Persian, use natural conversational Persian. Keep answers appropriate for a teenage audience.",
        input: messages.map((m) => ({
          role: m.role,
          content: [{ type: "input_text", text: m.content }]
        })),
        max_output_tokens: 1200
      })
    });

    const data = await response.json();
    if (!response.ok) {
      console.error("OpenAI API error:", data?.error?.message || response.status);
      return res.status(response.status >= 500 ? 502 : 400).json({
        error: "ارتباط با سرویس هوش مصنوعی ناموفق بود. تنظیمات API را بررسی کن."
      });
    }

    const reply = (data.output || [])
      .flatMap((item) => item.content || [])
      .filter((part) => part.type === "output_text")
      .map((part) => part.text)
      .join("\n")
      .trim();

    if (!reply) return res.status(502).json({ error: "پاسخ خالی از سرویس دریافت شد." });
    return res.status(200).json({ reply });
  } catch (error) {
    console.error("NOVA server error:", error);
    return res.status(500).json({ error: "خطای داخلی سرور رخ داد." });
  }
}
