# Security Specification for Syed Family Tree

## Data Invariants
1. `familyMember` documents must have a non-empty `name`.
2. `birthDeath` must follow the validated format if present.
3. Only authenticated users can read the family tree.
4. Only users whose UIDs are in the `/admins` collection can write (create, update, delete) `familyMembers`.
5. Users cannot modify their own entry in the `/admins` collection.

## The Dirty Dozen Payloads (Attempted violations)
1. **Unauthenticated Read:** Attempt to fetch `/familyMembers` without logging in. (DENIED)
2. **Standard User Write:** Authenticated user NOT in `/admins` attempting to `setDoc` on `/familyMembers/random`. (DENIED)
3. **Ghost Field Update:** Admin user attempting to update a `familyMember` with an extra `extraField: true`. (DENIED)
4. **Identity Spoofing:** Admin user attempting to change the `id` or `parentId` of an existing member to a malformed string. (DENIED)
5. **PII Leak:** Attempt to read `/admins` mapping by a regular user. (DENIED)
6. **Malicious ID:** Creating a member with an ID string > 128 characters. (DENIED)
7. **Bypassing Validation:** Admin updating `birthDeath` with a 1MB string. (DENIED)
8. **Orphaned Write:** Creating a child without a valid parent ID (relational check). (DENIED)
9. **Self-Promotion:** Standard user attempting to create an entry for themselves in `/admins`. (DENIED)
10. **Immutable Field Change:** Admin attempting to change the `createdAt` timestamp on update. (DENIED)
11. **Blanket List Read:** Requesting all members without a proper auth session. (DENIED)
12. **Status Shortcut:** (N/A for this app, but relevant for state transitions).

## The Test Runner
(I will implement `firestore.rules` first based on these invariants).
