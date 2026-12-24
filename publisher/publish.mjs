// Tapoot Studio publisher that runs inside GitHub Actions (no Cloudflare needed).
// Secrets come only from environment variables / GitHub Actions Secrets.
const API = "https://open.tiktokapis.com";
export function chunkPlan(size) {
  const MB = 1024 * 1024;
  if (!Number.isFinite(size) || size <= 0) throw new Error("invalid video size");
  if (size <= 64 * MB) return { chunk_size: size, total_chunk_count: 1 };
  const chunk_size = 10 * MB;
  return { chunk_size, total_chunk_count: Math.ceil(size / chunk_size) };
}
export function initPayload({ title, privacy = "SELF_ONLY", size }) {
  const { chunk_size, total_chunk_count } = chunkPlan(size);
  return {
    post_info: { title, privacy_level: privacy, disable_duet: false, disable_comment: false, disable_stitch: false, is_aigc: true },
    source_info: { source: "FILE_UPLOAD", video_size: size, chunk_size, total_chunk_count },
  };
}
export async function publishVideo({ accessToken, title, privacy, bytes, fetchFn = fetch }) {
  const init = await fetchFn(`${API}/v2/post/publish/video/init/`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json; charset=UTF-8" },
    body: JSON.stringify(initPayload({ title, privacy, size: bytes.length })),
  });
  const data = await init.json();
  if (!init.ok || data.error?.code !== "ok") throw new Error(`init failed: ${data.error?.code || init.status}`);
  const { publish_id, upload_url } = data.data;
  const { chunk_size } = chunkPlan(bytes.length);
  for (let start = 0, i = 0; start < bytes.length; start += chunk_size, i++) {
    const end = Math.min(bytes.length, start + chunk_size);
    const res = await fetchFn(upload_url, {
      method: "PUT",
      headers: { "Content-Type": "video/mp4", "Content-Length": String(end - start), "Content-Range": `bytes ${start}-${end - 1}/${bytes.length}` },
      body: bytes.subarray(start, end),
    });
    if (!res.ok && res.status !== 201 && res.status !== 206) throw new Error(`chunk ${i} failed: ${res.status}`);
  }
  return publish_id;
}
export async function refreshToken({ clientKey, clientSecret, refreshToken, fetchFn = fetch }) {
  const res = await fetchFn(`${API}/v2/oauth/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_key: clientKey, client_secret: clientSecret, grant_type: "refresh_token", refresh_token: refreshToken }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) throw new Error(`refresh failed: ${data.error || res.status}`);
  return data; // caller stores the new refresh_token back into Actions Secrets; never printed
}
