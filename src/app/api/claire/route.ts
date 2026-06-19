import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const DEMO_RESPONSE = `Olá! Sou a Claire, sua tutora de francês. 🇫🇷

Estou em **modo demonstração** no momento — minha IA ainda não foi ativada.

Para me ativar é simples:
1. Acesse **aistudio.google.com** e faça login com sua conta Google
2. Clique em **Get API Key** → **Create API key**
3. Abra o arquivo \`.env.local\` na pasta do projeto
4. Substitua \`your-gemini-key-here\` pela sua chave (começa com \`AIza...\`)
5. Reinicie o servidor com \`npm run dev\`

Enquanto isso, posso te dizer: **Bonjour** significa *Bom dia* e é a palavra mais importante do francês! 😊`;

export async function POST(req: NextRequest) {
  try {
    const { messages, systemPrompt } = await req.json();

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.startsWith("your-gemini")) {
      return NextResponse.json({ content: DEMO_RESPONSE }, { status: 200 });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      systemInstruction: systemPrompt,
    });

    const lastMessage = messages[messages.length - 1];

    // Gemini exige que o histórico comece com role 'user' — descarta mensagens iniciais do modelo
    const prior = messages.slice(0, -1);
    const firstUserIdx = prior.findIndex((m: { role: string }) => m.role === "user");
    const history = (firstUserIdx >= 0 ? prior.slice(firstUserIdx) : []).map(
      (m: { role: string; content: string }) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })
    );

    const chat = model.startChat({ history });
    const result = await chat.sendMessage(lastMessage.content);
    const content = result.response.text();

    return NextResponse.json({ content });
  } catch (error: unknown) {
    console.error("Claire API error:", error);
    return NextResponse.json(
      { content: "Ops! Não consegui me conectar agora. Verifique sua conexão e tente novamente. Se o problema persistir, a Claire pode estar em manutenção momentânea.", isError: true },
      { status: 200 }
    );
  }
}
