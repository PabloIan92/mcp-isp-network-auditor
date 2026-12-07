# Network Ops Auditor MCP

[![Apify Actor](https://img.shields.io/badge/Apify-Standby%20MCP%20Actor-08AEE9?logo=apify)](https://apify.com/pabloian92/mcp-isp-network-auditor)
[![Glama MCP Server](https://glama.ai/mcp/servers/PabloIan92/mcp-isp-network-auditor/badges/score.svg)](https://glama.ai/mcp/servers/PabloIan92/mcp-isp-network-auditor)

An Apify Standby MCP server for ISPs, WISPs, and DevOps teams. It serves three deterministic tools over Streamable HTTP at `/mcp`. It reads only the data supplied in each call and makes no network changes.

## Tools

| Tool | Input | Output | Event price |
| --- | --- | --- | ---: |
| `audit_mikrotik_config` | `config`: RouterOS `/export` text | Security score, findings, and reviewable RouterOS remediation commands | $0.05 |
| `check_isp_subnet_plan` | `cidrs`: array of IPv4 CIDR strings | Canonical networks, usable ranges, host counts, and overlapping pairs | $0.03 |
| `estimate_saas_vs_selfhost_roi` | Monthly SaaS/VPS costs and optional labor/migration costs in USD | Monthly and annual savings, first-year net savings, and payback | $0.03 |

The RouterOS score starts at 100 and subtracts 25 for remote DNS, 30 for no catch-all input drop, 12 for each unrestricted legacy admin service, and 8 for each unrestricted SSH, Winbox, or API-SSL service, floored at zero. It is a static check. An enabled DNS resolver is not necessarily internet reachable, and an input drop rule may be ineffective because of order or other rules. Read and adapt CLI suggestions before applying them. Management defaults not shown in the export are treated as unknown.

Subnet checks accept IPv4 only. A noncanonical address such as `192.0.2.5/24` is normalized and marked `canonical: false`; it makes the overall `valid` field false. `/31` has two usable point-to-point endpoints and `/32` has one usable address. The ROI tool uses only caller-supplied prices, with optional costs defaulting to zero. Negative savings are returned when self-hosting costs more.

## Run locally

Requires Node.js 22 or newer.

```sh
npm ci
npm test
npm start
```

The server listens on `ACTOR_WEB_SERVER_PORT` or port 3000 and provides `GET /health`. For a local billing simulation, set `ACTOR_TEST_PAY_PER_EVENT=true` before starting. Local calls without this variable are unbilled. On Apify, each successfully returned tool result calls `Actor.charge` once; a charge failure or exhausted spending limit prevents the result from being returned. Invalid arguments are not charged.

Example MCP client configuration after deployment:

```json
{
  "mcpServers": {
    "network-ops-auditor": {
      "url": "https://pabloian92--mcp-isp-network-auditor.apify.actor/mcp",
      "headers": { "Authorization": "Bearer YOUR_APIFY_API_TOKEN" }
    }
  }
}
```

Example arguments:

```json
{"config":"/ip dns\nset allow-remote-requests=yes\n/ip firewall filter\nadd chain=input action=accept connection-state=established,related"}
```

```json
{"cidrs":["10.10.0.0/24","10.10.0.128/25","192.0.2.0/31"]}
```

```json
{"zapierMonthlyUsd":80,"makeMonthlyUsd":40,"intercomMonthlyUsd":200,"vpsMonthlyUsd":35,"backupMonthlyUsd":10,"maintenanceHoursMonthly":2,"migrationHours":20,"laborRateUsd":50}
```

## Deploy and monetize

1. Push with `apify push` from this directory. `.actor/actor.json` enables Standby and exposes `/mcp`.
2. In Apify Console, set the Actor pricing model to **Pay per event** and verify the three event names and USD prices in `.actor/pay_per_event.json`. [Apify documents an 80% creator share of PPE event revenue](https://docs.apify.com/actors/monetize/pricing-and-costs); applicable platform costs and terms affect the final payout. The code does not set a payout percentage.
3. Set a sensible per-run spending limit and test all tools through the Standby URL with an Apify token. Apify authenticates the public Standby URL; the container HTTP server relies on that proxy and should not be exposed directly to the public internet.

The Docker image installs locked production dependencies and runs as an unprivileged user. The service is stateless, so multiple Standby instances can serve calls independently.


## Glama MCP Server Listing

[![PabloIan92/mcp-isp-network-auditor MCP server](https://glama.ai/mcp/servers/PabloIan92/mcp-isp-network-auditor/badges/score.svg)](https://glama.ai/mcp/servers/PabloIan92/mcp-isp-network-auditor)

Browse the server's tools, check its quality score, and test it online using [MCP Inspector](https://glama.ai/mcp/inspector) on the [Glama MCP server listing](https://glama.ai/mcp/servers/PabloIan92/mcp-isp-network-auditor).
