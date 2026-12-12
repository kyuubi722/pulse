import React from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { setNow } from "@/lib/time";
import type { Artist, EventRow, SetRow } from "@/lib/types";
import { EventBuilderForm } from "./EventBuilderForm";
import {
  bucharestOffset,
  buildDuplicateWeekPayload,
  buildEventPayload,
  defaultEventDate,
  eventToFormInput,
  findNearMatches,
  getPickerViewMode,
  resolveEventWindow,
  resolveSetWindow,
  validateEventForm,
  type EventFormInput,
} from "./eventForm";

const baseInput = (): EventFormInput => ({
  venueId: "v1",
  title: "Friday Late",
  date: "2026-12-12",
  doorsTime: "22:00",
  endsTime: "05:00",
  capacity: "500",
  description: "Romanian urban all night",
  entry: "ticketed",
  minAge: "18",
  ticketUrl: "https://example.com/tickets",
  openTonight: true,
  sets: [
    { id: "s1", artistId: "a1", artistName: "CandyBoy", startTime: "23:30", endTime: "01:00" },
  ],
});

describe("eventForm date/time helpers", () => {
  it("resolves Europe/Bucharest winter (+02:00) and summer (+03:00) offsets", () => {
    expect(bucharestOffset("2026-12-12")).toBe("+02:00");
    expect(bucharestOffset("2026-07-12")).toBe("+03:00");
  });

  it("wraps overnight event and set times across midnight", () => {
    expect(resolveEventWindow("2026-12-12", "22:00", "05:00")).toEqual({
      startsAt: "2026-12-12T22:00:00+02:00",
      endsAt: "2026-12-13T05:00:00+02:00",
    });
    expect(resolveSetWindow("2026-12-12", "22:00", "23:30", "01:00")).toEqual({
      startsAt: "2026-12-12T23:30:00+02:00",
      endsAt: "2026-12-13T01:00:00+02:00",
    });
    expect(resolveSetWindow("2026-12-12", "22:00", "01:00", "02:30")).toEqual({
      startsAt: "2026-12-13T01:00:00+02:00",
      endsAt: "2026-12-13T02:30:00+02:00",
    });
  });
});

describe("validateEventForm", () => {
  it("accepts a valid form", () => {
    expect(validateEventForm(baseInput())).toBeNull();
  });

  it("rejects non-integer minimum age and non-http ticket URLs", () => {
    expect(validateEventForm({ ...baseInput(), minAge: "18.5" })).toMatch(/whole number/i);
    expect(validateEventForm({ ...baseInput(), minAge: "-1" })).toMatch(/whole number/i);
    expect(validateEventForm({ ...baseInput(), ticketUrl: "ftp://bad.example" })).toMatch(/http/i);
    expect(validateEventForm({ ...baseInput(), ticketUrl: "not a url" })).toMatch(/http/i);
  });

  it("requires an artist picked from search (no free-text)", () => {
    const form = baseInput();
    form.sets[0].artistId = "";
    expect(validateEventForm(form)).toMatch(/pick or add an artist/i);
  });
});

describe("buildEventPayload", () => {
  it("maps Open tonight to status open/draft and omits blank optional fields", () => {
    const open = buildEventPayload(baseInput(), "ev-1");
    expect(open.event).toMatchObject({
      id: "ev-1",
      venueId: "v1",
      title: "Friday Late",
      status: "open",
      entry: "ticketed",
      minAge: 18,
      ticketUrl: "https://example.com/tickets",
    });
    expect(open.sets).toHaveLength(1);
    expect(open.sets[0]).toMatchObject({
      id: "s1",
      eventId: "ev-1",
      artistId: "a1",
      status: "scheduled",
    });

    const draft = buildEventPayload(
      { ...baseInput(), openTonight: false, minAge: "", ticketUrl: "", description: "" },
      "ev-2",
    );
    expect(draft.event.status).toBe("draft");
    expect(draft.event.minAge).toBeUndefined();
    expect(draft.event.ticketUrl).toBeUndefined();
    expect(draft.event.description).toBeUndefined();
  });
});

describe("findNearMatches", () => {
  const pool: Artist[] = [
    { id: "a1", name: "CandyBoy", tags: ["ro_urban"] },
    { id: "a2", name: "Vlad Rusu", tags: ["ro_urban"] },
    { id: "a3", name: "MARA K", tags: ["electronic"] },
  ];

  it("finds close typo and spacing matches for 'Did you mean ...?'", () => {
    expect(findNearMatches("candy boy", pool).map((a) => a.name)).toEqual(["CandyBoy"]);
    expect(findNearMatches("candyboi", pool).map((a) => a.name)).toEqual(["CandyBoy"]);
    expect(findNearMatches("", pool)).toEqual([]);
  });
});

describe("getPickerViewMode", () => {
  const killa: Artist = { id: "a-killa", name: "Killa Fonic", tags: ["ro_urban"] };

  it("suggests close matches and hides Add new artist until 'None of these' is tapped", () => {
    expect(
      getPickerViewMode({ query: "kilafonic", loading: false, results: [killa], dismissedSuggestions: false }),
    ).toBe("suggest");
    expect(
      getPickerViewMode({ query: "kilafonic", loading: false, results: [killa], dismissedSuggestions: true }),
    ).toBe("add");
  });

  it("shows Add new artist straight away when there are no results", () => {
    expect(
      getPickerViewMode({ query: "candyboi", loading: false, results: [], dismissedSuggestions: false }),
    ).toBe("add");
  });

  it("shows exact matches without Add new artist", () => {
    expect(
      getPickerViewMode({ query: "Killa Fonic", loading: false, results: [killa], dismissedSuggestions: false }),
    ).toBe("exact");
  });
});

describe("edit and duplicate helpers", () => {
  const ev: EventRow = {
    id: "e1",
    venueId: "v1",
    title: "Trap Night",
    startsAt: "2026-12-12T22:00:00+02:00",
    endsAt: "2026-12-13T05:00:00+02:00",
    status: "open",
    entry: "ticketed",
    minAge: 18,
    ticketUrl: "https://example.com/t",
    description: "Lineup",
  };
  const sets: SetRow[] = [
    {
      id: "s1",
      eventId: "e1",
      artistId: "a4",
      startsAt: "2026-12-12T23:00:00+02:00",
      endsAt: "2026-12-13T00:30:00+02:00",
      status: "live",
    },
  ];

  it("maps an existing event and sets into form input", () => {
    const form = eventToFormInput(ev, [{ ...sets[0], artistName: "Rashid" }], 500);
    expect(form).toMatchObject({
      eventId: "e1",
      title: "Trap Night",
      date: "2026-12-12",
      doorsTime: "22:00",
      endsTime: "05:00",
      openTonight: true,
    });
    expect(form.sets[0]).toMatchObject({
      id: "s1",
      artistId: "a4",
      artistName: "Rashid",
      startTime: "23:00",
      endTime: "00:30",
      status: "live",
    });
    const rebuilt = buildEventPayload(form, "fallback");
    expect(rebuilt.sets[0].status).toBe("live");
  });

  it("duplicates an event as a draft 7 days later with the same lineup structure", () => {
    const dup = buildDuplicateWeekPayload(ev, sets, "ev-next");
    expect(dup.event).toMatchObject({
      id: "ev-next",
      venueId: "v1",
      title: "Trap Night",
      status: "draft",
      startsAt: "2026-12-19T22:00:00+02:00",
      endsAt: "2026-12-20T05:00:00+02:00",
      entry: "ticketed",
      minAge: 18,
    });
    expect(dup.sets).toEqual([
      {
        id: "ev-next-s1",
        eventId: "ev-next",
        artistId: "a4",
        startsAt: "2026-12-19T23:00:00+02:00",
        endsAt: "2026-12-20T00:30:00+02:00",
        status: "scheduled",
      },
    ]);
  });
});

describe("EventBuilderForm hydration determinism", () => {
  it("renders identical HTML across passes and uses the demo clock date", () => {
    setNow("2026-12-19T23:30:00+02:00");
    const initialDate = defaultEventDate(new Date("2026-12-19T23:30:00+02:00"));
    const props = {
      venueId: "v1",
      venueName: "Club Ritmo",
      defaultCapacity: 500,
      initialDate,
      demoMode: true,
    };
    const first = renderToString(React.createElement(EventBuilderForm, props));
    const second = renderToString(React.createElement(EventBuilderForm, props));
    expect(first).toBe(second);
    expect(first).toContain('value="2026-12-19"');
    expect(first).toContain("draft-s-1");
    setNow(null);
  });
});
