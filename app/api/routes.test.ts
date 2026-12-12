import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/auth", () => ({ getUserId: async () => "u1" }));
const submitReport = vi.hoisted(() => vi.fn(async () => ({ ok: true })));
vi.mock("@/server/reports", () => ({ submitReport }));
vi.mock("@/server/discover", async (orig) => ({ ...(await orig<object>()), listEvents: async () => [] })); // keep the real parseFilters
vi.mock("@/server/artists", () => ({ searchArtists: async () => [], createPendingArtist: async (n: string) => ({ id: "p", name: n, tags: [], pending: true }) }));

import { GET as discover } from "./discover/route";
import { POST as report } from "./reports/route";
import { GET as searchGet, POST as searchPost } from "./artists/search/route";

const post = (url: string, body: string) => new Request(`http://x${url}`, { method: "POST", body, headers: { "content-type": "application/json" } });

describe("bad input never gives a 500", () => {
  it("/api/discover: bad date, bad maxMinAge and a good call", async () => {
    expect((await discover(new Request("http://x/api/discover?date=nope"))).status).toBe(400);
    expect((await discover(new Request("http://x/api/discover?maxMinAge=abc"))).status).toBe(400);
    expect((await discover(new Request("http://x/api/discover?entry=free"))).status).toBe(200);
  });
  it("/api/reports: unparseable, empty and non-object bodies reach submitReport instead of crashing", async () => {
    for (const body of ["{not json", "", "null", "[]", '"str"']) {
      expect((await report(post("/api/reports", body))).status).toBe(200);
    }
    expect(submitReport).toHaveBeenCalledTimes(5);
  });
  it("/api/artists/search: missing q gives an empty list; missing or symbol-only name gives 400", async () => {
    expect(await (await searchGet(new Request("http://x/api/artists/search"))).json()).toEqual([]);
    for (const body of ["{}", "{not json", '{"name":""}', '{"name":"!!!"}', '{"name":5}']) {
      expect((await searchPost(post("/api/artists/search", body))).status).toBe(400);
    }
    expect((await searchPost(post("/api/artists/search", '{"name":"Candy Boy"}'))).status).toBe(200);
  });
});
