import { MessageParam, Tool } from "@anthropic-ai/sdk/resources/messages/messages.mjs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import readline from "readline/promises";
import { AnthropicClient } from "../models/AnthropicClient.js";
import { CopilotClient } from "../models/CopilotClient.js";
import { OpenAIClient } from "../models/OpenAIClient.js";
import { ServerError } from "../Error/index.js";
import fs from "fs";
import path from "path";

export default class Server {
    private mcpClients: Client[] = [];
    private transports: StdioClientTransport[] = [];
    private llm: any;
    private tools: Tool[] = [];
    private toolClientMap: Record<string, Client> = {};
    private modelName: string | undefined;
    private systemMessage: string = '';

    constructor(modelProvider: string, apiKey: string, modelName?: string) {
        this.mcpClients = [];
        this.modelName = modelName;

        switch (modelProvider) {
            case "anthropic":
                this.llm = new AnthropicClient({ apiKey });
                break;
            case "copilot":
                this.llm = new CopilotClient({ apiKey });
                break;
            case "openai":
                this.llm = new OpenAIClient({ apiKey });
                break;
            default:
                throw new ServerError(`Unsupported model provider: ${modelProvider}`);
        }

        this.loadSystemMessage();
    }

    get toolList() {
        return this.tools;
    }

    private loadSystemMessage() {
        let systemMessage: string;

        try {
            systemMessage = fs.readFileSync(path.resolve("src", "agent", "assistant.md"), "utf-8");
        } catch (error) {
            throw new ServerError("Failed to read system message, the file may be missing or unreadable.");
        }

        if (!systemMessage) {
            throw new ServerError("Failed to read system message");
        }

        this.systemMessage = systemMessage;
    }

    async connectToServer(name: string, command: string, serverArgs: string[]) {
        try {
            const transport = new StdioClientTransport({
                command,
                args: serverArgs,
            });

            const clientName = name ?? `mcp-client-${this.mcpClients.length + 1}`;
            const client = new Client({ name: clientName, version: "1.0.0" });
            await client.connect(transport);

            const toolsResult = await client.listTools();
            const newTools = toolsResult.tools.map((tool) => ({
                name: tool.name,
                description: tool.description,
                input_schema: tool.inputSchema,
            }));

            // Merge tools, avoiding duplicates by name
            for (const t of newTools) {
                if (!this.tools.find((existing) => existing.name === t.name)) {
                    this.tools.push(t as Tool);
                    // map tool name to the client that provides it
                    this.toolClientMap[t.name] = client;
                }
            }

            this.transports.push(transport);
            this.mcpClients.push(client);
        } catch (e) {
            console.log("Failed to connect to MCP server(s): ", e);
            throw new ServerError("Failed to connect to MCP server(s)");
        }
    }

    async processQuery(query: string) {
        const messages: MessageParam[] = [];

        messages.push({ role: "assistant", content: this.systemMessage });

        messages.push({ role: "user", content: query });

        const createOpts: any = {
            max_tokens: 1000,
            messages,
            tools: this.tools,
        };
        if (this.modelName) createOpts.model = this.modelName;

        const response = await this.llm.messages.create(createOpts);

        const finalText: string[] = [];

        const contents = response?.content ?? [];
        for (const content of contents) {
            if (content.type === "text") {
                finalText.push(content.text);
            } else if (content.type === "tool_use") {
                const toolName = content.name;
                const toolArgs = content.input as { [x: string]: unknown } | undefined;

                const ownerClient = this.toolClientMap[toolName];
                if (!ownerClient) {
                    throw new ServerError(`Tool not found: ${toolName}`);
                }

                const result = await ownerClient.callTool({
                    name: toolName,
                    arguments: toolArgs,
                });
                finalText.push(
                    `[Calling tool ${toolName} with args ${JSON.stringify(toolArgs)}]`
                );

                messages.push({
                    role: "user",
                    content: result.content as string,
                });

                // Ask the configured LLM for a follow-up response. For Anthropic
                // this will behave the same as before; for Copilot you must
                // implement `CopilotClient.messages.create` to return a
                // compatible response shape.
                const followupOpts: any = {
                    max_tokens: 1000,
                    messages,
                };
                if (this.modelName) followupOpts.model = this.modelName;

                const response2 = await this.llm.messages.create(followupOpts);

                const texts = response2?.content ?? [];
                finalText.push(
                    Array.isArray(texts) && texts[0]?.type === "text" ? texts[0].text : ""
                );
            }
        }

        return finalText.join("\n");
    }

    async chatLoop() {
        const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout,
        });

        try {
            console.log("\nMCP Client Started!");
            console.log("Type your queries or 'quit' to exit.");

            while (true) {
                const message = await rl.question("\nQuery: ");
                if (message.toLowerCase() === "quit") {
                    break;
                }
                const response = await this.processQuery(message);
                console.log("\n" + response);
            }
        } finally {
            rl.close();
        }
    }

    async cleanup() {
        // Close all MCP client connections
        for (const client of this.mcpClients) {
            try {
                await client.close();
            } catch (e) {
                // ignore errors during cleanup
            }
        }
        this.mcpClients = [];
        this.transports = [];
    }
}
