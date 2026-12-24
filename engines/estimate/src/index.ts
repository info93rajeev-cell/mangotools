import type { EngineModule } from '@mangotools/core';
import { messages } from './errors.ts';
import { homePlan } from './operations/home-plan/operation.ts';
import { marketplaceManualProfitability } from './operations/marketplace-manual-profitability/operation.ts';
import { pricingMargin } from './operations/pricing-margin/operation.ts';
import { sellerProfitability } from './operations/seller-profitability/operation.ts';
import { sellerUnitEconomics } from './operations/seller-unit-economics/operation.ts';
import { siteLedger } from './operations/site-ledger/operation.ts';
import { siteMemberProgress } from './operations/site-member-progress/operation.ts';
import { sitePartGuards } from './operations/site-part-guards/operation.ts';
import { siteSchedule } from './operations/site-schedule/operation.ts';
import { taxGst } from './operations/tax-gst/operation.ts';

export const engine: EngineModule = {
  engineId: 'estimate',
  operations: [
    siteSchedule,
    taxGst,
    pricingMargin,
    siteLedger,
    siteMemberProgress,
    sitePartGuards,
    sellerProfitability,
    homePlan,
    marketplaceManualProfitability,
    sellerUnitEconomics,
  ],
  messages,
};

export {
  homePlan,
  marketplaceManualProfitability,
  pricingMargin,
  sellerProfitability,
  sellerUnitEconomics,
  siteLedger,
  siteMemberProgress,
  sitePartGuards,
  siteSchedule,
  taxGst,
};
