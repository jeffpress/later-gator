/// <reference path="../.astro/types.d.ts" />

type Runtime = import("@astrojs/cloudflare").Runtime<Env>;

interface Env {
  DB: D1Database;
  R2: R2Bucket;
  ASSETS: Fetcher;
}

declare namespace App {
  interface Locals extends Runtime {}
}
