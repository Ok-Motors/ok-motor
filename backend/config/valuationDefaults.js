// Seed only: written to the DB the first time, then edited by admin from the panel.
module.exports = {
  ageBands: [
    { maxMonths: 6, factor: 0.95 },
    { maxMonths: 12, factor: 0.85 },
    { maxMonths: 24, factor: 0.8 },
    { maxMonths: 36, factor: 0.7 },
    { maxMonths: 48, factor: 0.6 },
    { maxMonths: 60, factor: 0.5 },
  ],
  ageDecayRate: 0.92,
  ageFloor: 0.15,
  kmPerYear: 10000,
  kmPenaltyStep: 10000,
  kmPenalty: 0.03,
  kmPenaltyCap: 0.15,
  ownerFactors: [1, 0.93, 0.87, 0.8],
  goodMultiplier: 0.95,
  fairMultiplier: 0.85,
};
