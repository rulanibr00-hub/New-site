import assert from "node:assert/strict";
import { test } from "node:test";
import { signS3Request } from "../lib/s3";

const config = { endpoint: "https://s3.example.com", region: "auto", bucket: "photos", accessKey: "AKIAEXAMPLE1", secretKey: "secret-key-example" };
const now = new Date("2027-01-02T05:10:00Z");

test("S3 signature is deterministic and covers the body", () => {
  const a = signS3Request(config, "PUT", "tour-media/a.webp", Buffer.from("one"), now);
  const b = signS3Request(config, "PUT", "tour-media/a.webp", Buffer.from("one"), now);
  const c = signS3Request(config, "PUT", "tour-media/a.webp", Buffer.from("two"), now);
  assert.equal(a.url, "https://s3.example.com/photos/tour-media/a.webp");
  assert.deepEqual(a.headers, b.headers);
  assert.notEqual(a.headers.Authorization, c.headers.Authorization);
  assert.match(a.headers.Authorization, /^AWS4-HMAC-SHA256 Credential=AKIAEXAMPLE1\/20270102\/auto\/s3\/aws4_request, SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature=[0-9a-f]{64}$/);
});
