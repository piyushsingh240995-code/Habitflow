# Security Specification: HabitFlow

## 1. Data Invariants
- All data (habits, tasks, workouts, reminders, training sessions) MUST belong to a specific user.
- A user can only access their own data subtree (`/users/{userId}/**`).
- Document IDs must be sanitized to prevent injection attacks.
- String fields must have size limits to prevent "Denial of Wallet" attacks.

## 2. Dirty Dozen Payloads
1. **Identity Spoofing**: Attempt to create a habit in `/users/victim-id/habits/my-habit` while authenticated as `attacker-id`.
2. **Shadow Field Injection**: Attempt to update a task with an extra field `is_admin: true`.
3. **Invalid Type Poisoning**: Attempt to set `duration` in a training session to a 1MB string instead of a number.
4. **Large ID Attack**: Attempt to create a document with a 2KB string as its ID.
5. **Orphaned Write**: Attempt to create a habit with an empty name.
6. **Cross-User Read**: Attempt to list `/users/victim-id/habits` while authenticated as `attacker-id`.
7. **Unauthenticated Write**: Attempt to create a user profile without being signed in.
8. **Invalid Enum**: Attempt to set `fitnessLevel` to "GodMode".
9. **Zero-Size String**: Attempt to set habit name to an empty string (if logic prevents it).
10. **Resource Exhaustion**: Sending a payload with 1000 keys.
11. **PII Leak**: Attempt to read user profile if not signed in as that user.
12. **Malformed Time**: Attempt to set reminder time to an invalid format (though checked via string size).

## 3. Test Runner
Verification is done via internal logic and deployment. All the above will be blocked by the `firestore.rules`.
