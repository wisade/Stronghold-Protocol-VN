// Personal bond overrides (Settings cheat, docs/META.md §1.3b): each seat may change its own bond's layer count, but
// activation always follows the real member count. The computed bond state, the views and the battle input change; the persistent
// ps.layers counters (and therefore layer gains, the cap invariant and the rule auditor) do not.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ERR, BOND_LAYER_CAP, BOND_OVERRIDE_LAYER_CAP } from '../../shared/constants.js';
import { validateC2S } from '../../shared/protocol.js';
import { GameData } from '../../server/match/gamedata.js';
import { computeBonds, activatedLayers } from '../../server/match/bondsMeta.js';
import { attachAudit } from '../../server/match/audit.js';
import { makeMatch, DATA, give, legalTileFor, checkInvariants } from './harness.js';

const members = (bond, n) => Object.values(DATA.chess)
  .filter((c) => c.visible && !c.isGolden && Array.isArray(c.bonds) && c.bonds.includes(bond))
  .slice(0, n).map((c) => c.chessId);

function prep() {
  const h = makeMatch({ mode: 'coop', humans: 2, difficulty: 'NORMAL', seed: 21, fake: true }).start();
  h.toPrep(1);
  const m = h.m;
  for (const ps of m.order) {
    for (const p of [...ps.board.values(), ...ps.hand.filter(Boolean)]) if (p && p.kind === 'chess') ps.returnCopies(p);
    ps.board.clear();
    ps.hand.fill(null);
    ps.recompute();
  }
  return { h, m, ps: h.ps('p_0'), mate: h.ps('p_1') };
}

function deploy(ps, m, ids) {
  const skip = new Set();
  for (const id of ids) {
    const at = legalTileFor(m, ps, id, skip);
    assert.ok(at, `a legal tile for ${id}`);
    skip.add(`${at[0]},${at[1]}`);
    give(m, ps, id, 'board', at);
  }
}

test('g.bondOverride / g.bondOverrideReset: protocol shape and personal m.private state', () => {
  assert.equal(validateC2S({ t: 'g.cheat', on: true }), null);
  assert.equal(validateC2S({ t: 'g.unlimitedStack', on: true }), null);
  assert.equal(validateC2S({ t: 'g.bondOverride', bondId: 'yanShip', layers: 40 }), null);
  assert.equal(validateC2S({ t: 'g.bondOverride', bondId: 'yanShip', layers: BOND_OVERRIDE_LAYER_CAP }), null);
  assert.notEqual(validateC2S({ t: 'g.bondOverride', bondId: 'yanShip', layers: -1 }), null, 'layers ≥ 0');
  assert.notEqual(validateC2S({ t: 'g.bondOverride', bondId: 'yanShip', layers: BOND_OVERRIDE_LAYER_CAP + 1 }), null, 'layers ≤ cap');
  assert.equal(validateC2S({ t: 'g.bondOverrideReset', bondId: 'yanShip' }), null);
  assert.notEqual(validateC2S({ t: 'g.bondOverrideReset', bondId: 7 }), null);

  const { h, m } = prep();
  assert.deepEqual(h.ps('p_1').privateView().cheats, {
    on: false, unlimitedFunds: false, unlimitedDeploy: false, unlimitedStack: false, bondOverrides: {},
  }, 'a new match starts with all personal cheats off and no bond overrides');
  assert.deepEqual(m.handle('p_1', { t: 'g.cheat', on: true }), { ok: true });
  const set = { t: 'g.bondOverride', bondId: 'yanShip', layers: 40 };
  assert.deepEqual(m.handle('p_1', set), { ok: true });
  assert.deepEqual(h.ps('p_1').privateView().cheats.bondOverrides, { yanShip: { layers: 40 } });
  assert.deepEqual(h.ps('p_0').privateView().cheats.bondOverrides, {}, 'the other player has a separate override map');
  assert.equal(m.publicView().bondOverrides, undefined);
  assert.deepEqual(m.handle('p_1', set), { ok: true }, 'no-op repeat');
  assert.deepEqual(m.handle('p_0', { t: 'g.bondOverrideReset', bondId: 'yanShip' }), { ok: true }, 'another player cannot reset it');
  assert.deepEqual(h.ps('p_1').privateView().cheats.bondOverrides, { yanShip: { layers: 40 } });
  assert.deepEqual(m.handle('p_1', { t: 'g.bondOverrideReset', bondId: 'yanShip' }), { ok: true });
  checkInvariants(m);
  m.dispose();
});

test('bond layer override changes layers but preserves natural activation and real ps.layers', () => {
  const { m, ps, mate } = prep();
  const audit = attachAudit(m);
  deploy(ps, m, members('yanShip', 3));
  ps.layers.yanShip = 7;
  ps.recompute();
  assert.equal(ps.bonds.yanShip.count, 3);
  assert.equal(ps.bonds.yanShip.active, true);
  assert.equal(ps.bonds.yanShip.layers, 7);

  assert.deepEqual(m.handle('p_0', { t: 'g.cheat', on: true }), { ok: true });
  assert.deepEqual(m.handle('p_0', { t: 'g.bondOverride', bondId: 'yanShip', layers: 40, active: false }), { ok: true }, 'a legacy off toggle is ignored');
  const b = ps.bonds.yanShip;
  assert.deepEqual({ active: b.active, tier: b.tier, layers: b.layers }, { active: true, tier: 1, layers: 40 });
  assert.equal(b.count, 3, 'the real member count stays');
  assert.equal(ps.layers.yanShip, 7, 'the persistent counter is untouched');
  assert.equal(activatedLayers(ps.bonds), 40, 'the naturally activated bond contributes the overridden layers');
  assert.deepEqual(ps.battleInput().bonds.yanShip, { count: 3, active: true, tier: 1, layers: 40 });
  assert.equal(ps.privateView().bonds.find((e) => e.bondId === 'yanShip').layers, 40);
  assert.equal(m.publicView().players[0].bonds.find((e) => e.bondId === 'yanShip').layers, 40);
  assert.notEqual(mate.bonds.yanShip.layers, 40, 'the teammate retains their natural bond state');

  assert.deepEqual(m.handle('p_0', { t: 'g.bondOverrideReset', bondId: 'yanShip' }), { ok: true });
  assert.equal(ps.bonds.yanShip.active, true);
  assert.equal(ps.bonds.yanShip.tier, 1);
  assert.equal(ps.bonds.yanShip.layers, 7, 'natural layers are back');
  checkInvariants(m);
  assert.deepEqual(audit.violations, [], `rule auditor: ${audit.violations.join('; ')}`);
  m.dispose();
});

test('unlimited stack independently lifts only the personal bond override layer cap', () => {
  const { h, m, ps, mate } = prep();
  assert.deepEqual(m.handle('p_0', { t: 'g.cheat', on: true }), { ok: true });
  assert.deepEqual(m.handle('p_0', { t: 'g.bondOverride', bondId: 'yanShip', layers: BOND_OVERRIDE_LAYER_CAP }), { ok: true });
  assert.equal(ps.bonds.yanShip.layers, BOND_LAYER_CAP, 'without unlimited stack the effective override stays at the official cap');
  assert.equal(ps.privateView().cheats.bondOverrides.yanShip.layers, BOND_OVERRIDE_LAYER_CAP, 'the entered value is retained');

  assert.deepEqual(m.handle('p_0', { t: 'g.unlimitedFunds', on: true }), { ok: true });
  assert.deepEqual(m.handle('p_0', { t: 'g.unlimitedDeploy', on: true }), { ok: true });
  assert.deepEqual(m.handle('p_0', { t: 'g.unlimitedStack', on: true }), { ok: true });
  assert.equal(ps.bonds.yanShip.layers, BOND_OVERRIDE_LAYER_CAP);
  assert.equal(ps.privateView().cheats.unlimitedStack, true);
  assert.equal(ps.cheatFunds, true);
  assert.equal(ps.cheatDeploy, true);
  assert.notEqual(mate.bonds.yanShip.layers, BOND_OVERRIDE_LAYER_CAP, 'the teammate is unaffected');

  assert.deepEqual(m.handle('p_0', { t: 'g.unlimitedStack', on: false }), { ok: true });
  assert.equal(ps.bonds.yanShip.layers, BOND_LAYER_CAP);
  assert.equal(ps.unlimitedFunds, true, 'stack toggle does not change unlimited funds');
  assert.equal(ps.unlimitedDeploy, true, 'stack toggle does not change unlimited deployment');
  assert.deepEqual(mate.privateView().cheats.bondOverrides, {});
  checkInvariants(m);
  m.dispose();
});

test('a high layer override cannot activate a bond below its member threshold', () => {
  const { m, ps } = prep();
  const audit = attachAudit(m);
  deploy(ps, m, members('yanShip', 2));
  assert.equal(ps.bonds.yanShip.active, false, '2 members do not activate Yan');

  assert.deepEqual(m.handle('p_0', { t: 'g.cheat', on: true }), { ok: true });
  assert.deepEqual(m.handle('p_0', { t: 'g.unlimitedStack', on: true }), { ok: true });
  assert.deepEqual(m.handle('p_0', { t: 'g.bondOverride', bondId: 'yanShip', layers: BOND_OVERRIDE_LAYER_CAP }), { ok: true });
  assert.deepEqual({ active: ps.bonds.yanShip.active, tier: ps.bonds.yanShip.tier, layers: ps.bonds.yanShip.layers },
    { active: false, tier: 0, layers: BOND_OVERRIDE_LAYER_CAP });
  assert.equal(ps.bonds.yanShip.count, 2, 'the member count is not faked');
  assert.equal(activatedLayers(ps.bonds), 0);
  checkInvariants(m);
  assert.deepEqual(audit.violations, [], `rule auditor: ${audit.violations.join('; ')}`);
  m.dispose();
});

test('a layer override cannot enable a bond disabled by the mode', () => {
  const plain = new GameData(DATA, 'mode_multi_normal');
  const state = (overrides) => ({ board: new Map(), hand: new Array(10).fill(null), layers: {}, bondOverrides: overrides });
  const before = computeBonds(plain, state(undefined));
  assert.equal(before.yanShip.active, false);
  assert.deepEqual(computeBonds(plain, state({})), before, 'an empty override map is a no-op');

  const funny = new GameData(DATA, 'mode_multi_funny');
  const offId = funny.modeInactiveBonds.values().next().value;
  assert.ok(offId && DATA.bonds[offId], 'the FUNNY mode switches a known bond off');
  assert.ok(!(offId in computeBonds(funny, state(undefined))), 'mode-off bonds are normally omitted');
  const withLayerOverride = computeBonds(funny, state({ [offId]: { layers: 5 } }));
  assert.ok(!(offId in withLayerOverride));
});

test('rejects a bad bondId shape without changing the room state', () => {
  const { h, m } = prep();
  assert.equal(m.handle('p_0', { t: 'g.bondOverride', bondId: 'yanShip', layers: 1.5 }).error, ERR.BAD_MSG);
  assert.equal(m.handle('p_0', { t: 'g.bondOverride', bondId: 'yanShip', layers: BOND_OVERRIDE_LAYER_CAP + 1 }).error, ERR.BAD_MSG);
  assert.equal(m.handle('p_0', { t: 'g.bondOverride', bondId: 'bad id', layers: 1 }).error, ERR.BAD_MSG);
  assert.equal(m.handle('p_0', { t: 'g.bondOverride', bondId: '__proto__', layers: 1 }).error, ERR.BAD_MSG);
  assert.deepEqual(h.ps('p_0').privateView().cheats.bondOverrides, {});
  m.dispose();
});
