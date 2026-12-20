// Entrants-house entry for the 20 December 2026 edition.
// Here the house counts people: distinct counted entrants drawn by
// the sponsored comp named in BOUNTY.json, "Money You Lent: One
// Line", which opened inside this edition's window.
// The program's whole job is a faithful hand-over. It loads the
// nomination, rejects anything the gate would reject, writes the
// original bytes to the output folder, then reads them back and
// compares, so a silent corruption can never reach the scorer.
// Only Node's standard library is used, with no network access and
// no dependence on time or chance.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const FILE_NAME = "BOUNTY.json";
const MAX_BYTES = 16384;
const BOUNTY_ADDRESS =
  /^https:\/\/make\.fun\/bounty\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

function stop(reason: string): never {
  throw new Error(reason);
}

function checkedAddresses(contents: Buffer): string[] {
  if (contents.byteLength > MAX_BYTES) {
    stop(`${FILE_NAME} runs to ${contents.byteLength} bytes, over ${MAX_BYTES}`);
  }
  let decoded: unknown;
  try {
    decoded = JSON.parse(contents.toString("utf8"));
  } catch {
    stop(`${FILE_NAME} is not readable JSON`);
  }
  if (decoded === null || typeof decoded !== "object" || Array.isArray(decoded)) {
    stop(`${FILE_NAME} should contain a single object`);
  }
  const fields = decoded as Record<string, unknown>;
  if ("url" in fields) {
    stop(`${FILE_NAME} must not carry both url and bounties`);
  }
  const entries = fields.bounties;
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > 100) {
    stop(`${FILE_NAME} needs a bounties list of 1 to 100 items`);
  }
  const alreadySeen = new Set<string>();
  for (const entry of entries) {
    if (typeof entry !== "string" || !BOUNTY_ADDRESS.test(entry)) {
      stop(`bad bounty address: ${JSON.stringify(entry)}`);
    }
    if (alreadySeen.has(entry)) stop(`duplicate bounty: ${entry}`);
    alreadySeen.add(entry);
  }
  return entries as string[];
}

function main(): void {
  const scriptDir = dirname(fileURLToPath(import.meta.url));
  const sourceDir =
    process.env.MAKEFUN_BOT_DIR ?? (scriptDir === "/" ? "/bot" : scriptDir);
  const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  const original = readFileSync(resolve(join(sourceDir, FILE_NAME)));
  const addresses = checkedAddresses(original);
  mkdirSync(targetDir, { recursive: true });
  const target = join(targetDir, FILE_NAME);
  writeFileSync(target, original);
  if (!readFileSync(target).equals(original)) {
    stop("written BOUNTY.json does not match the source bytes");
  }
  console.log(`entrants entry hands over ${addresses.length} named bounty:`);
  for (const address of addresses) console.log(`  ${address}`);
}

try {
  main();
} catch (error) {
  const detail = error instanceof Error ? error.message : String(error);
  console.error(`entrants entry stopped: ${detail}`);
  process.exit(1);
}
