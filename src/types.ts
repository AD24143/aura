export type ItemCategory = 'clothing' | 'accessory' | 'perfume' | 'footwear';

export interface WardrobeItem {
  id: string;
  name: string;
  category: ItemCategory;
  subcategory?: string;
  color?: string;
  style?: string;
  imageUrl: string;
  description?: string;
  userId: string;
  createdAt: number;
}

export interface Outfit {
  id: string;
  name?: string;
  items: string[]; // List of WardrobeItem IDs
  prompt?: string;
  occasion?: string;
  userId: string;
  createdAt: number;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}
