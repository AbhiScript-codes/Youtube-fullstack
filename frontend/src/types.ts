export interface ApiResponse<T> {
  statusCode: number;
  data: T;
  message: string;
  success: boolean;
  errors?: unknown[];
}

export interface Owner {
  _id?: string;
  fullName?: string;
  username?: string;
  avatar?: string;
}

export interface User {
  _id: string;
  fullName: string;
  username: string;
  email?: string;
  avatar: string;
  coverImage?: string;
}

export interface Video {
  _id: string;
  videoFile: string;
  thumbnail: string;
  title: string;
  description: string;
  duration: number;
  views: number;
  isPublished: boolean;
  owner: string | Owner;
  createdAt?: string;
}

export interface Comment {
  _id: string;
  content: string;
  owner: string | Owner;
  video: string;
  createdAt?: string;
}

export interface Tweet {
  _id: string;
  content: string;
  owner: string | Owner;
  createdAt?: string;
}

export interface Playlist {
  _id: string;
  name: string;
  description: string;
  totalVideos?: number;
  video?: Video[] | string[];
  owner?: string | Owner;
  createdAt?: string;
}

export interface Subscription {
  _id: string;
  subscriber?: string | Owner;
  channel?: string | Owner;
  isSubscribed?: boolean;
  fullName?: string;
  username?: string;
  avatar?: string;
}

export interface ChannelProfile extends User {
  subscribersCount: number;
  channelsSubscribedToCount: number;
  isSubscribed: boolean;
}

export interface DashboardStats {
  totalVideos: number;
  totalViews: number;
  totalSubscribers: number;
  totalLikes: number;
}

export interface Paginated<T> {
  docs?: T[];
  totalDocs?: number;
  limit?: number;
  page?: number;
  totalPages?: number;
  hasNextPage?: boolean;
  hasPrevPage?: boolean;
  nextPage?: number | null;
  prevPage?: number | null;
  [key: string]: unknown;
}

export function unwrapList<T>(value: T[] | Paginated<T> | null | undefined): T[] {
  if (Array.isArray(value)) return value;
  return value?.docs ?? [];
}

export function ownerOf(owner: Video["owner"] | Comment["owner"] | Tweet["owner"] | undefined): Owner {
  return typeof owner === "object" && owner !== null ? owner : {};
}

