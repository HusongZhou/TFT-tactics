export const levelCosts = { 3: 6, 4: 10, 5: 20, 6: 36, 7: 60, 8: 68, 9: 68 };

const xpPerPurchase = 4;
const xpPerRound = 2;
const refreshCost = 2;
const baseGold = 5;
const outcomes = ['win', 'loss', 'none'];

export function comparePlans({ gold, level, xp, nowOutcomes, waitOutcomes, streak, reserve }) {
  const targetXP = levelCosts[level];
  if (!Number.isInteger(targetXP) || [gold, xp, reserve].some(value => !Number.isInteger(value) || value < 0) || xp >= targetXP) {
    throw new RangeError('Check your starting gold, level, XP, and unit budget.');
  }
  if (!Array.isArray(nowOutcomes) || !Array.isArray(waitOutcomes) ||
      nowOutcomes.length !== waitOutcomes.length || nowOutcomes.length < 1 || nowOutcomes.length > 8 ||
      [...nowOutcomes, ...waitOutcomes].some(outcome => !outcomes.includes(outcome))) {
    throw new RangeError('Choose outcomes for one to eight fights in each plan.');
  }
  if (!streak || !outcomes.includes(streak.outcome) || !Number.isInteger(streak.length) ||
      streak.length < 0 || (streak.outcome === 'none') !== (streak.length === 0)) {
    throw new RangeError('Enter the length of your current win or loss streak.');
  }

  const plans = [
    { wait: 0, sequence: nowOutcomes },
    { wait: waitOutcomes.length, sequence: waitOutcomes },
  ];

  return plans.map(({ wait, sequence }) => {
    let balance = gold;
    let interest = 0;
    let streakLength = streak.length;
    let previousOutcome = streak.outcome;
    const timeline = [];
    const gap = Math.max(0, targetXP - xp - wait * xpPerRound);
    const xpGold = Math.ceil(gap / xpPerPurchase) * xpPerPurchase;
    for (let round = 0; round <= sequence.length; round++) {
      if (round === wait) {
        if (balance < xpGold) return { wait, affordable: false, xpGold, balance, timeline };
        balance -= xpGold;
      }
      if (round === sequence.length) break;
      const outcome = sequence[round];
      const startingGold = balance;
      const winGold = Number(outcome === 'win');
      // The PvP win reward arrives before the interest calculation.
      const roundInterest = Math.min(5, Math.floor((balance + winGold) / 10));
      streakLength = outcome === 'none' ? 0 : outcome === previousOutcome ? streakLength + 1 : 1;
      previousOutcome = outcome;
      const streakGold = Number(streakLength >= 2) + Number(streakLength >= 5) + Number(streakLength >= 6);
      balance += baseGold + winGold + roundInterest + streakGold;
      interest += roundInterest;
      timeline.push({ outcome, startingGold, baseGold, winGold, interest: roundInterest, streakGold, balance });
    }
    return { wait, affordable: true, xpGold, interest, balance, timeline, refreshes: Math.floor(Math.max(0, balance - reserve) / refreshCost) };
  });
}
