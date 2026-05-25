export interface FamilyMember {
  id: string;
  parentId: string | null;
  name: string;
  birthDeath: string;
  spouse?: string;
  bio: string;
  title?: string;
  photoUrl?: string;
  locationName?: string;
  lat?: number;
  lng?: number;
  createdAt?: any;
  updatedAt?: any;
  updatedBy?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  type: 'event' | 'news' | 'announcement';
  date?: string;
  createdAt: any;
  authorId: string;
  authorName: string;
}
