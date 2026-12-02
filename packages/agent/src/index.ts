import "dotenv/config"
import { MCPAdapter } from "@langchain/mcp-adapters";
import { ChatOpenAI } from "@langchain/openai";
import { createDeepAgent } from "deepagents";

async function main() {
    // initialize the mcp client
    const mcp = new MCPAdapter({
        servers: {
            docs: {
                // url: "http://localhost:3000/mcp" // local (when we developed our own mcp server)
                url:"https://docs.langchain.com/mcp"
            }
        }
    });
    try {
        // finding available tools
        const mcpTools = await mcp.listTools();
        mcpTools.forEach((tool, index) => `${index + 1} - ${tool.name}`);

        // Initialize LLM
        const model = new ChatOpenAI({
            model: "gpt-4o-mini",
            temperature: 0
        })

        // create deep agent
        const agent = createDeepAgent({
            model,
            tools: mcpTools,
            systemPrompt: `You are an expert technical research assistant.
            Use the available documentation MCP tools to search and read official documentation.
            Always verify information using documentation.
            Never invent APIs or code exmaples.
            Provide clear explanations with reference.`
        });
        // Execute agent
        const result = await agent.invoke({
            messages: [
                {
                    role: "user",
                    content: `
                    Research how LangGraph handles persistence and checkpointing.
                    Explain:
                    1. What is checkpointing?
                    2. Why is it needed?
                    3. How dies it work?
                    4. Give a TypeScript esmaple.`
                }
            ]
        });

        // Print final response
        console.log("\nResearch Result:\n");
        console.log(result.messages.at(-1)?.content);

    } finally {
        await mcp.close();
    }
}
main().catch(console.error);