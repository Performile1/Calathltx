import type { SponsorPlacement } from '../utils/sponsorPlacement';

export interface Sponsor {
  affiliateUrl?: string;
  placement?: SponsorPlacement;
  id: string;
  name: string;
  message: string;
  url: string;
  startsAt: string;
  endsAt: string;
  enabled: boolean;
}
export interface PartnerOffer {
  imageUrl?: string;
  imageAlt?: string;
  id: string;
  partner: string;
  title: string;
  cost: number;
  terms: string;
  expiresAt: string;
  enabled: boolean;
}
export interface ReviewedVideo {
  exerciseId: string;
  youtubeId: string;
  reviewer: string;
  reviewedAt: string;
}
export interface CommunitySettings {
  campaign: { id: string; enabled: boolean; months: number; endsAt: string };
  sponsors: Sponsor[];
  offers: PartnerOffer[];
  videos: ReviewedVideo[];
}
export interface CommunityAccount {
  balance: number;
  lifetimePoints: number;
  grant?: {
    campaignId: string;
    months: number;
    grantedAt: string;
    freeUntil: string;
  };
}
export interface Redemption {
  id: string;
  title: string;
  partner: string;
  cost: number;
  terms: string;
  createdAt: string;
  status: 'requested' | 'fulfilled';
  fulfillment?: string;
}
export interface Challenge {
  id: string;
  title: string;
  creator: string;
  startsAt: number;
  endsAt: number;
  target: number;
  members: string[];
  scores: Record<string, number>; // UID only: no names, emails, or health data
}
export const DEFAULT_COMMUNITY: CommunitySettings = {
  campaign: {
    id: 'launch-2026',
    enabled: true,
    months: 3,
    endsAt: '2027-03-31',
  },
  sponsors: [],
  offers: [],
  videos: [],
};
