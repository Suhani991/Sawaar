export interface PaginationQuery {
  page?: number;
  limit?: number;
  sort?: string;
  q?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
}
