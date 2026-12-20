import type { NextConfig } from "next";

// HAPPY_VOUCHER_EXPORT=true builds a static export into ./out for Firebase
// Hosting (firebase.json → hosting.public). Dev and QA builds are unchanged.
const exporting = process.env.HAPPY_VOUCHER_EXPORT === "true";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  ...(exporting
    ? { output: "export", distDir: "out" }
    : {
        distDir: process.env.HAPPY_VOUCHER_QA === "true" ? ".next-qa" : ".next",
      }),
};

export default nextConfig;
