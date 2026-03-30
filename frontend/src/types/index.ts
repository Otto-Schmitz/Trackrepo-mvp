export interface User {
  id: string;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  createdAt: string;
}

export interface GithubRepo {
  id: number;
  name: string;
  fullName: string;
  owner: string;
  description: string | null;
  isPrivate: boolean;
  isTracked: boolean;
}

export interface TrackedRepo {
  id: string;
  githubId: number;
  name: string;
  fullName: string;
  owner: string;
  description: string | null;
  webhookId: number | null;
  webhookActive: boolean;
  createdAt: string;
}

export type EventType = 'COMMIT' | 'PULL_REQUEST' | 'ISSUE' | 'COMMENT';

export interface ActivityEvent {
  id: string;
  type: EventType;
  action: string | null;
  title: string;
  body: string | null;
  url: string | null;
  author: string;
  authorAvatar: string | null;
  ref: string | null;
  repositoryId: string;
  githubEventId: string | null;
  createdAt: string;
  repository: {
    fullName: string;
    owner: string;
    name: string;
  };
}

export interface EventsResponse {
  events: ActivityEvent[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
