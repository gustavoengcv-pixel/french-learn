import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { messages, systemPrompt } = await req.json();

    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY.startsWith("sk-your")) {
      return NextResponse.json(
        {
          content: `Olá! Sou a Claire, sua tutora de francês. 🇫🇷

Estou em **modo demonstração** no momento — minha IA ainda não foi ativada.

Para me ativar é simples:
1. Acesse **platform.openai.com** e crie uma conta gratuita
2. Gere uma chave de API (começa com \`sk-...\`)
3. Abra o arquivo \`.env.local\` na pasta do projeto
4. Substitua \`sk-your-openai-key-here\` pela sua chave
5. Reinicie o servidor com \`npm run dev\`

Enquanto isso, posso te dizer: **Bonjour** significa *Bom dia* e é a palavra mais importante do francês! 😊`,
        },
        { status: 200 }
      );
    }

    const completion = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        ...messages,
      ],
      max_tokens: 1000,
      temperature: 0.7,
    });

    const content = completion.choices[0]?.message?.content ?? "Desculpe, não consegui gerar uma resposta.";
    return NextResponse.json({ content });
  } catch (error: unknown) {
    console.error("Claire API error:", error);
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    return NextResponse.json(
      { content: `Erro ao conectar com a IA: ${message}` },
      { status: 200 }
    );
  }
}
