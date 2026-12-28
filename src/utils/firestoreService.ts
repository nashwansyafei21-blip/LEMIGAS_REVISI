import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
} from '../firebase';
import { SampleTracking } from '../types';

export interface SavedConsultationMessage {
  messageId: string;
  ownerId: string;
  name: string;
  email: string;
  message: string;
  status: 'Baru' | 'Diproses' | 'Selesai';
  createdAt?: { seconds: number };
}

export interface SavedQuotation {
  quotationId: string;
  ownerId: string;
  referenceCode: string;
  parameterIds: string[];
  sampleQuantity: number;
  subtotalPerSample: number;
  totalAmount: number;
  estimatedDays: number;
  createdAt?: { seconds: number };
}

const SAMPLE_CODE_REGEX = /^LMG-[A-Z0-9-]+$/;
const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function sanitizeText(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function generateId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10).toUpperCase();
  return `${prefix}-${Date.now()}-${random}`;
}

export function generateSampleCode(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  const suffix = Math.random().toString(36).slice(2, 4).toUpperCase();
  return `LMG-2026-REQ-${digits}${suffix}`;
}

export async function createSampleWithContact(
  entry: SampleTracking,
  contact: { email?: string; phone?: string }
): Promise<SampleTracking> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('AUTH_REQUIRED');
  }

  const sampleCode = entry.sampleCode.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 40);
  if (!SAMPLE_CODE_REGEX.test(sampleCode) || sampleCode.length < 6) {
    throw new Error('Invalid sample code format');
  }

  const sampleRef = doc(db, 'samples', sampleCode);
  const contactRef = doc(db, 'samples', sampleCode, 'private', 'contact');

  const safeEntry: SampleTracking = {
    sampleCode,
    customerName: sanitizeText(entry.customerName, 120),
    sampleType: sanitizeText(entry.sampleType, 160),
    submissionDate: sanitizeText(entry.submissionDate, 40),
    estimatedCompletionDate: sanitizeText(entry.estimatedCompletionDate, 40),
    currentStep: 2,
    status: 'Kaji Ulang',
    progressPercent: 30,
    parameters: entry.parameters.slice(0, 20).map((p) => ({
      name: sanitizeText(p.name, 120),
      method: sanitizeText(p.method, 60),
      result: sanitizeText(p.result, 120),
      spec: sanitizeText(p.spec, 120),
      status: p.status,
    })),
    notes: entry.notes ? sanitizeText(entry.notes, 500) : undefined,
  };

  const payload: Record<string, unknown> = {
    sampleCode: safeEntry.sampleCode,
    ownerId: uid,
    customerName: safeEntry.customerName,
    sampleType: safeEntry.sampleType,
    submissionDate: safeEntry.submissionDate,
    estimatedCompletionDate: safeEntry.estimatedCompletionDate,
    currentStep: 2,
    status: 'Kaji Ulang',
    progressPercent: 30,
    parameters: safeEntry.parameters,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (safeEntry.notes) {
    payload.notes = safeEntry.notes;
  }

  const privatePayload: Record<string, unknown> = {
    sampleCode,
    ownerId: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const emailTrim = (contact.email || '').trim().slice(0, 120);
  const phoneTrim = (contact.phone || '').trim().slice(0, 30);
  if (emailTrim) privatePayload.email = emailTrim;
  if (phoneTrim) privatePayload.phone = phoneTrim;

  try {
    const batch = writeBatch(db);
    batch.set(sampleRef, payload);
    batch.set(contactRef, privatePayload);
    await batch.commit();
    return safeEntry;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `samples/${sampleCode}`);
  }
}

export async function fetchUserSamples(
  uid: string,
  isAdmin = false
): Promise<SampleTracking[]> {
  const path = 'samples';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(50))
      : query(collection(db, path), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        sampleCode: String(data.sampleCode || d.id),
        customerName: String(data.customerName || ''),
        sampleType: String(data.sampleType || ''),
        submissionDate: String(data.submissionDate || ''),
        estimatedCompletionDate: String(data.estimatedCompletionDate || ''),
        currentStep: Number(data.currentStep || 1),
        status: (data.status || 'Kaji Ulang') as SampleTracking['status'],
        progressPercent: Number(data.progressPercent || 0),
        parameters: Array.isArray(data.parameters) ? data.parameters : [],
        notes: data.notes ? String(data.notes) : undefined,
        shuNumber: data.shuNumber ? String(data.shuNumber) : undefined,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSampleByCode(code: string): Promise<SampleTracking | null> {
  const clean = code.trim().toUpperCase();
  if (!auth.currentUser || !SAMPLE_CODE_REGEX.test(clean) || clean.length > 40) {
    return null;
  }
  const path = `samples/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'samples', clean));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      sampleCode: String(data.sampleCode || snap.id),
      customerName: String(data.customerName || ''),
      sampleType: String(data.sampleType || ''),
      submissionDate: String(data.submissionDate || ''),
      estimatedCompletionDate: String(data.estimatedCompletionDate || ''),
      currentStep: Number(data.currentStep || 1),
      status: (data.status || 'Kaji Ulang') as SampleTracking['status'],
      progressPercent: Number(data.progressPercent || 0),
      parameters: Array.isArray(data.parameters) ? data.parameters : [],
      notes: data.notes ? String(data.notes) : undefined,
      shuNumber: data.shuNumber ? String(data.shuNumber) : undefined,
    };
  } catch {
    return null;
  }
}

export async function submitConsultationMessage(input: {
  name: string;
  email: string;
  message: string;
}): Promise<SavedConsultationMessage> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('AUTH_REQUIRED');
  }

  const name = sanitizeText(input.name, 120);
  const email = sanitizeText(input.email, 120);
  const message = sanitizeText(input.message, 1500);

  if (name.length < 2) throw new Error('NAME_TOO_SHORT');
  if (!EMAIL_REGEX.test(email)) throw new Error('INVALID_EMAIL');
  if (message.length < 5) throw new Error('MESSAGE_TOO_SHORT');

  const messageId = generateId('MSG');
  const path = `consultationMessages/${messageId}`;
  try {
    await setDoc(doc(db, 'consultationMessages', messageId), {
      messageId,
      ownerId: uid,
      name,
      email,
      message,
      status: 'Baru',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      messageId,
      ownerId: uid,
      name,
      email,
      message,
      status: 'Baru',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserMessages(
  uid: string,
  isAdmin = false
): Promise<SavedConsultationMessage[]> {
  const path = 'consultationMessages';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(30))
      : query(collection(db, path), where('ownerId', '==', uid), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        messageId: String(data.messageId || d.id),
        ownerId: String(data.ownerId || ''),
        name: String(data.name || ''),
        email: String(data.email || ''),
        message: String(data.message || ''),
        status: (data.status || 'Baru') as SavedConsultationMessage['status'],
        createdAt: data.createdAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveQuotation(input: {
  parameterIds: string[];
  sampleQuantity: number;
  subtotalPerSample: number;
  totalAmount: number;
  estimatedDays: number;
}): Promise<SavedQuotation> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('AUTH_REQUIRED');
  }

  const parameterIds = input.parameterIds.slice(0, 30).map((id) => sanitizeText(id, 40));
  if (parameterIds.length === 0) throw new Error('NO_PARAMETERS');

  const quotationId = generateId('QUO');
  const referenceCode = `BLU-SIM/2026/${Math.floor(100 + Math.random() * 900)}`;
  const sampleQuantity = Math.max(1, Math.min(500, Math.floor(input.sampleQuantity)));
  const subtotalPerSample = Math.max(0, Math.min(10_000_000_000, Math.round(input.subtotalPerSample)));
  const totalAmount = Math.max(0, Math.min(500_000_000_000, Math.round(input.totalAmount)));
  const estimatedDays = Math.max(0, Math.min(180, Math.floor(input.estimatedDays)));

  const path = `quotations/${quotationId}`;
  try {
    await setDoc(doc(db, 'quotations', quotationId), {
      quotationId,
      ownerId: uid,
      referenceCode,
      parameterIds,
      sampleQuantity,
      subtotalPerSample,
      totalAmount,
      estimatedDays,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      quotationId,
      ownerId: uid,
      referenceCode,
      parameterIds,
      sampleQuantity,
      subtotalPerSample,
      totalAmount,
      estimatedDays,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchUserQuotations(
  uid: string,
  isAdmin = false
): Promise<SavedQuotation[]> {
  const path = 'quotations';
  try {
    const q = isAdmin
      ? query(collection(db, path), limit(25))
      : query(collection(db, path), where('ownerId', '==', uid), limit(25));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        quotationId: String(data.quotationId || d.id),
        ownerId: String(data.ownerId || ''),
        referenceCode: String(data.referenceCode || ''),
        parameterIds: Array.isArray(data.parameterIds) ? data.parameterIds.map(String) : [],
        sampleQuantity: Number(data.sampleQuantity || 1),
        subtotalPerSample: Number(data.subtotalPerSample || 0),
        totalAmount: Number(data.totalAmount || 0),
        estimatedDays: Number(data.estimatedDays || 0),
        createdAt: data.createdAt,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteQuotation(quotationId: string): Promise<void> {
  const path = `quotations/${quotationId}`;
  try {
    await deleteDoc(doc(db, 'quotations', quotationId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateSampleAdmin(input: {
  sampleCode: string;
  status: SampleTracking['status'];
  currentStep: number;
  progressPercent: number;
  notes?: string;
  shuNumber?: string;
}): Promise<void> {
  const cleanCode = input.sampleCode.trim().toUpperCase();
  const path = `samples/${cleanCode}`;
  const payload: Record<string, unknown> = {
    status: input.status,
    currentStep: Math.max(1, Math.min(5, Math.floor(input.currentStep))),
    progressPercent: Math.max(0, Math.min(100, Math.floor(input.progressPercent))),
    updatedAt: serverTimestamp(),
  };
  const safeNotes = (input.notes || '').trim().slice(0, 500);
  if (safeNotes) {
    payload.notes = safeNotes;
  }
  const safeShu = (input.shuNumber || '').trim().slice(0, 64);
  if (safeShu) {
    payload.shuNumber = safeShu;
  }

  try {
    await updateDoc(doc(db, 'samples', cleanCode), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSampleAdmin(sampleCode: string): Promise<void> {
  const cleanCode = sampleCode.trim().toUpperCase();
  const path = `samples/${cleanCode}`;
  try {
    await deleteDoc(doc(db, 'samples', cleanCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateMessageStatusAdmin(
  messageId: string,
  status: SavedConsultationMessage['status']
): Promise<void> {
  const path = `consultationMessages/${messageId}`;
  try {
    await updateDoc(doc(db, 'consultationMessages', messageId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMessageAdmin(messageId: string): Promise<void> {
  const path = `consultationMessages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'consultationMessages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

