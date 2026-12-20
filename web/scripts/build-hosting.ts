// Builds the static export for Firebase Hosting and writes the security
// headers into firebase.json. The Content-Security-Policy allows only the
// exact inline scripts Next.js emitted in this build (sha256 hashes), so the
// headers are regenerated on every build.
//
//   npm run build:hosting      → out/ + firebase.json headers
//   npm run deploy:hosting     → the above + firebase deploy --only hosting
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = join(root, "out");
const authDomain = "https://happy-voucher-7c4f2.firebaseapp.com";

const build = spawnSync("npx next build", {
  cwd: root,
  stdio: "inherit",
  shell: true,
  env: { ...process.env, HAPPY_VOUCHER_EXPORT: "true" },
});
if (build.status !== 0) process.exit(build.status ?? 1);

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return htmlFiles(path);
    return name.endsWith(".html") ? [path] : [];
  });
}

const hashes = new Set();
for (const file of htmlFiles(out)) {
  const html = readFileSync(file, "utf8");
  for (const match of html.matchAll(
    /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g,
  )) {
    if (!match[1]) continue;
    hashes.add(
      `'sha256-${createHash("sha256").update(match[1], "utf8").digest("base64")}'`,
    );
  }
}

const csp = [
  "default-src 'self'",
  // Next.js chunks + this build's inline bootstrap scripts; Google sign-in
  // (signInWithPopup) loads gapi from apis.google.com.
  `script-src 'self' ${[...hashes].join(" ")} https://apis.google.com https://www.gstatic.com`,
  // React style attributes (animation variables) need inline styles.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  // Firebase (Auth, Firestore) and the backend's HTTPS API, whose address
  // is set in the panel at runtime.
  "connect-src 'self' https:",
  `frame-src ${authDomain} https://apis.google.com https://accounts.google.com`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "upgrade-insecure-requests",
].join("; ");

const security = [
  { key: "Content-Security-Policy", value: csp },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  // Google sign-in popup must be able to report back to the opener.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
];

const configPath = join(root, "firebase.json");
const config = JSON.parse(readFileSync(configPath, "utf8"));
config.hosting = {
  public: "out",
  cleanUrls: true,
  trailingSlash: false,
  ignore: ["firebase.json", "**/.*", "**/node_modules/**"],
  headers: [
    // HTML/RSC must revalidate: hashes and chunk names change every deploy.
    {
      source: "**",
      headers: [...security, { key: "Cache-Control", value: "no-cache" }],
    },
    {
      source: "/_next/static/**",
      headers: [
        {
          key: "Cache-Control",
          value: "public, max-age=31536000, immutable",
        },
      ],
    },
    {
      source: "/admin{,/**}",
      headers: [
        { key: "Cache-Control", value: "no-store" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    },
  ],
};
writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
console.log(
  `\nfirebase.json: security headers written (${hashes.size} inline script hashes).`,
);
