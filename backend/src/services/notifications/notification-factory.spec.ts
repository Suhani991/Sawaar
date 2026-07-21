import { describe, it, expect } from 'vitest';
import { likeReceivedIntent, newFollowerIntent, applicationStatusUpdatedIntent } from '@services/notifications/notification-factory';

describe('notification-factory grouping summaries', () => {
  it('renders a singular message the first time and a "+N others" rollup on repeats', () => {
    const intent = likeReceivedIntent('Aria', 'project', 'project-1');

    expect(intent.summary(1)).toEqual({
      title: 'New like',
      body: 'Aria liked your portfolio project.',
    });
    expect(intent.summary(8)).toEqual({
      title: 'New likes',
      body: 'Aria and 7 other designers liked your portfolio project.',
    });
  });

  it('uses a stable groupKey scoped to the target, not the actor — that is what makes grouping possible', () => {
    const first = likeReceivedIntent('Aria', 'post', 'post-1');
    const second = likeReceivedIntent('Beau', 'post', 'post-1');
    expect(first.groupKey).toBe(second.groupKey);
  });

  it('pluralizes "1 other" correctly for the two-total case', () => {
    const intent = newFollowerIntent('Aria');
    expect(intent.summary(2).body).toBe('Aria and 1 other designer started following you.');
  });

  it('maps each job-application status to its own notification copy', () => {
    expect(applicationStatusUpdatedIntent('job-1', 'Lead Designer', 'app-1', 'interview_scheduled').summary(1).title).toBe(
      'Interview scheduled',
    );
    expect(applicationStatusUpdatedIntent('job-1', 'Lead Designer', 'app-1', 'rejected').summary(1).body).toContain(
      'not selected',
    );
  });

  it('gives every status transition its own groupKey so status changes never collapse into one notification', () => {
    const scheduled = applicationStatusUpdatedIntent('job-1', 'Lead Designer', 'app-1', 'interview_scheduled');
    const rejected = applicationStatusUpdatedIntent('job-1', 'Lead Designer', 'app-1', 'rejected');
    expect(scheduled.groupKey).not.toBe(rejected.groupKey);
  });
});
