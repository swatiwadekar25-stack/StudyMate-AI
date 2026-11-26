
import { ai, GEMINI_MODEL } from "../config/gemini.js";

export const chatWithAssistant = async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        message: "Please enter a message.",
      });
    }

    const validHistory = Array.isArray(history)
      ? history.slice(-12).filter(
          (item) =>
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string"
        )
      : [];

    const conversation = validHistory
      .map((item) => {
        const role = item.role === "assistant" ? "AI Assistant" : "Student";
        return `${role}: ${item.content}`;
      })
      .join("\n\n");

    const prompt = `
You are StudyMate AI, a friendly and intelligent AI learning assistant.

Your responsibilities:
1. Explain difficult concepts in simple student-friendly language.
2. Help students understand programming and academic subjects.
3. Create personalized study plans.
4. Generate practice questions and examples.
5. Give step-by-step explanations.
6. Encourage students to learn independently.
7. Use headings, bullet points and examples where useful.
8. Keep answers clear, structured and easy to understand.

Important:
- Never unnecessarily complicate explanations.
- For programming questions, provide code examples when useful.
- If a student makes a mistake, explain it politely.
- Answer the student's actual question.

Previous conversation:
${conversation || "No previous conversation."}

Student's latest message:
${message}

Provide a helpful response:
`;

    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: prompt,
      config: {
        temperature: 0.5,
      },
    });

    const reply = response.text?.trim();

    if (!reply) {
      return res.status(502).json({
        message: "AI could not generate a response. Please try again.",
      });
    }

    return res.status(200).json({
      success: true,
      reply,
    });
  } catch (error) {
    console.error("AI Assistant Error:", error);

    return res.status(500).json({
      message: "Failed to communicate with AI Assistant.",
    });
  }
};

