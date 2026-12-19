// Daily external witness for the Wellspring Digital Archive ledger.
// Reads the public ledger heads from Cloud Firestore and appends one line to anchors.log.
// Git history on GitHub (with its own timestamps) is the independent witness: if anyone
// later rewrote the archive's audit history, its chain hash would no longer match the
// value recorded here on that date.
import fs from "node:fs";

const PROJECT = "wellspring-digital-archive";
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/ledger_meta`;

async function readHead(id) {
  const res = await fetch(`${BASE}/${id}`);
  if (!res.ok) throw new Error(`Could not read ledger_meta/${id}: HTTP ${res.status} ${await res.text()}`);
  const f = (await res.json()).fields ?? {};
  const val = (k) => f[k]?.integerValue ?? f[k]?.stringValue ?? f[k]?.timestampValue ?? null;
  return { seq: Number(val("seq") ?? 0), chain_hash: val("chain_hash"), updated_at: val("updated_at") };
}

const [audit, version] = await Promise.all([readHead("audit_head"), readHead("version_head")]);
if (!audit.chain_hash || !/^[0-9a-f]{64}$/.test(audit.chain_hash)) {
  throw new Error(`Unexpected audit chain hash: ${audit.chain_hash}`);
}

const line = [
  new Date().toISOString(),
  `audit_seq=${audit.seq}`,
  `audit_chain=${audit.chain_hash}`,
  `audit_updated=${audit.updated_at ?? "-"}`,
  `version_seq=${version.seq}`,
].join(" ");

const LOG = "anchors.log";
const existing = fs.existsSync(LOG) ? fs.readFileSync(LOG, "utf8").trim().split("\n").filter(Boolean) : [];
const last = existing.at(-1);
if (last) {
  const prevSeq = Number(/audit_seq=(\d+)/.exec(last)?.[1] ?? -1);
  const prevHash = /audit_chain=([0-9a-f]{64})/.exec(last)?.[1];
  if (audit.seq < prevSeq) {
    throw new Error(`ALERT: audit sequence went backwards (${prevSeq} -> ${audit.seq}). History may have been rewritten.`);
  }
  if (audit.seq === prevSeq && prevHash && prevHash !== audit.chain_hash) {
    throw new Error(`ALERT: audit chain changed without new entries at seq ${audit.seq}. History may have been rewritten.`);
  }
}

fs.appendFileSync(LOG, `${line}\n`);
console.log(line);
