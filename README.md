# Wellspring Digital Archive — Ledger Anchors

This public repository is the **independent daily witness** for the
[Wellspring Digital Archive](https://wellspringdigitalarchive.org) (African Christian Digital Archive, ACDA).

Every record in the archive, and every review and publication decision, is written to a
hash-chained ledger: each entry's fingerprint (SHA-256) depends on every entry before it.
That makes any edit to history *detectable*. On its own, though, someone with full database
access could rewrite the whole chain consistently.

Once a day, a GitHub Action in this repository reads the current head of the archive's
audit chain and appends it to [`anchors.log`](anchors.log). GitHub's commit history and
timestamps are outside the archive's control, so if the archive's history were ever
rewritten, its chain would no longer match the values recorded here on those dates.

## What each line means

```
2026-12-19T05:00:00.000Z audit_seq=148 audit_chain=31ff16bd… audit_updated=… version_seq=186
```

| Field | Meaning |
| --- | --- |
| timestamp | When the witness was taken (UTC) |
| `audit_seq` | Number of entries in the archive's audit chain |
| `audit_chain` | SHA-256 chain hash of the latest audit entry |
| `audit_updated` | When the archive last appended to the audit chain |
| `version_seq` | Number of sealed record editions |

The action also fails loudly if the chain ever goes backwards or changes without new entries.

## How to check the archive against this log

1. Pick any past line, e.g. `audit_seq=148 audit_chain=31ff…`.
2. Ask an archive administrator to export audit entry #148 (or check it on the archive's ledger page).
3. Its `chain_hash` must equal the value recorded here. If it doesn't, history was changed after that date.
