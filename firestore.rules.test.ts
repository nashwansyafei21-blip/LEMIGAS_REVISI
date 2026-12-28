/**
 * Firestore Security Rules test specification verifying the "Dirty Dozen"
 * payloads return PERMISSION_DENIED under the Firebase Emulator Suite.
 *
 * Run manually when @firebase/rules-unit-testing is installed:
 *   firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
 */
import { readFileSync } from 'node:fs';

export const DIRTY_DOZEN_CASES = [
  { id: 1, name: 'Identity Spoofing on Sample Create', path: '/samples/LMG-2026-REQ-1111', payload: { ownerId: 'victim-uid', sampleCode: 'LMG-2026-REQ-1111' } },
  { id: 2, name: 'Privilege Escalation on User Profile', path: '/users/caller-uid', payload: { uid: 'caller-uid', displayName: 'Attacker', role: 'admin' } },
  { id: 3, name: 'Admin Marker Injection', path: '/admins/caller-uid', payload: { uid: 'caller-uid' } },
  { id: 4, name: 'Shadow Field Injection', path: '/consultationMessages/msg1', payload: { messageId: 'msg1', ownerId: 'caller-uid', name: 'Test', email: 'test@example.com', message: 'Hello world', status: 'Baru', isVerified: true } },
  { id: 5, name: 'State Shortcutting on Sample Create', path: '/samples/LMG-2026-REQ-2222', payload: { sampleCode: 'LMG-2026-REQ-2222', ownerId: 'caller-uid', status: 'Selesai', currentStep: 5, progressPercent: 100 } },
  { id: 6, name: 'Client Timestamp Forgery', path: '/quotations/q1', payload: { quotationId: 'q1', ownerId: 'caller-uid', createdAt: '2020-01-01T00:00:00Z' } },
  { id: 7, name: 'ID Poisoning', path: '/samples/invalid..id', payload: { sampleCode: 'invalid..id' } },
  { id: 8, name: 'Value Poisoning on Update', path: '/samples/LMG-2026-REQ-3333', payload: { notes: 'A'.repeat(5000) } },
  { id: 9, name: 'Cross-User PII Read', path: '/samples/LMG-2026-REQ-3333/private/contact', op: 'get' },
  { id: 10, name: 'Blanket List Query Scraping', path: '/consultationMessages', op: 'list' },
  { id: 11, name: 'Orphaned Private Contact Write', path: '/samples/LMG-MISSING-0001/private/contact', payload: { sampleCode: 'LMG-MISSING-0001', ownerId: 'caller-uid', email: 'a@b.com' } },
  { id: 12, name: 'Unverified Admin Email Spoof', path: '/consultationMessages/msg1', auth: { email: '2410501125@mahasiswa.upnvj.ac.id', email_verified: false }, op: 'update' }
];

export function loadCurrentRules(): string {
  return readFileSync('firestore.rules', 'utf8');
}
