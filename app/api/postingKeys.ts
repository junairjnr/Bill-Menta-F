type PostingConfig = {
  method?: string;
  url?: string;
  data?: unknown;
  headers?: Record<string, unknown>;
};

// Share a key across simultaneous submits and retries after an uncertain
// network result. A completed submission starts a fresh intent next time.
const pending = new Map<string, string>();
const requests = new WeakMap<PostingConfig, string>();
export function identifyPosting<T extends PostingConfig>(config: T) {
  if (!config.headers || !["post", "put", "delete"].includes(config.method ?? "") ||
      !/^\/(sales|purchase|receipts|vendor-payments|expenses|warehouses\/transfers|accounting\/journals)(\/|$)/.test(config.url ?? "") ||
      config.headers["Idempotency-Key"]) return config;
  const fingerprint = JSON.stringify([
    config.headers.Authorization, config.headers["x-fy-id"], config.method, config.url, config.data,
  ]);
  const key = pending.get(fingerprint) ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
  pending.set(fingerprint, key);
  requests.set(config, fingerprint);
  config.headers["Idempotency-Key"] = key;
  return config;
}

export function settlePosting(config?: PostingConfig) {
  if (!config) return;
  const fingerprint = requests.get(config);
  if (fingerprint && pending.get(fingerprint) === config.headers?.["Idempotency-Key"]) {
    pending.delete(fingerprint);
  }
}

export function clearPostingKeys() { pending.clear(); }
