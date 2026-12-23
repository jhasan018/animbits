import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

/** @type {import('next').NextConfig} */
export default {
  reactStrictMode: true,
  // The library's own lockfile sits one folder up; pin the root to this app.
  turbopack: { root: dirname(fileURLToPath(import.meta.url)) },
};
