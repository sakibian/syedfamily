import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, User } from 'firebase/auth';
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, query, orderBy, serverTimestamp, Timestamp } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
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

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function getFriendlyErrorMessage(error: any, operation: OperationType): string {
  let message = '';
  try {
    const errorJson = JSON.parse(error.message) as FirestoreErrorInfo;
    message = errorJson.error;
  } catch {
    message = error.message || String(error);
  }

  const lowMessage = message.toLowerCase();
  const isPermissionDenied = lowMessage.includes('permission-denied') || lowMessage.includes('insufficient permissions');

  if (isPermissionDenied) {
    switch (operation) {
      case OperationType.CREATE: return "আপনার সদস্য যোগ করার প্রয়োজনীয় অনুমতি নেই।";
      case OperationType.UPDATE: return "আপনার এই তথ্য পরিবর্তন করার অনুমতি নেই।";
      case OperationType.DELETE: return "আপনার সদস্য মুছে ফেলার অনুমতি নেই।";
      case OperationType.LIST: 
      case OperationType.GET: return "তথ্য দেখার অনুমতি নেই।";
      default: return "আপনার এই কাজটি করার অনুমতি নেই।";
    }
  }

  if (lowMessage.includes('network') || lowMessage.includes('internet')) {
    return "ইন্টারনেট সংযোগ বিচ্ছিন্ন। অনুগ্রহ করে আপনার নেটওয়ার্ক চেক করুন।";
  }

  if (lowMessage.includes('unauthenticated')) {
    return "অনুগ্রহ করে প্রথমে লগইন করুন।";
  }

  if (lowMessage.includes('quota exceeded')) {
    return "কোটা শেষ হয়ে গেছে। অনুগ্রহ করে আগামীকাল চেষ্টা করুন।";
  }

  switch (operation) {
    case OperationType.CREATE: return "সদস্য যোগ করতে সমস্যা হয়েছে।";
    case OperationType.UPDATE: return "তথ্য হালনাগাদ করতে সমস্যা হয়েছে।";
    case OperationType.DELETE: return "মুছে ফেলতে সমস্যা হয়েছে।";
    case OperationType.LIST: 
    case OperationType.GET: return "তথ্য লোড করতে সমস্যা হয়েছে।";
    default: return "একটি সমস্যা হয়েছে। আবার চেষ্টা করুন।";
  }
}

// Auth Helpers
export const loginWithGoogle = () => signInWithPopup(auth, googleProvider);
export const logout = () => signOut(auth);

// Admin check
export async function checkIfAdmin(uid: string, email?: string | null) {
  // Hardcoded for initial setup as per guidelines
  if (email === 'bakibillah.work@gmail.com') return true;
  
  try {
    const adminDoc = await getDoc(doc(db, 'admins', uid));
    return adminDoc.exists();
  } catch (error) {
    return false;
  }
}
