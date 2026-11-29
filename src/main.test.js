import test from 'node:test';
import assert from 'node:assert/strict';
import { auditMikrotikConfig, checkIspSubnetPlan, estimateSaasVsSelfhostRoi } from './logic.js';

test('RouterOS audit identifies DNS, management, and input firewall gaps', () => {
    const result = auditMikrotikConfig(`/ip dns
set allow-remote-requests=yes
/ip service
set telnet disabled=no
set ssh disabled=no address=10.0.0.0/8
/ip firewall filter
add chain=input action=accept connection-state=established,related`);
    assert.equal(result.securityScore, 33);
    assert.deepEqual(result.findings.map((finding) => finding.id),
        ['remote_dns_enabled', 'exposed_telnet', 'missing_input_drop']);
    assert.equal(result.remediationCli.length, 3);
});

test('IPv4 plan normalizes networks and identifies every overlapping pair', () => {
    const result = checkIspSubnetPlan(['10.0.0.1/24', '10.0.0.128/25', '192.0.2.0/31']);
    assert.equal(result.valid, false);
    assert.equal(result.subnets[0].cidr, '10.0.0.0/24');
    assert.equal(result.subnets[0].usableHosts, 254);
    assert.equal(result.subnets[2].usableHosts, 2);
    assert.equal(result.overlaps.length, 1);
    assert.throws(() => checkIspSubnetPlan(['999.0.0.1/24']), /Invalid IPv4/);
});

test('ROI includes maintenance, migration, and negative savings', () => {
    const result = estimateSaasVsSelfhostRoi({
        zapierMonthlyUsd: 80, makeMonthlyUsd: 40, intercomMonthlyUsd: 200,
        vpsMonthlyUsd: 35, backupMonthlyUsd: 10, otherMonthlyUsd: 0,
        maintenanceHoursMonthly: 2, migrationHours: 20, laborRateUsd: 50, otherMigrationUsd: 0
    });
    assert.equal(result.monthlySavingsUsd, 175);
    assert.equal(result.annualSavingsUsd, 2100);
    assert.equal(result.firstYearNetSavingsUsd, 1100);
    assert.equal(result.paybackMonths, 5.71);
    const expensive = estimateSaasVsSelfhostRoi({
        zapierMonthlyUsd: 0, makeMonthlyUsd: 0, intercomMonthlyUsd: 20,
        vpsMonthlyUsd: 50, backupMonthlyUsd: 0, otherMonthlyUsd: 0,
        maintenanceHoursMonthly: 0, migrationHours: 0, laborRateUsd: 0, otherMigrationUsd: 0
    });
    assert.equal(expensive.monthlySavingsUsd, -30);
    assert.equal(expensive.paybackMonths, null);
});
