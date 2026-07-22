import type { Types } from 'mongoose';
import type { SearchCategory, SearchEntityType, SearchHistoryDocument } from '@models/search-history.model';
import type { CursorPayload } from '@utils/cursor-pagination';

export interface RecordSearchInput {
  userId: Types.ObjectId;
  query: string;
  category: SearchCategory;
  resultCount: number;
}

export interface RecordViewInput {
  userId: Types.ObjectId;
  entityType: SearchEntityType;
  entityId: Types.ObjectId;
}

export interface ISearchHistoryRepository {
  recordSearch(input: RecordSearchInput): Promise<SearchHistoryDocument>;
  recordView(input: RecordViewInput): Promise<SearchHistoryDocument>;
  listRecentSearches(userId: string, cursor: CursorPayload | null, fetchLimit: number): Promise<SearchHistoryDocument[]>;
  listRecentlyViewed(userId: string, cursor: CursorPayload | null, fetchLimit: number): Promise<SearchHistoryDocument[]>;
  deleteById(userId: string, id: string): Promise<boolean>;
  clearForUser(userId: string, type?: 'search' | 'view'): Promise<number>;
  /**
   * Sprint 15 (Analytics) — "Recruiter Profile Visits": how many of this
   * entity's view events came from a viewer with the given role. A single
   * `$lookup` into User rather than a per-view round trip.
   */
  countViewsByViewerRole(entityType: SearchEntityType, entityId: string, viewerRole: string): Promise<number>;
}
