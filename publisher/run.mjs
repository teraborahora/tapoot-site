// Entry point for GitHub Actions. Secrets come only from environment
// variables (GitHub Actions Secrets). Nothing secret is printed.
import { readFile } from "node:fs/promises";
import { publishVideo, refreshToken } from "./publish.mjs";

const required = ["TIKTOK_CLIENT_KEY", "TIKTOK_CLIENT_SECRET", "TIKTOK_REFRESH_TOKEN", "VIDEO", "TITLE"];
for (const name of required) {
  if (!process.env[name]) throw new Error(`missing environment variable: ${name}`);
}

const bytes = await readFile(process.env.VIDEO);
const tokens = await refreshToken({
  clientKey: process.env.TIKTOK_CLIENT_KEY,
  clientSecret: process.env.TIKTOK_CLIENT_SECRET,
  refreshToken: process.env.TIKTOK_REFRESH_TOKEN,
});

// NOTE: TikTok may rotate the refresh token. The new value must be saved
// back to GitHub Actions Secrets by the account owner; it is never printed.
if (tokens.refresh_token && tokens.refresh_token !== process.env.TIKTOK_REFRESH_TOKEN) {
  console.log("تنبيه: جدّد TikTok رمز التحديث؛ حدّث سر TIKTOK_REFRESH_TOKEN في GitHub قبل التشغيل التالي.");
}

const publishId = await publishVideo({
  accessToken: tokens.access_token,
  title: process.env.TITLE,
  privacy: process.env.PRIVACY || "SELF_ONLY",
  bytes,
});
console.log(`publish_id: ${publishId}`);
