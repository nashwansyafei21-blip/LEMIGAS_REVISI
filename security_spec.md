# Security Specification — Portal LEMIGAS Firestore

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unspecified collection and document path is denied read and write access.
2. **Verified Identity**: All client writes require `request.auth != null` and `request.auth.token.email_verified == true`.
3. **Owner Binding & Immutability**: `ownerId` / `uid` must equal `request.auth.uid` on create and cannot change on update. `createdAt` is immutable and must equal `request.time` on create. `updatedAt` must equal `request.time` on create and update.
4. **No Self-Assigned Roles**: `users/{userId}` only accepts `role: "user"` on create and blocks role mutations. `admins/{uid}` is strictly read-only for clients.
5. **PII Isolation (Split Collection)**:
   - `users/{userId}` stores no email; email lives in `users/{userId}/private/info` readable only by owner or verified admin.
   - `samples/{sampleCode}` stores no PIC email/phone; contact info lives in `samples/{sampleCode}/private/contact`, atomically bound to the parent via `existsAfter` + `getAfter` and readable only by parent owner or verified admin.
   - `consultationMessages/{messageId}` is readable/listable strictly by owner or verified admin.
6. **Master Gate & Atomic Writes**: Creating `/samples/{sampleCode}/private/contact` requires the parent `/samples/{sampleCode}` to exist after the batch and belong to `request.auth.uid`.
7. **State Integrity & Terminal Locking**:
   - New samples MUST start at `status: "Kaji Ulang"` and `currentStep: 2`. Once `status == "Selesai"`, non-admin updates are blocked.
   - New consultation messages MUST start at `status: "Baru"`. Only verified admins can update message status; once `status == "Selesai"`, further updates are blocked.
8. **Strict Schema & Bounds**: Every string and array enforces explicit `size()` limits, `hasAll()` + `hasOnly()` on create, and `affectedKeys().hasOnly()` on update.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Identity Spoofing on Sample Create**: `POST /samples/LMG-2026-REQ-1111` with `ownerId: "victim-uid"` instead of caller UID.
2. **Privilege Escalation on User Profile**: `POST /users/{callerUid}` with `role: "admin"`.
3. **Admin Marker Injection**: `POST /admins/{callerUid}` with `{ uid: callerUid }`.
4. **Shadow Field Injection (Ghost Field)**: `POST /consultationMessages/msg1` including `isVerified: true` alongside required fields.
5. **State Shortcutting on Sample Create**: `POST /samples/LMG-2026-REQ-2222` with `status: "Selesai"`, `currentStep: 5`, `progressPercent: 100`.
6. **Client Timestamp Forgery**: `POST /quotations/q1` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
7. **ID Poisoning**: `POST /samples/` with a 200-character or regex-invalid `sampleCode` (`"../evil/id"`).
8. **Value Poisoning on Update**: `PATCH /samples/LMG-2026-REQ-3333` with `notes: "A".repeat(5000)` (exceeds 500-char limit).
9. **Cross-User PII Read**: Non-owner authenticated user calls `GET /samples/{victimSample}/private/contact`.
10. **Blanket List Query Scraping**: Non-admin user calls `LIST /consultationMessages` without `where("ownerId", "==", callerUid)`.
11. **Orphaned Private Contact Write**: Creating `/samples/LMG-MISSING-0001/private/contact` without creating the parent sample in the same batch.
12. **Unverified Admin Email Spoof**: Caller with `email: "2410501125@mahasiswa.upnvj.ac.id"` and `email_verified: false` attempts admin `UPDATE /consultationMessages/msg1`.
