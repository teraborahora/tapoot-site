import assert from "node:assert";
import { chunkPlan, initPayload, publishVideo } from "./publish.mjs";
const MB = 1024 * 1024;
assert.deepEqual(chunkPlan(40 * MB), { chunk_size: 40 * MB, total_chunk_count: 1 }); // batch-1 videos are 17-46MB
assert.equal(chunkPlan(95 * MB).total_chunk_count, 10);
const p = initPayload({ title: "x", size: 20 * MB });
assert.equal(p.post_info.is_aigc, true);
assert.equal(p.post_info.privacy_level, "SELF_ONLY");
let puts = 0;
const fake = async (url, opts) => {
  if (url.includes("/init/")) return { ok: true, json: async () => ({ error: { code: "ok" }, data: { publish_id: "p1", upload_url: "https://upload.example/x" } }) };
  puts++; assert.match(opts.headers["Content-Range"], /^bytes 0-/); return { ok: true, status: 201 };
};
const id = await publishVideo({ accessToken: "t", title: "x", bytes: Buffer.alloc(1024), fetchFn: fake });
assert.equal(id, "p1"); assert.equal(puts, 1);
console.log("tests: 5/5 passed");
