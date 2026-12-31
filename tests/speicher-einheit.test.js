'use strict';
// buschUnraidResources: Byte-Rollen werden über die Einheit der Entität in Byte umgerechnet (unraidInBytes);
// ohne Einheit gilt Byte, eine unbekannte Einheit verhält sich wie bisher (Rohwert).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { ladeFamilie } = require('./familie-attrappe.js');

const l = ladeFamilie();
const resources = vm.runInContext('buschUnraidResources', l.context);
const sensor = (role, state, unit) => ({ entity_id: 'sensor.x_' + role, domain: 'sensor', state: String(state), attributes: { role, ...(unit ? { unit_of_measurement: unit } : {}) } });
const rechne = (kind, werte) => JSON.parse(JSON.stringify(resources(werte.map(([r, s, u]) => sensor(r, s, u)), kind, true)));

test('VM: Zuweisung und Maximum in GB werden zu Byte', () => {
  const r = rechne('vm', [['ram_allocated', 17.18, 'GB'], ['ram_max', 17.18, 'GB']]);
  assert.equal(r.ram_label, 'ram_allocated'); assert.equal(r.ram, 17.18e9);
  const g = rechne('vm', [['ram_used', 2, 'GiB'], ['ram_allocated', 8, 'GiB']]);
  assert.equal(g.ram, 2 * 1024 ** 3); assert.equal(g.ram_total, 8 * 1024 ** 3);
});

test('Container: Speicher und Limit in MB/MiB werden zu Byte, CPU bleibt', () => {
  const mb = rechne('container', [['cpu', 3, '%'], ['ram_used', 180, 'MB'], ['ram_limit', 512, 'MB']]);
  assert.equal(mb.cpu, 3); assert.equal(mb.ram, 180e6); assert.equal(mb.ram_total, 512e6);
  const mib = rechne('container', [['ram_used', 180, 'MiB'], ['ram_limit', 512, 'MiB']]);
  assert.equal(mib.ram, 180 * 1024 ** 2); assert.equal(mib.ram_total, 512 * 1024 ** 2);
});

test('ohne Einheit gilt Byte, unbekannte Einheit bleibt Rohwert wie bisher', () => {
  assert.equal(rechne('container', [['ram_used', 4096], ['ram_limit', 8192]]).ram, 4096);
  assert.equal(rechne('container', [['ram_used', 4096, 'B']]).ram, 4096);
  assert.equal(rechne('container', [['ram_used', 7, 'Seiten']]).ram, 7);
  assert.equal(rechne('vm', [['ram_max', 5, 'GB'], ['ram_used', 'unavailable', 'GB']]).ram, null);
});
