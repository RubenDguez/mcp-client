import { MessageParam, Tool } from "@anthropic-ai/sdk/resources/messages/messages.mjs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import readline from "readline/promises";
import { AnthropicClient } from "../models/AnthropicClient.js";
import { CopilotClient } from "../models/CopilotClient.js";
import { OpenAIClient } from "../models/OpenAIClient.js";
import { ServerError } from "../Error/index.js";

export default class Server {
    private mcp: Client;
    private transport: StdioClientTransport | null = null;
    private llm: any;
    private tools: Tool[] = [];
    private modelName: string | undefined;

    constructor(modelProvider: string, apiKey: string, modelName?: string) {
        this.mcp = new Client({ name: "mcp-client-cli", version: "1.0.0" });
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
    }

    async connectToServer(serverScriptPath: string) {
        try {
            const isJs = serverScriptPath.endsWith(".js");
            const isPy = serverScriptPath.endsWith(".py");
            if (!isJs && !isPy) {
                throw new ServerError("Server script must be a .js or .py file");
            }
            const command = isPy
                ? process.platform === "win32"
                    ? "python"
                    : "python3"
                : process.execPath;

            this.transport = new StdioClientTransport({
                command,
                args: [serverScriptPath],
            });
            await this.mcp.connect(this.transport);

            const toolsResult = await this.mcp.listTools();
            this.tools = toolsResult.tools.map((tool) => {
                return {
                    name: tool.name,
                    description: tool.description,
                    input_schema: tool.inputSchema,
                };
            });
            console.log(
                "Connected to server with tools:",
                this.tools.map(({ name }) => name)
            );
        } catch (e) {
            console.log("Failed to connect to MCP server: ", e);
            throw new ServerError("Failed to connect to MCP server");
        }
    }

    async processQuery(query: string) {
        const messages: MessageParam[] = [
            {
                role: "user",
                content: query,
            },
        ];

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

                const result = await this.mcp.callTool({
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
        await this.mcp.close();
    }
}
