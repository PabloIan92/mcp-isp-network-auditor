import http from 'node:http';
import { pathToFileURL } from 'node:url';
import { Actor } from 'apify';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';

import { auditMikrotikConfig, checkIspSubnetPlan, estimateSaasVsSelfhostRoi } from './logic.js';

const roiShape = {
    zapierMonthlyUsd: z.number().finite().nonnegative(),
    makeMonthlyUsd: z.number().finite().nonnegative(),
    intercomMonthlyUsd: z.number().finite().nonnegative(),
    vpsMonthlyUsd: z.number().finite().nonnegative(),
    backupMonthlyUsd: z.number().finite().nonnegative().default(0),
    otherMonthlyUsd: z.number().finite().nonnegative().default(0),
    maintenanceHoursMonthly: z.number().finite().nonnegative().default(0),
    migrationHours: z.number().finite().nonnegative().default(0),
    laborRateUsd: z.number().finite().nonnegative().default(0),
    otherMigrationUsd: z.number().finite().nonnegative().default(0)
};

async function billAndReturn(eventName, result) {
    if (process.env.APIFY_IS_AT_HOME === '1' || process.env.ACTOR_TEST_PAY_PER_EVENT === 'true') {
        const charge = await Actor.charge({ eventName });
        if (charge.chargedCount !== 1) throw new Error('Pay-per-event budget exhausted; no result returned.');
    }
    return { content: [{ type: 'text', text: JSON.stringify(result) }], structuredContent: result };
}

export function createMcpServer() {
    const server = new McpServer({ name: 'network-ops-auditor', version: '1.0.0' });
    server.registerTool('audit_mikrotik_config', {
        description: 'Statically audit RouterOS /export text for remote DNS, unrestricted management services, and an input-chain catch-all drop rule.',
        inputSchema: { config: z.string().min(1).max(100000) }
    }, async ({ config }) => billAndReturn('mikrotik-audit', auditMikrotikConfig(config)));
    server.registerTool('check_isp_subnet_plan', {
        description: 'Validate up to 256 IPv4 CIDR blocks, show usable ranges, and detect overlaps.',
        inputSchema: { cidrs: z.array(z.string()).min(1).max(256) }
    }, async ({ cidrs }) => billAndReturn('subnet-plan', checkIspSubnetPlan(cidrs)));
    server.registerTool('estimate_saas_vs_selfhost_roi', {
        description: 'Estimate USD savings replacing Zapier, Make, and Intercom with n8n and Chatwoot on a Linux VPS using supplied costs.',
        inputSchema: roiShape
    }, async (input) => billAndReturn('roi-estimate', estimateSaasVsSelfhostRoi(input)));
    return server;
}

export async function startServer() {
    await Actor.init();
    const port = Number(process.env.ACTOR_WEB_SERVER_PORT ?? 3000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid ACTOR_WEB_SERVER_PORT');
    const httpServer = http.createServer(async (req, res) => {
        if (req.url === '/health' && req.method === 'GET') {
            res.writeHead(200, { 'content-type': 'application/json' });
            res.end('{"status":"ok"}');
            return;
        }
        if (req.url !== '/mcp') {
            res.writeHead(404).end();
            return;
        }
        if (req.method !== 'POST') {
            res.writeHead(405, { Allow: 'POST' }).end();
            return;
        }
        if (Number(req.headers['content-length'] ?? 0) > 128000) {
            res.writeHead(413).end();
            return;
        }
        const mcp = createMcpServer();
        const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
        try {
            await mcp.connect(transport);
            await transport.handleRequest(req, res);
        } catch (error) {
            console.error('MCP request failed:', error);
            if (!res.headersSent) res.writeHead(500, { 'content-type': 'application/json' }).end('{"error":"Internal server error"}');
        } finally {
            await Promise.allSettled([transport.close(), mcp.close()]);
        }
    });
    httpServer.requestTimeout = 30000;
    await new Promise((resolve, reject) => {
        httpServer.once('error', reject);
        httpServer.listen(port, '0.0.0.0', resolve);
    });
    console.log(`Network Ops Auditor listening on port ${port}`);
    const shutdown = async () => {
        httpServer.close();
        await Actor.exit();
    };
    process.once('SIGTERM', shutdown);
    process.once('SIGINT', shutdown);
    return httpServer;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    startServer().catch((error) => { console.error(error); process.exitCode = 1; });
}
