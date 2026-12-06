export const levelCosts = { 3: 6, 4: 10, 5: 20, 6: 36, 7: 60, 8: 68, 9: 68 };

const xpPerPurchase = 4;
const xpPerRound = 2;
const refreshCost = 2;

export function comparePlans({ gold, level, xp, rounds, outcome, streak, reserve }) {
  const targetXP = levelCosts[level];
  const values = [gold, xp, rounds, streak, reserve];
  if (!targetXP || values.some(value => !Number.isInteger(value) || value < 0) ||
      xp >= targetXP || rounds < 1 || rounds > 8 || !['win', 'loss', 'none'].includes(outcome)) {
    throw new RangeError('Check your starting XP and enter one to eight fights.');
  }

  return [0, rounds].map(wait => {
    let balance = gold;
    let interest = 0;
    let xpGold = 0;
    const timeline = [];
    for (let round = 0; round <= rounds; round++) {
      if (round === wait) {
        const gap = Math.max(0, targetXP - xp - round * xpPerRound);
        xpGold = Math.ceil(gap / xpPerPurchase) * xpPerPurchase;
        if (balance < xpGold) return { wait, affordable: false, xpGold, balance, timeline };
        balance -= xpGold;
      }
      if (round === rounds) break;
      const winGold = Number(outcome === 'win');
      const roundInterest = Math.min(5, Math.floor((balance + winGold) / 10));
      const streakLength = outcome === 'none' ? 0 : streak + round + 1;
      const streakGold = Number(streakLength >= 2) + Number(streakLength >= 5) + Number(streakLength >= 6);
      balance += 5 + winGold + roundInterest + streakGold;
      interest += roundInterest;
      timeline.push({ fight: round + 1, balance, interest: roundInterest, streakGold });
    }
    return { wait, affordable: true, xpGold, interest, balance, timeline, refreshes: Math.floor(Math.max(0, balance - reserve) / refreshCost) };
  });
}
