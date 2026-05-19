import OpenAI from "openai";

export class OpenAIClient {
    client: any;
    constructor(opts: { apiKey?: string }) {
        this.client = new OpenAI({ apiKey: opts.apiKey });
    }

    get messages() {
        return {
            create: async (opts: any) => {
                const model = opts.model;
                const max_tokens = opts.max_tokens;
                const incoming = opts.messages || [];

                const openaiMessages = incoming.map((m: any) => ({
                    role: m.role,
                    content:
                        typeof m.content === "string"
                            ? m.content
                            : m.content?.text ?? JSON.stringify(m.content),
                }));

                const res = await this.client.chat.completions.create({
                    model,
                    messages: openaiMessages,
                    max_tokens,
                });

                const text =
                    res.choices?.[0]?.message?.content ?? res.choices?.[0]?.message ?? "";

                return { content: [{ type: "text", text }] };
            },
        };
    }
}
