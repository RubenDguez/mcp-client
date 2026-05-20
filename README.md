# MCP Client

A TypeScript-based Model Context Protocol (MCP) client that enables seamless integration with multiple AI model providers including Anthropic, OpenAI, and GitHub Copilot. This client connects to MCP servers to access external tools and resources within an interactive chat interface.

## Features

- **Multi-Provider Support**: Connect to multiple AI model providers
  - Anthropic (Claude models)
  - OpenAI (GPT models)
  - GitHub Copilot
- **MCP Server Integration**: Connect to multiple Model Context Protocol servers
- **Tool Management**: Automatically discover and manage tools from connected MCP servers
- **Interactive Chat Loop**: Built-in interactive conversation interface
- **Environment Configuration**: Simple `.env` based configuration
- **Type-Safe**: Full TypeScript support with compiled JavaScript output
- **Error Handling**: Comprehensive error handling and validation

## Prerequisites

- Node.js (v18 or later)
- npm or yarn
- API key for at least one supported model provider

## Installation

```bash
npm install
```

## Configuration

Create a `.env` file in the project root with the following variables:

```env
# Model Provider Configuration
MODEL_PROVIDER=anthropic              # Options: anthropic, openai, copilot (default: anthropic)
MODEL_NAME=claude-sonnet-4-6         # Optional - provider-specific model name
ANTHROPIC_API_KEY=your_anthropic_key # Required if using Anthropic
OPENAI_API_KEY=your_openai_key       # Required if using OpenAI
COPILOT_API_KEY=your_copilot_key     # Required if using Copilot
```

### Supported Models

**Default Models:**
- **Anthropic**: `claude-sonnet-4-6`
- **OpenAI**: `gpt-4o-mini`
- **Copilot**: Default model determined by Copilot

### MCP Servers Configuration

Configure MCP servers in `mcp.json`:

```json
{
  "servers": {
    "server_name": {
      "command": "command_to_run",
      "args": ["arg1", "arg2"]
    }
  }
}
```

**Example:**
```json
{
  "servers": {
    "todo_server": {
      "command": "npx",
      "args": ["-y", "/path/to/mcp-todo"]
    },
    "another_server": {
      "command": "node",
      "args": ["./server.js"]
    }
  }
}
```

## Usage

### Build the Project

```bash
npm run build
```

This compiles TypeScript to JavaScript and sets appropriate permissions on the output.

### Run the Client

```bash
node build/src/index.js
```

The client will:
1. Load configuration from environment variables
2. Connect to all configured MCP servers
3. Display available tools from connected servers
4. Start an interactive chat loop

## Project Structure

```
mcp-client/
├── src/
│   ├── index.ts                 # Entry point
│   ├── agent/
│   │   └── assistant.md         # System prompt for the AI model
│   ├── Error/
│   │   └── index.ts             # Error classes
│   ├── models/
│   │   ├── AnthropicClient.ts   # Anthropic integration
│   │   ├── CopilotClient.ts     # GitHub Copilot integration
│   │   └── OpenAIClient.ts      # OpenAI integration
│   ├── server/
│   │   └── index.ts             # MCP server manager
│   └── utils/
│       └── ModelProviderConfig.ts # Configuration management
├── build/                       # Compiled JavaScript output
├── package.json
├── tsconfig.json
├── mcp.json                     # MCP servers configuration
└── README.md
```

## Architecture

### Main Components

- **Server**: Manages MCP client connections, tool aggregation, and the chat loop
- **Model Clients**: Provider-specific integrations (Anthropic, OpenAI, Copilot)
- **Configuration**: Environment-based setup with validation
- **Error Handling**: Custom error classes for better error management

### Data Flow

1. Configuration is loaded from environment variables
2. The appropriate model provider client is initialized
3. MCP servers are connected via stdio transport
4. Tools from all servers are aggregated
5. Interactive chat loop begins, using the model to process user input and call tools

## Development

### Rebuild on Changes

```bash
npm run build
```

### Project Uses

- **TypeScript**: For type-safe development
- **@anthropic-ai/sdk**: Anthropic API integration
- **@modelcontextprotocol/sdk**: MCP protocol implementation
- **openai**: OpenAI API integration
- **dotenv**: Environment variable management

## Error Handling

The client includes custom error classes:
- `ConfigError`: Configuration-related errors
- `ServerError`: Server operation errors

Environment variables and MCP server configuration are validated on startup.

## Example Workflow

1. Set up environment variables with your API key
2. Configure MCP servers in `mcp.json`
3. Build the project: `npm run build`
4. Run: `node build/src/index.js`
5. Interact with the AI model in the chat loop
6. The model can use tools from connected MCP servers

## Troubleshooting

- **Missing API Key**: Ensure the required API key for your chosen provider is set in `.env`
- **MCP Server Connection Failed**: Verify the server configuration in `mcp.json` and that the servers are accessible
- **Build Errors**: Run `npm install` to ensure all dependencies are installed
- **Permission Denied**: The build script automatically sets execute permissions on the output file

## License

MIT
