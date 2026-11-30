// The numbers on the Pricing page. Keep them in step with what the server actually does.
//
//   commissionPercent       = COMMISSION_RATE on Render x 100        (0.10 -> 10)
//   weighInTolerancePercent = WEIGH_IN_TOLERANCE x 100               (default 0.15 -> 15)
//   mpesaPayoutFee / bankPayoutFee = MPESA_PAYOUT_FEE / BANK_PAYOUT_FEE in KES.
//   Leave a fee as null to show "a small fee applies, shown before you confirm" instead of a number.
export const PRICING = {
  commissionPercent: 10,
  weighInTolerancePercent: 15,
  mpesaPayoutFee: null,
  bankPayoutFee: null,
};