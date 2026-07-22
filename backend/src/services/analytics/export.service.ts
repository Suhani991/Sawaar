import PDFDocument from 'pdfkit';
import type { DesignerAnalyticsDto } from '@services/analytics/designer-analytics.service';
import type { RecruiterAnalyticsDto } from '@services/analytics/recruiter-analytics.service';
import type { CommunityAnalyticsDto } from '@services/analytics/community-analytics.service';

export interface ReportRow {
  label: string;
  value: string | number;
}

export interface ReportSection {
  title: string;
  rows: ReportRow[];
}

export interface ReportData {
  title: string;
  generatedAt: Date;
  sections: ReportSection[];
}

function csvEscape(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Builds `ReportData` from each Analytics DTO, then renders it as CSV or PDF.
 * Deliberately a flat label/value report (one row per KPI, one section per
 * ranked list) rather than reproducing every chart — a designer/recruiter
 * downloading "my analytics as PDF" wants the numbers on paper, not a
 * re-rendered dashboard; the dashboard itself already covers visualization.
 */
export class ExportService {
  buildDesignerReport(dto: DesignerAnalyticsDto, periodLabel: string): ReportData {
    return {
      title: `Designer Analytics — ${periodLabel}`,
      generatedAt: new Date(),
      sections: [
        {
          title: 'Key Metrics',
          rows: [
            { label: 'Profile Views', value: dto.kpis.profileViews },
            { label: 'Portfolio Views', value: dto.kpis.portfolioViews },
            { label: 'Likes', value: dto.kpis.likes },
            { label: 'Comments', value: dto.kpis.comments },
            { label: 'Shares', value: dto.kpis.shares },
            { label: 'Bookmarks', value: dto.kpis.bookmarks },
            { label: 'Followers', value: dto.kpis.followersCount },
            { label: 'Engagement Rate (%)', value: dto.kpis.engagementRate },
            { label: 'Recruiter Profile Visits', value: dto.kpis.recruiterProfileVisits },
            { label: 'Job Applications', value: dto.kpis.jobApplications },
            { label: 'Collaboration Requests', value: dto.kpis.collaborationRequests },
            { label: 'Accepted Collaborations', value: dto.kpis.acceptedCollaborations },
          ],
        },
        {
          title: 'AI Insights',
          rows: [
            { label: 'TalentMatch Success Rate (%)', value: dto.aiInsights.talentMatchSuccessRate },
            {
              label: 'Latest TrendPulse Score',
              value: dto.aiInsights.trendPulseScoreHistory.at(-1)?.score ?? 'N/A',
            },
          ],
        },
        {
          title: 'Top Portfolio Categories',
          rows: dto.aiInsights.styleSenseCategoryDistribution.map((row) => ({
            label: row.term,
            value: row.count,
          })),
        },
      ],
    };
  }

  buildRecruiterReport(dto: RecruiterAnalyticsDto, periodLabel: string): ReportData {
    return {
      title: `Recruiter Analytics — ${periodLabel}`,
      generatedAt: new Date(),
      sections: [
        {
          title: 'Job Pipeline',
          rows: [
            { label: 'Open Jobs', value: dto.kpis.openJobs },
            { label: 'Closed Jobs', value: dto.kpis.closedJobs },
            { label: 'Draft Jobs', value: dto.kpis.draftJobs },
            { label: 'Archived Jobs', value: dto.kpis.archivedJobs },
          ],
        },
        {
          title: 'Hiring Funnel',
          rows: [
            { label: 'Applications Received', value: dto.kpis.applicationsReceived },
            { label: 'Shortlisted', value: dto.kpis.shortlisted },
            { label: 'Interviewed', value: dto.kpis.interviewed },
            { label: 'Offered', value: dto.kpis.offered },
            { label: 'Accepted', value: dto.kpis.accepted },
            { label: 'Rejected', value: dto.kpis.rejected },
            { label: 'Interview Rate (%)', value: dto.kpis.interviewRate },
            { label: 'Offer Rate (%)', value: dto.kpis.offerRate },
            { label: 'Acceptance Rate (%)', value: dto.kpis.acceptanceRate },
            { label: 'Average Match Score', value: dto.kpis.avgMatchScore },
          ],
        },
        {
          title: 'Most Requested Skills',
          rows: dto.topSkills.map((row) => ({ label: row.term, value: row.count })),
        },
        {
          title: 'Most Requested Fashion Categories',
          rows: dto.topCategories.map((row) => ({ label: row.term, value: row.count })),
        },
      ],
    };
  }

  buildCommunityReport(dto: CommunityAnalyticsDto, periodLabel: string): ReportData {
    return {
      title: `Community Analytics — ${periodLabel}`,
      generatedAt: new Date(),
      sections: [
        {
          title: 'Community Overview',
          rows: [
            { label: 'Trending Posts', value: dto.trendingPosts.length },
            { label: 'Most Active Designers', value: dto.mostActiveDesigners.length },
            { label: 'Latest Cumulative Users', value: dto.growthByWeek.at(-1)?.cumulativeUsers ?? 0 },
          ],
        },
        {
          title: 'Popular Categories',
          rows: dto.popularCategories.map((row) => ({ label: row.term, value: row.count })),
        },
        {
          title: 'Popular Skills',
          rows: dto.popularSkills.map((row) => ({ label: row.term, value: row.count })),
        },
        {
          title: 'Trending Colors',
          rows: dto.trendingColors.map((row) => ({ label: row.term, value: row.count })),
        },
        {
          title: 'Trending Fabrics',
          rows: dto.trendingFabrics.map((row) => ({ label: row.term, value: row.count })),
        },
        {
          title: 'Trending Styles',
          rows: dto.trendingStyles.map((row) => ({ label: row.term, value: row.count })),
        },
      ],
    };
  }

  toCsv(report: ReportData): string {
    const lines: string[] = [
      `Report,${csvEscape(report.title)}`,
      `Generated At,${csvEscape(report.generatedAt.toISOString())}`,
      '',
    ];
    for (const section of report.sections) {
      lines.push(csvEscape(section.title));
      lines.push('Metric,Value');
      for (const row of section.rows) {
        lines.push(`${csvEscape(row.label)},${csvEscape(String(row.value))}`);
      }
      lines.push('');
    }
    return lines.join('\n');
  }

  async toPdf(report: ReportData): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 50 });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      doc.fontSize(20).text(report.title, { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor('gray').text(`Generated ${report.generatedAt.toLocaleString()}`, {
        align: 'center',
      });
      doc.moveDown(1.5);
      doc.fillColor('black');

      for (const section of report.sections) {
        if (section.rows.length === 0) {
          continue;
        }
        doc.fontSize(14).text(section.title);
        doc.moveDown(0.3);
        doc.fontSize(11);
        for (const row of section.rows) {
          doc.text(`${row.label}: ${row.value}`);
        }
        doc.moveDown(1);
      }

      doc.end();
    });
  }
}

export const exportService = new ExportService();
