/** Who this browser is. There are no accounts: the private tokens live here. */
const read = (k: string) => { try { return localStorage.getItem(k) ?? undefined; } catch { return undefined; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };

export const mine = () => read("rwf.mine");
export const ownerToken = (slug: string) => read(`rwf.owner.${slug}`);
export const witnessToken = (slug: string) => read(`rwf.witness.${slug}`);
export const saveOwner = (slug: string, token: string) => { write(`rwf.owner.${slug}`, token); write("rwf.mine", slug); };
export const saveWitness = (slug: string, token: string) => write(`rwf.witness.${slug}`, token);
let fallbackWallet: string | undefined;
export function walletKey() {
  const found = read("rwf.wallet") ?? fallbackWallet;
  if (found) return found;
  fallbackWallet = crypto.randomUUID();
  write("rwf.wallet", fallbackWallet);
  return fallbackWallet;
}
let fallbackKey: string | undefined;
export function browserKey() {
  const found = read("rwf.key") ?? fallbackKey;
  if (found) return found;
  fallbackKey = crypto.randomUUID();
  write("rwf.key", fallbackKey);
  return fallbackKey;
}
