'use strict';
// E7.6/E7.7: opt-in button "Jetzt aktualisieren" (show_refresh) of the server card. button.press resolves only after the
// poll, so the button itself carries the running state. "Wächter" = green before the change too (keeps today's behaviour).
const test = require('node:test'), assert = require('node:assert/strict');
const { ladeKarte } = require('./laden.js'); const { dashboardFixture } = require('./familie-attrappe.js'); const { domMitHistory } = require('./dom-attrappe.js');
const DE = { ruhe: 'Jetzt aktualisieren', laeuft: 'Fragt ab …', fertig: 'Werte aktualisiert.', fehler: /^Aktualisierung fehlgeschlagen\..*veraltet.*erneut versuchen\.$/ };
const EN = { ruhe: 'Refresh now', laeuft: 'Refreshing …', fertig: 'Values refreshed.', fehler: /^Refresh failed\..*outdated.*try again\.$/ };
const tick = () => new Promise(r => setImmediate(r)), roh = x => JSON.parse(JSON.stringify(x));
function setup(config = {}, { language = 'de', admin = true, vorher } = {}) {
  const env = domMitHistory(), { BuschUnraidServerCard } = ladeKarte(['BuschUnraidServerCard'], env), core = dashboardFixture({ second: true }), calls = [], offen = [], k = new BuschUnraidServerCard();
  vorher?.(core); k._core = core;
  k._hass = { locale: { language }, user: { is_admin: admin }, callService: (...args) => { calls.push(args); return new Promise((ok, nein) => offen.push({ ok, nein: () => nein(new Error('poll failed')) })); } };
  k.setConfig({ device_id: 'demo', show_clock: false, show_refresh: true, ...config });
  return { k, core, calls, offen, env };
}
const taste = (k, key = 'refresh') => k.shadowRoot.querySelector(`[data-focus-key="${key}"]`);
const status = k => k.shadowRoot.querySelector('[role="status"]')?.textContent ?? null, alarm = k => k.shadowRoot.querySelector('[role="alert"]')?.textContent ?? null;
const tasten = k => roh(k.shadowRoot.querySelector('.tile-actions').childNodes.map(b => b.dataset.focusKey));

test('Wächter E7.7: without show_refresh the card neither shows the button nor reads its entity', () => {
  for (const config of [{ show_refresh: undefined }, { show_refresh: false }]) {
    const { k, core } = setup(config);
    assert.deepEqual(tasten(k), ['mover_start', 'more']); assert.equal(taste(k), null);
    assert.ok(!JSON.stringify(k._modell(core, k._config)).includes('refresh'), 'not part of the model');
  }
});
test('E7.7: option defaults to off and has a bilingual editor field', () => {
  const { BuschUnraidServerCard, SCHEMA_BUSCH_UNRAID_SERVER_CARD: schema, TEXTE_BUSCH_UNRAID_SERVER_CARD: t } = ladeKarte(['BuschUnraidServerCard', 'SCHEMA_BUSCH_UNRAID_SERVER_CARD', 'TEXTE_BUSCH_UNRAID_SERVER_CARD']);
  assert.equal(new BuschUnraidServerCard()._vorgaben.show_refresh, false);
  assert.deepEqual(roh(schema.find(f => f.name === 'show_refresh') ?? null), { name: 'show_refresh', selector: { boolean: {} } });
  assert.match(t.de.helpers.show_refresh, /Vorgabe: aus\.$/); assert.match(t.en.helpers.show_refresh, /Default: off\.$/);
  assert.ok(t.de.labels.show_refresh && t.en.labels.show_refresh);
  assert.match(t.de.helpers.admin_actions, /Aktualisieren/); assert.match(t.en.helpers.admin_actions, /refresh/);
});
for (const [language, T] of [['de', DE], ['en', EN]]) test(`E7.6: idle, polling and success (${language}), one call without a confirmation`, async () => {
  const { k, calls, offen, env } = setup({}, { language });
  assert.deepEqual(tasten(k), ['mover_start', 'refresh', 'more']);
  const b = taste(k); assert.equal(b.textContent, T.ruhe); assert.equal(b.getAttribute('aria-label'), T.ruhe); assert.equal(b.getAttribute('aria-busy'), null);
  b.focus(); b.click(); await tick();
  assert.equal(env.document.body.lastChild, null, 'no dialog');
  assert.deepEqual(roh(calls), [['button', 'press', { entity_id: 'button.demo_refresh' }]]);
  assert.equal(taste(k).textContent, T.laeuft); assert.equal(taste(k).getAttribute('aria-label'), T.laeuft);
  assert.equal(taste(k).getAttribute('aria-busy'), 'true'); assert.equal(taste(k).getAttribute('aria-disabled'), 'true');
  assert.equal(status(k), T.laeuft, 'announced in the live region'); assert.equal(k.shadowRoot.activeElement?.dataset.focusKey, 'refresh', 'focus kept');
  const breite = () => taste(k).querySelector('.action-text').dataset.breite ?? null; assert.equal(breite(), T.ruhe, 'idle width reserved');
  offen[0].ok(); await tick(); assert.equal(breite(), null);
  assert.equal(taste(k).textContent, T.ruhe); assert.equal(taste(k).getAttribute('aria-busy'), null); assert.equal(taste(k).getAttribute('aria-disabled'), null);
  assert.equal(status(k), T.fertig); assert.equal(alarm(k), null); assert.equal(k.shadowRoot.activeElement?.dataset.focusKey, 'refresh');
});
test('E7.6: a double tap sends one call; a later tap sends the next', async () => {
  const { k, calls, offen } = setup();
  taste(k).click(); taste(k).click(); await tick(); taste(k).click(); assert.equal(calls.length, 1);
  offen[0].ok(); await tick(); taste(k).click(); await tick(); assert.equal(calls.length, 2);
});
for (const [language, T] of [['de', DE], ['en', EN]]) test(`E7.6: failure (${language}) names effect and next step, unlocks and clears on the next try`, async () => {
  const { k, offen } = setup({}, { language });
  taste(k).click(); await tick(); offen[0].nein(); await tick();
  assert.match(alarm(k) ?? '', T.fehler); assert.equal(status(k), null, 'polling text gone');
  assert.equal(taste(k).textContent, T.ruhe); assert.equal(taste(k).getAttribute('aria-disabled'), null);
  taste(k).click(); await tick(); assert.equal(alarm(k), null); assert.equal(status(k), T.laeuft);
});
test('E7.6: new values arriving while polling are shown and keep the running state', async () => {
  const { k, core, offen } = setup(); taste(k).click(); await tick();
  core.entities.get('binary_sensor.demo_mover_active') ? core.entities.get('binary_sensor.demo_mover_active').state = 'on' : core.add('mover_active', 'on', {}, 'demo', 'example-entry', 'binary_sensor');
  k._render();
  assert.match(k.shadowRoot.querySelector('ha-card').textContent, /läuft/); assert.equal(taste(k).textContent, DE.laeuft); assert.equal(taste(k).getAttribute('aria-disabled'), 'true');
  offen[0].ok(); await tick(); assert.equal(taste(k).textContent, DE.ruhe);
});
test('E7.6: another running action locks the button but does not claim to poll', async () => {
  const { k, calls } = setup(); k._bestaetigen = async () => true;
  taste(k, 'mover_start').click(); await tick();
  assert.equal(taste(k).textContent, DE.ruhe); assert.equal(taste(k).getAttribute('aria-disabled'), 'true'); assert.equal(taste(k).getAttribute('aria-busy'), null);
  taste(k).click(); assert.equal(calls.length, 1);
});
test('E7.6: missing or registry-disabled entity shows no button, unavailable locks it, unknown is usable', async () => {
  const id = 'button.demo_refresh', zeige = vorher => setup({}, { vorher });
  assert.equal(taste(zeige(c => { c.getDeviceEntities('demo'); const e = c.entities.get(id); e.registry.disabled_by = 'user'; }).k), null);
  const { k: ohne } = setup({ device_id: 'other' }); assert.equal(taste(ohne), null, 'older integration'); assert.ok(taste(ohne, 'more'));
  const { k: weg, calls } = zeige(c => { c.entities.get(id).state = 'unavailable'; });
  assert.equal(taste(weg).disabled, true); assert.equal(taste(weg).textContent, DE.ruhe); taste(weg).click(); await tick(); assert.equal(calls.length, 0); assert.equal(alarm(weg), null);
  assert.ok(!taste(zeige(() => {}).k).disabled);
});
test('E7.6: admin_actions hides the button from a non-admin and a stale action sends nothing', async () => {
  const { k, core, calls } = setup({ admin_actions: true }); assert.ok(taste(k));
  const a = k._aktionen(k._modell(core, k._config), k._texte.de).find(x => x.key === 'refresh');
  k._hass = { ...k._hass, user: { is_admin: false } }; k._render(); assert.equal(taste(k), null);
  await k._ausfuehren(a, k._texte.de); assert.equal(calls.length, 0);
});
for (const ende of ['ok', 'nein']) test(`E7.6: switching the server while polling leaves no stale feedback (${ende})`, async () => {
  const { k, offen } = setup(); taste(k).click(); await tick(); assert.equal(status(k), DE.laeuft);
  k.setConfig({ device_id: 'other', show_clock: false, show_refresh: true }); assert.equal(status(k), null);
  k.setConfig({ device_id: 'demo', show_clock: false, show_refresh: true }); assert.equal(taste(k).textContent, DE.ruhe);
  offen[0][ende](); await tick(); assert.equal(status(k), null); assert.equal(alarm(k), null); assert.equal(k._busy, false);
});
test('Wächter: the other server actions keep their confirmation', () => {
  const { k, core } = setup(), alle = k._aktionen(k._modell(core, k._config), k._texte.de).flatMap(a => a.menu || [a]);
  for (const key of ['mover_start', 'server_reboot', 'server_shutdown']) assert.match(alle.find(a => a.key === key).bestaetigen, /Example server/, key);
});
