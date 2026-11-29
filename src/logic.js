const money = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const isYes = (value) => String(value).toLowerCase() === 'yes';

function routerosCommands(config) {
    const commands = [];
    let section = '';
    let pending = '';
    for (const raw of config.replace(/\r/g, '').split('\n')) {
        const line = raw.trim();
        if (!line || line.startsWith('#')) continue;
        if (line.startsWith('/') && !pending) {
            if (/^\/[\w -]+$/.test(line)) section = line;
            else commands.push({ section, command: line });
            continue;
        }
        pending += (pending ? ' ' : '') + line.replace(/\\$/, '').trim();
        if (line.endsWith('\\')) continue;
        commands.push({ section, command: pending });
        pending = '';
    }
    if (pending) commands.push({ section, command: pending });
    return commands;
}

function valueOf(command, key) {
    const match = command.match(new RegExp(`(?:^|\\s)${key}=(?:"([^"]*)"|([^\\s]+))`, 'i'));
    return match ? (match[1] ?? match[2]) : undefined;
}

export function auditMikrotikConfig(config) {
    const commands = routerosCommands(config);
    const findings = [];
    const add = (id, severity, deduction, evidence, remediation) => findings.push({ id, severity, deduction, evidence, remediation });

    const dns = commands.filter(({ section }) => section === '/ip dns');
    const remoteDns = dns.map(({ command }) => valueOf(command, 'allow-remote-requests')).filter((value) => value !== undefined).at(-1);
    if (isYes(remoteDns)) {
        add('remote_dns_enabled', 'high', 25, 'allow-remote-requests=yes',
            '/ip dns set allow-remote-requests=no');
    }

    const services = new Map();
    for (const { section, command } of commands) {
        if (section !== '/ip service' || !/^set\s/i.test(command)) continue;
        const target = command.match(/^set\s+(?:\[\s*find\s+(?:default-name|name)=([\w-]+)\s*\]|([\w-]+))/i);
        const name = target?.[1] ?? target?.[2];
        if (name) services.set(name.toLowerCase(), { ...services.get(name.toLowerCase()),
            disabled: valueOf(command, 'disabled') ?? services.get(name.toLowerCase())?.disabled,
            address: valueOf(command, 'address') ?? services.get(name.toLowerCase())?.address });
    }
    for (const name of ['telnet', 'ftp', 'www', 'api', 'ssh', 'winbox', 'api-ssl']) {
        const service = services.get(name);
        if (!service || isYes(service.disabled)) continue;
        const unrestricted = !service.address || /^(?:0\.0\.0\.0\/0|::\/0)(?:,|$)/.test(service.address);
        if (unrestricted && (service.disabled === 'no' || service.address)) {
            const legacy = ['telnet', 'ftp', 'www', 'api'].includes(name);
            add(`exposed_${name}`, legacy ? 'high' : 'medium', legacy ? 12 : 8,
                `/ip service ${name} enabled without an address restriction`,
                legacy ? `/ip service set ${name} disabled=yes` : `/ip service set ${name} address=<YOUR_MANAGEMENT_CIDR>`);
        }
    }

    const filter = commands.filter(({ section, command }) => section === '/ip firewall filter' && /^add\s/i.test(command));
    const hasInputDrop = filter.some(({ command }) => valueOf(command, 'chain') === 'input'
        && ['drop', 'reject'].includes(valueOf(command, 'action'))
        && !/\b(?:src-address|dst-address|src-address-list|dst-address-list|in-interface|in-interface-list|protocol|src-port|dst-port|connection-state)=/i.test(command)
        && !isYes(valueOf(command, 'disabled')));
    if (!hasInputDrop) {
        add('missing_input_drop', 'high', 30, 'No unconditional input-chain drop or reject rule found',
            '/ip firewall filter add chain=input action=drop comment="Drop unmatched router input"');
    }
    const score = Math.max(0, 100 - findings.reduce((sum, item) => sum + item.deduction, 0));
    return {
        securityScore: score,
        scoreMax: 100,
        findings,
        remediationCli: findings.map((item) => item.remediation),
        limitations: [
            'Static review of supplied /export text only; no live reachability or rule-order verification.',
            'Service settings absent from the export are not assumed safe or unsafe.',
            'Review firewall and management changes against your access path before applying.'
        ]
    };
}

function ipToInt(ip) {
    const parts = ip.split('.');
    if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)) throw new Error(`Invalid IPv4 address: ${ip}`);
    return parts.reduce((acc, part) => acc * 256 + Number(part), 0);
}
function intToIp(value) {
    return [24, 16, 8, 0].map((shift) => Math.floor(value / 2 ** shift) % 256).join('.');
}

export function checkIspSubnetPlan(cidrs) {
    if (!Array.isArray(cidrs) || cidrs.length < 1 || cidrs.length > 256) throw new Error('Provide 1 to 256 CIDR blocks.');
    const subnets = cidrs.map((cidr) => {
        const match = typeof cidr === 'string' && cidr.trim().match(/^([^/]+)\/(\d{1,2})$/);
        if (!match) throw new Error(`Invalid IPv4 CIDR: ${cidr}`);
        const prefix = Number(match[2]);
        if (prefix > 32) throw new Error(`Invalid IPv4 prefix: ${cidr}`);
        const input = ipToInt(match[1]);
        const size = 2 ** (32 - prefix);
        const start = Math.floor(input / size) * size;
        const end = start + size - 1;
        const first = prefix <= 30 ? start + 1 : start;
        const last = prefix <= 30 ? end - 1 : end;
        return {
            input: cidr, cidr: `${intToIp(start)}/${prefix}`,
            canonical: input === start, network: intToIp(start), broadcast: intToIp(end),
            firstUsable: intToIp(first), lastUsable: intToIp(last),
            usableHosts: prefix <= 30 ? size - 2 : size,
            totalAddresses: size, start, end
        };
    });
    const overlaps = [];
    for (let i = 0; i < subnets.length; i++) {
        for (let j = i + 1; j < subnets.length; j++) {
            if (subnets[i].start <= subnets[j].end && subnets[j].start <= subnets[i].end) {
                overlaps.push({ firstIndex: i, secondIndex: j, first: subnets[i].cidr, second: subnets[j].cidr });
            }
        }
    }
    return {
        valid: overlaps.length === 0 && subnets.every((item) => item.canonical),
        addressFamily: 'IPv4',
        subnets: subnets.map(({ start, end, ...publicFields }) => publicFields),
        overlaps,
        note: '/31 treats both addresses as usable point-to-point endpoints; /32 treats its sole address as usable.'
    };
}

export function estimateSaasVsSelfhostRoi(input) {
    const saasMonthly = input.zapierMonthlyUsd + input.makeMonthlyUsd + input.intercomMonthlyUsd;
    const selfhostMonthly = input.vpsMonthlyUsd + input.backupMonthlyUsd + input.otherMonthlyUsd
        + input.maintenanceHoursMonthly * input.laborRateUsd;
    const monthlySavings = saasMonthly - selfhostMonthly;
    const annualSavings = monthlySavings * 12;
    const migrationCost = input.migrationHours * input.laborRateUsd + input.otherMigrationUsd;
    return {
        currency: 'USD',
        assumptions: { ...input },
        saasMonthlyUsd: money(saasMonthly), selfhostMonthlyUsd: money(selfhostMonthly),
        monthlySavingsUsd: money(monthlySavings), annualSavingsUsd: money(annualSavings),
        migrationCostUsd: money(migrationCost), firstYearNetSavingsUsd: money(annualSavings - migrationCost),
        paybackMonths: monthlySavings > 0 ? money(migrationCost / monthlySavings) : null,
        savingsRatePercent: saasMonthly > 0 ? money(monthlySavings / saasMonthly * 100) : null,
        note: 'Cost model only. Validate feature parity, availability, security, and support before migrating.'
    };
}
