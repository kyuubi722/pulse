import { describe, expect, it } from "vitest";
import { parseSubscription } from "./parse";

const good = { endpoint: "https://fcm.googleapis.com/fcm/send/abc", expirationTime: null, keys: { p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM", auth: "tBHItJI5svbpez7KI4CCXg" } };

describe("parseSubscription", () => {
  it("keeps endpoint and keys", () => {
    expect(parseSubscription(good)).toEqual({ endpoint: good.endpoint, p256dh: good.keys.p256dh, auth: good.keys.auth });
  });
  it("rejects non-https endpoints, missing or bad keys, junk", () => {
    for (const raw of [null, "x", {}, { ...good, endpoint: "http://fcm.googleapis.com/x" }, { ...good, endpoint: "not a url" }, { ...good, keys: {} }, { ...good, keys: { p256dh: "a b", auth: "x" } }, { endpoint: good.endpoint }]) {
      expect(parseSubscription(raw)).toBeNull();
    }
  });
});
