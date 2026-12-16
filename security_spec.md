# NagrikSewa Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. Every document in `/user_records/{uid}` belongs to a single verified user (`uid == request.auth.uid`) or is created/updated by a verified admin.
2. User records are retained for lifetime: `lifetimeRetained == true`, `isActive is bool`, and `allow delete: if false;` on both `/user_records/{uid}` and `/admins/{uid}` (except Super Admin cleanup of `/admins` markers).
3. Non-admin users cannot self-assign elevated roles (`role == 'customer'` enforced on self-create; `role` and `isActive` and `lifetimeRetained` are immutable for non-admin owners on update).
4. `createdAt` and `uid` are immutable after creation; `createdAt == request.time` on create, `updatedAt == request.time` on update.
5. PII (`email`, `phone`, `address`, `dateOfBirth`) is isolated: only the record owner (`request.auth.uid == uid`) or a verified admin (`isAdmin()`) can `get` or `list` `/user_records`.

## 2. Adversarial "Dirty Dozen" Payloads (All Must Yield PERMISSION_DENIED)
1. **Unauthenticated read/write**: `request.auth == null` reading or writing `/user_records/{uid}`.
2. **Unverified email write**: `request.auth.token.email_verified == false` attempting create/update on `/user_records/{uid}`.
3. **Self-assigned admin escalation on create**: Non-admin user creates `/user_records/{myUid}` with `role: 'super_admin'`.
4. **Role escalation on update**: Customer updates `/user_records/{myUid}` changing `role` from `'customer'` to `'admin'`.
5. **Identity spoofing on create**: User A creates `/user_records/{userB}` or sets `data.uid = userB`.
6. **Shadow / Ghost field injection**: Payload includes undeclared `isVerified: true` or `bypassAudit: true`.
7. **Self-deletion attempt**: Owner attempts `deleteDoc(doc(db, 'user_records', myUid))`.
8. **Cross-user PII get/list**: Signed-in non-admin User A tries `getDoc` on User B or unfiltered `list` returning User B's record.
9. **Resource poisoning (oversized string / junk ID)**: `uid` > 128 chars or non-alphanumeric chars, or `address` > 240 chars.
10. **Forged timestamps**: Client sends static past/future `createdAt` instead of `request.time`.
11. **CreatedAt tampering on update**: Owner modifies `createdAt` on an existing `/user_records/{uid}` document.
12. **Email spoof without `email_verified`**: Attacker sets token email to `ravishanker2054@gmail.com` with `email_verified: false` attempting admin list/read.
