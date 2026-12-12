# Security Specification — Expert Tailor NoteBook

## 1. Data Invariants
1. **Strict Tenant Isolation**: Every user profile (`/users/{userId}`), customer record (`/users/{userId}/customers/{customerId}`), and order record (`/users/{userId}/orders/{orderId}`) is strictly owned by `userId` (`request.auth.uid == userId` and `request.auth.token.email_verified == true` for verified writes). No cross-user reads or writes are permitted.
2. **Referential Integrity on Orders**: Creating an order under `/users/{userId}/orders/{orderId}` requires that the referenced `customerId` exists under `/users/{userId}/customers/{customerId}` via `exists(...)` (preventing orphaned orders).
3. **Immutable Ownership & Creation Timestamps**: `uid`, `ownerId`, and `createdAt` cannot be modified after creation. `createdAt == request.time` on create; `updatedAt == request.time` on create and update.
4. **Strict Payload Shapes & Bounds**: Every string field has an explicit `.size()` cap, every map (`measurements`, `styleFlags`, `styleOptions`) uses `keys().hasOnly(...)` and `keys().hasAll(...)` so shadow/ghost fields are rejected, and numeric counters/amounts are bounded.
5. **Terminal Order Locking**: Once an order reaches `status == 'delivered'`, further mutations to order terms are blocked unless explicitly reopened or only allowed transitions occur—specifically, delivered orders lock their final state (`existing().status != 'delivered'`).

## 2. Adversarial "Dirty Dozen" Payloads
1. Cross-tenant customer read (`GET /users/victimUid/customers/cust1` as attacker).
2. Unverified email write (`CREATE /users/uid/customers/cust1` with `email_verified: false`).
3. Shadow/ghost field injection (`isAdmin: true` or `extraSecret: "x"` in customer create).
4. Spoofed `ownerId` (`ownerId: "victimUid"` under `/users/attackerUid/customers/cust1`).
5. Invalid path ID (`custId` with `/` or `>128` chars or special symbols).
6. Oversized string DoW (`name` or `extraInfo` > maxLength).
7. Client-forged `createdAt` timestamp (not equal to `request.time`).
8. Mutating `createdAt` or `ownerId` on update.
9. Orphaned order creation referencing non-existent `customerId`.
10. Negative or absurd numeric order amount (`totalAmount: -500` or `suitCount: 0`).
11. Mutating an already `delivered` order after terminal lock.
12. Blanket list query across another user's `/users/victimUid/customers` collection.
