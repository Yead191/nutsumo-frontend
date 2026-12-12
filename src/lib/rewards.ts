/** Nutsumo Rewards programme terms (customer loyalty points). */
export interface IPublicRewardSettings {
  enabled: boolean;
  pointsPerCedi: number;
  /** GH₵ value of one point, e.g. 0.01. */
  pointValue: number;
  minRedeemPoints: number;
  maxRedeemPercent: number;
  welcomeBonusPoints: number;
  silverThreshold: number;
  goldThreshold: number;
  silverMultiplier: number;
  goldMultiplier: number;
}

export const DEFAULT_REWARD_SETTINGS: IPublicRewardSettings = {
  enabled: true,
  pointsPerCedi: 1,
  pointValue: 0.01,
  minRedeemPoints: 500,
  maxRedeemPercent: 10,
  welcomeBonusPoints: 100,
  silverThreshold: 1000,
  goldThreshold: 5000,
  silverMultiplier: 1.25,
  goldMultiplier: 1.5,
};
