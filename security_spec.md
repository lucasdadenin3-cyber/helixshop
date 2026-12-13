# Security Specification · Helix Shop Firestore

## 1. Data Invariants
1. **Users (`/users/{uid}`)**: A user document can only be created by its authenticated owner (`uid == request.auth.uid`) with initial `balance == 0`, `role == 'user'`, `banStatus == 'active'`, `banUntil == null`, and `createdAt == request.time`. Only admins (`isAdmin()`) may increase balances, ban/unban accounts, or list all users. Owners may only read their own profile, sync `savedPassword`/`displayName`, or decrease their own `balance` during an atomic purchase when `banStatus == 'active'`.
2. **Products (`/products/{productId}`)**: Publicly readable for storefront rendering. Only admins can create, fully edit, or delete products. Authenticated buyers may only decrement `stock` by 1 (`accountPool`, `manualStock`, `stock`) while keeping `price` and all metadata immutable.
3. **Orders (`/orders/{orderId}`)**: Strictly owned by `userId == request.auth.uid` on creation with `createdAt == request.time` and `totalAmount > 0`. List and get queries are restricted to the owner or `isAdmin()`.
4. **Balance Logs (`/balance_logs/{logId}`)**: Immutable audit ledger. Users can only create `'purchase'` logs for themselves with negative `amount` and `createdAt == request.time`; admins can create `'topup'` or `'admin_adjust'` logs. No updates or deletes are permitted.
5. **Topups (`/topups/{topupId}`)**: Created by owner (`userId == request.auth.uid`) in `'pending'` state with `amount >= 10000` and `createdAt == request.time`. Only admins can transition a `'pending'` topup to `'approved'` or `'rejected'`; terminal states are locked.

## 2. Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. **Self-Privilege Escalation on Signup**: `POST /users/{uid}` with `role: 'admin'`.
2. **Self-Credited Starting Balance**: `POST /users/{uid}` with `balance: 99999999`.
3. **Unauthorized PII Read**: Authenticated User A reading `GET /users/{userB_uid}`.
4. **Blanket User Enumeration**: Non-admin running `LIST /users`.
5. **Self-Balance Topup Cheat**: User A updating `/users/{uid}` to increase `balance` from `0` to `500000`.
6. **Shadow Field Injection**: User updating `/users/{uid}` with extra field `isVerified: true`.
7. **Unverified Admin Email Spoof**: User signing up with `email: 'lucasdadenin3@gmail.com'` and `email_verified: false`.
8. **Product Price Tampering**: Buyer updating `/products/{id}` to set `price: 1` during checkout.
9. **Unauthorized Product Deletion**: Non-admin calling `DELETE /products/{id}`.
10. **Order Identity Spoofing**: User A creating `/orders/{id}` with `userId: userB_uid`.
11. **Topup Self-Approval**: User updating `/topups/{id}` to set `status: 'approved'`.
12. **Terminal Topup Replay**: Updating a topup whose `status` is already `'approved'`.
