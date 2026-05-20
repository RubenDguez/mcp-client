export class ConfigError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "Config Error";
    }
}

export class ServerError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "Server Error";
    }
}

export class ToolError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "Tool Error";
    }
}

export class LLMError extends Error {
    constructor(message: string) {
        super(message);
        this.name = "LLM Error";
    }
}
