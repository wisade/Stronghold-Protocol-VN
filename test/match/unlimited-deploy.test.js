// Personal unlimited deployment (Settings cheat, docs/META.md §1.3b): no deploy cap, no deploy-tile class/location
// rules and no summon owner-range while the flag is on; turning it off normalises the board back to ordinary
// rules. Field bounds, the "summon needs a deployed owner" rule and item/art rules are unchanged.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ERR } from '../../shared/constants.js';
import { validateC2S } from '../../shared/protocol.js';
import { attachAudit } from '../../server/match/audit.js';
import { makeMatch, give, giveItem, checkInvariants, chessOfTier } from './harness.js';

const MELEE = (c) => c.position === 'MELEE';
const key = (r, c) => `${r},${c}`;
const board = (r, c) => ({ area: 'board', row: r, col: c });
const fieldTiles = () => {
  const out = [];
  for (let r = 9; r <= 12; r++) for (let c = 2; c <= 10; c++) out.push([r, c]);
  return out;
};

function prep(stageId = 'act2autochess_m01', opts = {}) {
  const h = makeMatch({ mode: 'coop', humans: 2, difficulty: 'NORMAL', seed: 14, fake: true, ...opts }).start();
  h.toPrep(1);
  h.setStage(stageId);
  const m = h.m;
  const ps = h.ps('p_0');
  for (const p of [...ps.board.values(), ...ps.hand.filter(Boolean)]) if (p.kind === 'chess') ps.returnCopies(p);
  ps.board.clear();
  ps.hand.fill(null);
  ps.recompute();
  return { h, m, ps, mate: h.ps('p_1') };
}

test('g.unlimitedDeploy: protocol shape and personal m.private state', () => {
  assert.equal(validateC2S({ t: 'g.cheat', on: true }), null, 'protocol knows g.cheat {on}');
  assert.equal(validateC2S({ t: 'g.unlimitedDeploy', on: true }), null, 'protocol knows g.unlimitedDeploy {on}');
  assert.notEqual(validateC2S({ t: 'g.unlimitedDeploy', on: 'yes' }), null, 'on must be a boolean');
  const { h, m } = prep();
  assert.equal(h.ps('p_1').privateView().cheats.on, false);
  assert.deepEqual(m.handle('p_1', { t: 'g.cheat', on: true }), { ok: true });
  assert.deepEqual(m.handle('p_1', { t: 'g.unlimitedDeploy', on: true }), { ok: true });
  assert.equal(h.ps('p_1').privateView().cheats.unlimitedDeploy, true);
  assert.equal(h.ps('p_0').privateView().cheats.unlimitedDeploy, false, 'the other player is unaffected');
  assert.equal(m.publicView().unlimitedDeploy, undefined, 'personal cheats are not published');
  assert.deepEqual(m.handle('p_1', { t: 'g.unlimitedDeploy', on: true }), { ok: true }, 'repeating a state is a no-op');
  assert.deepEqual(m.handle('p_0', { t: 'g.unlimitedDeploy', on: false }), { ok: true }, 'the other seat can turn it off');
  assert.equal(h.ps('p_1').privateView().cheats.unlimitedDeploy, true, 'another player cannot change this setting');
  assert.deepEqual(m.handle('p_1', { t: 'g.unlimitedDeploy', on: false }), { ok: true });
  checkInvariants(m);
  m.dispose();
});

test('unlimited deploy: every in-field tile, no cap; field bounds / item rules still refuse', () => {
  const { h, m, ps } = prep();
  const audit = attachAudit(m);
  const meleeId = chessOfTier(1, MELEE).find((id) => m.pool.has(id));
  const a = give(m, ps, meleeId);
  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: a.uid, to: board(10, 4) }), { error: ERR.BAD_TILE }, 'normal: melee on high ground');
  assert.deepEqual(m.handle('p_0', { t: 'g.cheat', on: true }), { ok: true });
  assert.deepEqual(m.handle('p_0', { t: 'g.unlimitedDeploy', on: true }), { ok: true });

  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: a.uid, to: board(10, 4) }), { ok: true }, 'high ground');
  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: a.uid, to: board(9, 6) }), { ok: true }, 'forbidden tile');
  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: a.uid, to: board(10, 9) }), { ok: true }, 'road lane');
  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: a.uid, to: board(15, 4) }), { error: ERR.BAD_TILE }, 'outside the field rows');
  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: a.uid, to: board(9, 11) }), { error: ERR.BAD_TILE }, 'the partner half');
  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: a.uid, to: { area: 'board', row: 9.5, col: 3 } }), { error: ERR.BAD_TILE }, 'non-integer tile');

  const item = giveItem(m, ps, 'chess_item_1_01_e_a');
  assert.equal(m.handle('p_0', { t: 'g.move', uid: item.uid, to: board(10, 4) }).error, ERR.BAD_TARGET, 'items are never deployed');

  // past the cap: every board tile accepts a chess, even ones the stage would refuse. Hand size is 10, so give and
  // deploy one at a time (the first hand chess and the item already occupy slots).
  const ids = [...chessOfTier(1), ...chessOfTier(2), ...chessOfTier(3)].filter((id) => m.pool.has(id));
  let placed = 0;
  for (const [r, c] of fieldTiles()) {
    if (placed >= 10) break;
    if (ps.board.has(key(r, c))) continue;
    const next = give(m, ps, ids[placed]);
    assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: next.uid, to: board(r, c) }), { ok: true }, `deploy @ ${r},${c}`);
    placed++;
  }
  assert.equal(placed, 10);
  assert.equal(ps.deployCount, 11);
  assert.ok(ps.deployCount > ps.deployCap, 'the ordinary cap is lifted');
  checkInvariants(m);
  assert.deepEqual(audit.violations, [], `rule auditor: ${audit.violations.join('; ')}`);
  m.dispose();
});

test('unlimited deploy ignores summon owner-range; the owner still has to be deployed', () => {
  const { m, ps } = prep('act2autochess_m04');
  const audit = attachAudit(m);
  const owner = give(m, ps, 'chess_char_3_19_a');
  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: owner.uid, to: board(9, 3) }), { ok: true });
  const stack = ps.hand.find((p) => p && p.kind === 'token');
  assert.ok(stack, 'the owner grants a placeable wolf stack');
  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: stack.uid, to: board(12, 10) }), { error: ERR.BAD_TILE }, 'normal: outside the owner range');

  assert.deepEqual(m.handle('p_0', { t: 'g.cheat', on: true }), { ok: true });
  assert.deepEqual(m.handle('p_0', { t: 'g.unlimitedDeploy', on: true }), { ok: true });
  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: stack.uid, to: board(12, 10) }), { ok: true }, 'range lifted');
  assert.equal(ps.board.get('12,10')?.kind, 'token');
  assert.equal(ps.deployCount, 1, 'summons do not use deploy slots');

  // the one restriction that stays: a summon whose owner is not on the board cannot be deployed
  const free = ps.hand.findIndex((p) => p == null);
  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: owner.uid, to: { area: 'hand', idx: free } }), { ok: true });
  assert.equal(ps.board.get('12,10'), undefined, 'withdrawing the owner removes its summons');
  assert.ok(![...ps.board.values(), ...ps.hand, ...ps.temp].some((p) => p && p.kind === 'token'), 'no summon survives without its owner');
  const ghostIdx = ps.hand.findIndex((p) => p == null);
  const ghost = ps.newPiece('token', 'token_10028_vigil_wolf', { ownerUid: owner.uid, count: 1 });
  ps.hand[ghostIdx] = ghost;
  assert.equal(m.handle('p_0', { t: 'g.move', uid: ghost.uid, to: board(9, 3) }).error, ERR.BAD_TARGET, 'owner not deployed');
  ps.hand[ghostIdx] = null;
  ps.recompute();
  checkInvariants(m);
  assert.deepEqual(audit.violations, [], `rule auditor: ${audit.violations.join('; ')}`);
  m.dispose();
});

test('turning unlimited deploy off normalises every board: illegal tiles / out-of-range summons withdrawn, excess chess stowed', () => {
  const { h, m, ps, mate } = prep('act2autochess_m01');
  const audit = attachAudit(m);
  assert.deepEqual(m.handle('p_0', { t: 'g.cheat', on: true }), { ok: true });
  assert.deepEqual(m.handle('p_0', { t: 'g.unlimitedDeploy', on: true }), { ok: true }, 'this seat can enable its own cheat');

  const meleeId = chessOfTier(1, MELEE).find((id) => m.pool.has(id));
  const illegal = give(m, ps, meleeId, 'board', [10, 4]);
  const owner = give(m, ps, 'chess_char_3_19_a', 'board', [9, 3]);
  const ids = [...chessOfTier(1), ...chessOfTier(2)].filter((id) => m.pool.has(id));
  let next = 0;
  for (const [r, c] of fieldTiles()) {
    if (ps.board.size >= 10) break;
    if (ps.board.has(key(r, c))) continue;
    give(m, ps, ids[next++], 'board', [r, c]);
  }
  const stack = ps.hand.find((p) => p && p.kind === 'token');
  assert.ok(stack);
  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: stack.uid, to: board(12, 10) }), { ok: true }, 'summon outside the owner range');
  assert.ok(ps.deployCount > ps.deployCap, 'over the cap while the flag is on');
  assert.equal(ps.board.get('10,4')?.uid, illegal.uid);
  assert.equal(ps.board.get('12,10')?.kind, 'token');
  checkInvariants(m);

  assert.deepEqual(m.handle('p_0', { t: 'g.unlimitedDeploy', on: false }), { ok: true });
  assert.equal(ps.privateView().cheats.unlimitedDeploy, false);
  assert.equal(mate.privateView().cheats.unlimitedDeploy, false, 'the teammate never inherited the cheat');
  assert.equal(ps.board.get('10,4'), undefined, 'melee left the high ground');
  assert.equal(ps.board.get('12,10'), undefined, 'out-of-range summon withdrawn');
  assert.ok(ps.deployCount <= ps.deployCap, 'back under the cap');
  assert.ok(mate.deployCount <= mate.deployCap);
  assert.deepEqual(m.handle('p_0', { t: 'g.move', uid: illegal.uid, to: board(10, 4) }), { error: ERR.BAD_TILE }, 'normal tile rules are back');
  const restored = [...ps.hand, ...ps.temp, ...ps.board.values()].filter(Boolean);
  assert.ok(restored.some((p) => p.uid === illegal.uid), 'the piece was stowed, not destroyed');
  checkInvariants(m);
  assert.deepEqual(audit.violations, [], `rule auditor: ${audit.violations.join('; ')}`);
  m.dispose();
});

test('turning the master cheat off immediately normalises this player and disables their stored deployment toggle', () => {
  const { m, ps, mate } = prep('act2autochess_m01');
  const id = chessOfTier(1, MELEE).find((x) => m.pool.has(x));
  assert.deepEqual(m.handle('p_0', { t: 'g.cheat', on: true }), { ok: true });
  assert.deepEqual(m.handle('p_0', { t: 'g.unlimitedDeploy', on: true }), { ok: true });
  const illegal = give(m, ps, id, 'board', [10, 4]);
  assert.equal(ps.cheatDeploy, true);

  assert.deepEqual(m.handle('p_0', { t: 'g.cheat', on: false }), { ok: true });
  assert.equal(ps.cheatDeploy, false);
  assert.equal(ps.privateView().cheats.unlimitedDeploy, true, 'the subordinate preference is retained while hidden');
  assert.equal(ps.board.has('10,4'), false);
  assert.ok([...ps.hand, ...ps.temp].some((piece) => piece?.uid === illegal.uid), 'the piece is stowed, not destroyed');
  assert.equal(mate.cheatDeploy, false);
  checkInvariants(m);
  m.dispose();
});
