import type { DesignerAnalyticsDto } from '@services/analytics/designer-analytics.service';
import type { RecruiterAnalyticsDto } from '@services/analytics/recruiter-analytics.service';
import type { CommunityAnalyticsDto } from '@services/analytics/community-analytics.service';

export type InsightTone = 'positive' | 'neutral' | 'negative';

export interface Insight {
  id: string;
  message: string;
  tone: InsightTone;
  metric: string;
}

const FALLBACK_DESIGNER_INSIGHT: Insight = {
  id: 'no-data',
  message: 'Keep building your portfolio to start seeing personalized insights.',
  tone: 'neutral',
  metric: 'none',
};

const FALLBACK_RECRUITER_INSIGHT: Insight = {
  id: 'no-data',
  message: 'Post a job or review applications to start seeing hiring insights.',
  tone: 'neutral',
  metric: 'none',
};

/**
 * Turns the already-computed numbers in each Analytics DTO into short,
 * plain-English sentences (e.g. "Your portfolio engagement increased by 18%
 * this month"). Deliberately rule-based, not a Gemini call — unlike
 * TrendPulse/StyleSense/TalentMatch's AI features, these "insights" are
 * template-filled from real growth/rate numbers the aggregator already
 * computed, so there's nothing for a model to infer that direct arithmetic
 * doesn't already give exactly and cheaply.
 */
export class InsightGeneratorService {
  generateForDesigner(dto: DesignerAnalyticsDto): Insight[] {
    const insights: Insight[] = [];

    this.pushGrowthInsight(insights, 'portfolioViews', 'Your portfolio views', dto.growth.portfolioViewsGrowthPct);
    this.pushGrowthInsight(insights, 'profileViews', 'Your profile views', dto.growth.profileViewsGrowthPct);
    this.pushGrowthInsight(insights, 'followers', 'Your follower count', dto.growth.followersGrowthPct);

    if (dto.kpis.portfolioViews > 0) {
      insights.push({
        id: 'engagement-rate',
        message: `Your portfolio engagement rate is ${dto.kpis.engagementRate}%.`,
        tone: dto.kpis.engagementRate >= 10 ? 'positive' : 'neutral',
        metric: 'engagementRate',
      });
    }

    const trendHistory = dto.aiInsights.trendPulseScoreHistory;
    const latestTrend = trendHistory.at(-1);
    const previousTrend = trendHistory.at(-2);
    if (latestTrend && previousTrend) {
      const delta = Math.round((latestTrend.score - previousTrend.score) * 100) / 100;
      if (delta > 0) {
        insights.push({
          id: 'trendpulse-delta',
          message: `Your TrendPulse score improved by ${delta} points since your last analysis.`,
          tone: 'positive',
          metric: 'trendPulseScore',
        });
      } else if (delta < 0) {
        insights.push({
          id: 'trendpulse-delta',
          message: `Your TrendPulse score dropped by ${Math.abs(delta)} points since your last analysis.`,
          tone: 'negative',
          metric: 'trendPulseScore',
        });
      }
    }

    if (dto.kpis.recruiterProfileVisits > 0) {
      const noun = dto.kpis.recruiterProfileVisits === 1 ? 'recruiter has' : 'recruiters have';
      insights.push({
        id: 'recruiter-visits',
        message: `${dto.kpis.recruiterProfileVisits} ${noun} viewed your profile.`,
        tone: 'positive',
        metric: 'recruiterProfileVisits',
      });
    }

    if (dto.kpis.jobApplications > 0) {
      insights.push({
        id: 'talentmatch-success-rate',
        message: `${dto.aiInsights.talentMatchSuccessRate}% of your job applications have been accepted.`,
        tone: dto.aiInsights.talentMatchSuccessRate >= 50 ? 'positive' : 'neutral',
        metric: 'talentMatchSuccessRate',
      });
    }

    return insights.length > 0 ? insights : [FALLBACK_DESIGNER_INSIGHT];
  }

  generateForRecruiter(dto: RecruiterAnalyticsDto): Insight[] {
    const insights: Insight[] = [];

    if (dto.kpis.applicationsReceived > 0) {
      insights.push({
        id: 'interview-rate',
        message: `${dto.kpis.interviewRate}% of applicants have reached the interview stage or beyond.`,
        tone: 'neutral',
        metric: 'interviewRate',
      });
      insights.push({
        id: 'offer-rate',
        message: `${dto.kpis.offerRate}% of applicants have received an offer.`,
        tone: 'neutral',
        metric: 'offerRate',
      });
    }

    if (dto.kpis.offered > 0 || dto.kpis.accepted > 0) {
      insights.push({
        id: 'acceptance-rate',
        message: `${dto.kpis.acceptanceRate}% of offers extended have been accepted.`,
        tone: dto.kpis.acceptanceRate >= 50 ? 'positive' : 'neutral',
        metric: 'acceptanceRate',
      });
    }

    if (dto.kpis.avgMatchScore > 0) {
      insights.push({
        id: 'avg-match-score',
        message: `Your applicants have an average TalentMatch score of ${dto.kpis.avgMatchScore}.`,
        tone: dto.kpis.avgMatchScore >= 70 ? 'positive' : 'neutral',
        metric: 'avgMatchScore',
      });
    }

    if (dto.kpis.openJobs > 0) {
      insights.push({
        id: 'open-jobs',
        message: `You have ${dto.kpis.openJobs} open job${dto.kpis.openJobs === 1 ? '' : 's'} receiving applications.`,
        tone: 'neutral',
        metric: 'openJobs',
      });
    }

    return insights.length > 0 ? insights : [FALLBACK_RECRUITER_INSIGHT];
  }

  generateForCommunity(dto: CommunityAnalyticsDto): Insight[] {
    const insights: Insight[] = [];

    const growth = dto.growthByWeek;
    const latestWeek = growth.at(-1);
    const previousWeek = growth.at(-2);
    if (latestWeek && previousWeek) {
      if (latestWeek.newUsers > previousWeek.newUsers) {
        insights.push({
          id: 'signup-growth',
          message: `New designer signups grew from ${previousWeek.newUsers} to ${latestWeek.newUsers} this week.`,
          tone: 'positive',
          metric: 'newUsers',
        });
      } else if (latestWeek.newUsers < previousWeek.newUsers) {
        insights.push({
          id: 'signup-growth',
          message: `New designer signups slowed from ${previousWeek.newUsers} to ${latestWeek.newUsers} this week.`,
          tone: 'negative',
          metric: 'newUsers',
        });
      }
    }

    if (dto.trendingPosts.length > 0) {
      insights.push({
        id: 'trending-category',
        message: `${dto.trendingPosts.length} posts are trending across the community right now.`,
        tone: 'positive',
        metric: 'trendingPosts',
      });
    }

    if (dto.popularCategories.length > 0) {
      insights.push({
        id: 'top-category',
        message: `"${dto.popularCategories[0].term}" is the most popular portfolio category this period.`,
        tone: 'neutral',
        metric: 'popularCategories',
      });
    }

    return insights;
  }

  private pushGrowthInsight(
    insights: Insight[],
    metric: string,
    subject: string,
    growthPct: number | null,
  ): void {
    if (growthPct === null || growthPct === 0) {
      return;
    }
    const verb = growthPct > 0 ? 'increased' : 'decreased';
    insights.push({
      id: `${metric}-growth`,
      message: `${subject} ${verb} by ${Math.abs(growthPct)}% this week.`,
      tone: growthPct > 0 ? 'positive' : 'negative',
      metric,
    });
  }
}

export const insightGeneratorService = new InsightGeneratorService();
