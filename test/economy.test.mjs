import assert from 'node:assert/strict';
import test from 'node:test';
import { comparePlans } from '../public/economy.js';

const startingBoard = {
  gold: 50,
  level: 7,
  xp: 32,
  streak: { outcome: 'none', length: 0 },
  reserve: 10,
};

test('compares all four two-fight sequences at the level 8 breakpoint', () => {
  const cases = [
    { sequence: ['win', 'win'], balances: [30, 40], remaining: [40, 49] },
    { sequence: ['win', 'loss'], balances: [30, 38], remaining: [38, 47] },
    { sequence: ['loss', 'win'], balances: [29, 38], remaining: [38, 47] },
    { sequence: ['loss', 'loss'], balances: [29, 37], remaining: [37, 47] },
  ];
  for (const { sequence, balances, remaining } of cases) {
    const plans = comparePlans({ ...startingBoard, nowOutcomes: sequence, waitOutcomes: sequence });
    assert.deepEqual(plans.map(plan => plan.xpGold), [28, 24]);
    assert.deepEqual(plans[0].timeline.map(fight => fight.balance), balances);
    assert.deepEqual(plans.map(plan => plan.balance), remaining);
  }
});

test('uses separate outcomes for buying XP now and waiting', () => {
  const [now, wait] = comparePlans({ ...startingBoard, nowOutcomes: ['win', 'win'], waitOutcomes: ['loss', 'loss'] });
  assert.deepEqual([now.balance, now.refreshes], [40, 15]);
  assert.deepEqual([wait.balance, wait.refreshes], [47, 18]);
});

test('counts the win reward toward interest before adding base and streak gold', () => {
  const [now] = comparePlans({ ...startingBoard, nowOutcomes: ['loss', 'win'], waitOutcomes: ['loss', 'win'] });
  assert.deepEqual(now.timeline[1], {
    outcome: 'win', startingGold: 29, baseGold: 5, winGold: 1, interest: 3, streakGold: 0, balance: 38,
  });
  const plan = { ...startingBoard, gold: 47, waitOutcomes: ['win', 'win'] };
  assert.equal(comparePlans({ ...plan, nowOutcomes: ['win', 'loss'] })[0].balance, 34);
  assert.equal(comparePlans({ ...plan, nowOutcomes: ['loss', 'win'] })[0].balance, 33);
});

test('continues an existing streak, resets it when the result changes, and preserves neutral income', () => {
  const [now, wait] = comparePlans({
    ...startingBoard,
    streak: { outcome: 'loss', length: 4 },
    nowOutcomes: ['loss', 'loss', 'win', 'win'],
    waitOutcomes: ['none', 'none', 'loss', 'loss'],
  });
  assert.deepEqual(now.timeline.map(fight => fight.streakGold), [2, 3, 0, 1]);
  assert.deepEqual(wait.timeline.map(fight => fight.streakGold), [0, 0, 0, 1]);
  const neutral = comparePlans({ ...startingBoard, nowOutcomes: ['none', 'none'], waitOutcomes: ['none', 'none'] });
  assert.deepEqual(neutral.map(plan => plan.balance), [36, 46]);
});

test('preserves unaffordable plans and passive XP', () => {
  const shortOnGold = comparePlans({ ...startingBoard, gold: 0, nowOutcomes: ['win'], waitOutcomes: ['loss'] });
  assert.deepEqual(shortOnGold.map(plan => plan.affordable), [false, false]);
  assert.equal(shortOnGold[1].balance, 5);
  const passiveLevel = comparePlans({ ...startingBoard, xp: 59, nowOutcomes: ['win'], waitOutcomes: ['loss'] });
  assert.deepEqual(passiveLevel.map(plan => plan.xpGold), [4, 0]);
});
