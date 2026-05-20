export default class MCPClientError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "MCP Client Error";
    }
}
