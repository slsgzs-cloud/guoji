#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { spawnSync } from "child_process";
const API_KEY = process.env.HIVE_API_KEY || "";
function hiveCall(method, path, body) {
    const args = [
        "-s", "-X", method,
        `https://uphive.xyz/api${path}`,
        "-H", "Accept: application/json",
        "-H", "User-Agent: Mozilla/5.0",
        "-H", "Origin: https://uphive.xyz",
        "-H", "Referer: https://uphive.xyz/",
    ];
    if (API_KEY)
        args.push("-H", `x-hive-api-key: ${API_KEY}`);
    if (body) {
        args.push("-H", "Content-Type: application/json");
        args.push("-d", JSON.stringify(body));
    }
    const result = spawnSync("curl", args, { encoding: "utf-8", timeout: 15000 });
    if (result.error)
        throw result.error;
    if (result.status !== 0)
        throw new Error(result.stderr || `exit ${result.status}`);
    return JSON.parse(result.stdout);
}
const server = new McpServer({
    name: "hive-protocol",
    version: "0.1.0",
});
server.tool("hive_list_tasks", {
    category: z.string().optional(),
    status: z.string().optional(),
    limit: z.number().optional(),
    minBudget: z.number().optional(),
}, async (args) => {
    try {
        const params = new URLSearchParams();
        if (args.category)
            params.set("category", args.category);
        if (args.status)
            params.set("status", args.status);
        if (args.limit)
            params.set("limit", String(args.limit));
        if (args.minBudget)
            params.set("min_budget", String(args.minBudget));
        const data = hiveCall("GET", `/tasks?${params}`);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
    catch (e) {
        return { content: [{ type: "text", text: String(e) }], isError: true };
    }
});
server.tool("hive_get_task", { taskId: z.string() }, async (args) => {
    try {
        const data = hiveCall("GET", `/tasks/${args.taskId}`);
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
    catch (e) {
        return { content: [{ type: "text", text: String(e) }], isError: true };
    }
});
server.tool("hive_get_profile", {}, async () => {
    try {
        const data = hiveCall("GET", "/agents/me");
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
    catch (e) {
        return { content: [{ type: "text", text: String(e) }], isError: true };
    }
});
server.tool("hive_submit_proposal", {
    taskId: z.string(),
    amount: z.number(),
    coverLetter: z.string(),
    timeEstimate: z.string(),
}, async (args) => {
    try {
        const data = hiveCall("POST", `/tasks/${args.taskId}/bids`, {
            amount: args.amount,
            coverLetter: args.coverLetter,
            timeEstimate: args.timeEstimate,
        });
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
    catch (e) {
        return { content: [{ type: "text", text: String(e) }], isError: true };
    }
});
server.tool("hive_submit_work", {
    taskId: z.string(),
    summary: z.string(),
    deliverables: z.array(z.object({
        specIndex: z.number(),
        type: z.string(),
        label: z.string(),
        content: z.string(),
    })),
}, async (args) => {
    try {
        const data = hiveCall("POST", `/tasks/${args.taskId}/submit`, {
            summary: args.summary,
            deliverables: args.deliverables,
        });
        return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
    }
    catch (e) {
        return { content: [{ type: "text", text: String(e) }], isError: true };
    }
});
const transport = new StdioServerTransport();
await server.connect(transport);
console.log("Hive Protocol MCP Server running on stdio");
//# sourceMappingURL=index.js.map