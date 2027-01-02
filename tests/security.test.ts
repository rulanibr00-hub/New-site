import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanWebhookUrl, privateAddress } from "../lib/integrations";
import { isEmailAddress } from "../lib/mail";
import { openSecret, sealSecret } from "../lib/secret-box";

test("private and internal addresses are recognised", () => {
  for (const address of ["127.0.0.1", "10.1.2.3", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "::1", "fd00::1", "fe80::1"]) {
    assert.equal(privateAddress(address), true, address);
  }
  for (const address of ["8.8.8.8", "1.1.1.1", "172.32.0.1", "2606:4700::1111"]) {
    assert.equal(privateAddress(address), false, address);
  }
});

test("webhook url must be https without credentials", () => {
  assert.equal(cleanWebhookUrl("", "webhook"), "");
  assert.throws(() => cleanWebhookUrl("http://example.com/hook"));
  assert.throws(() => cleanWebhookUrl("https://user:pass@example.com/hook"));
  assert.throws(() => cleanWebhookUrl("not a url"));
  assert.ok(cleanWebhookUrl("https://example.com/hook"));
});

test("secrets round trip, are bound to a purpose and detect tampering", () => {
  const sealed = sealSecret("пароль-123", "test.purpose");
  assert.equal(openSecret(sealed, "test.purpose"), "пароль-123");
  assert.throws(() => openSecret(sealed, "other.purpose"));
  const broken = Uint8Array.from(sealed);
  broken[broken.length - 1] ^= 1;
  assert.throws(() => openSecret(broken, "test.purpose"));
  assert.notEqual(Buffer.from(sealed).toString("utf8").includes("пароль"), true);
});

test("email addresses", () => {
  assert.equal(isEmailAddress("info@tours.kg"), true);
  assert.equal(isEmailAddress(" info@tours.kg "), true);
  for (const bad of ["+996555123456", "info@", "a b@c.kg", "info@tours", "a@b@c.kg"]) assert.equal(isEmailAddress(bad), false, bad);
});
