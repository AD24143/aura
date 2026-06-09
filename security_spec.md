# Security Specification - Aura Style

## Data Invariants
1. A wardrobe item MUST have a valid `userId` matching the authenticated user.
2. An outfit MUST contain at least one item and belong to the correct user.
3. Users cannot read each other's wardrobe or outfits.
4. `createdAt` is immutable.
5. `imageUrl` must be a string (base64 or URL).

## The Dirty Dozen Payloads

1. **Identity Spoofing**: Create an item with someone else's `userId`.
2. **Orphaned Outfit**: Create an outfit with item IDs that don't exist.
3. **PII Leak**: Authenticated user trying to list all items without a `where` clause (blanket read).
4. **State Injection**: Updating the `userId` of an existing item to "steal" it.
5. **Ghost Field**: Adding `isVerified: true` to an item.
6. **Resource Exhaustion**: Sending a 1.5MB base64 string as `imageUrl` (if rules check size).
7. **Cross-User Read**: User A tries to `get` an item ID belonging to User B.
8. **Malicious ID**: Using a 2KB string of emojis as a document ID.
9. **Mutation Gap**: Updating only the `userId` field to move an item to another account.
10. **Terminal Locked**: (N/A for this app yet, but good to keep in mind for future "published" outfits).
11. **Type Poisoning**: Sending `category: 123` instead of a string.
12. **Blanket List**: Trying to query outfits without filtering by `userId`.

## Test Runner (Draft Rules)
The rules will be written to `DRAFT_firestore.rules` first.
