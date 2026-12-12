import { readFile } from "node:fs/promises";
import type { ReactNode } from "react";
import { NextResponse } from "next/server";
import satori from "satori";
import { fxArtists, fxEvents, fxMapVenues, fxSets, fxVenues } from "@/server/_fixtures";

// OWNER: dev5. Render the post-night recap card (venue, date, set time, the night's peak level) with satori.
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ eventId: string }> }
) {
  const { eventId } = await params;
  const event = fxEvents.find((e) => e.id === eventId);
  if (!event) {
    return NextResponse.json({ error: "event_not_found" }, { status: 404 });
  }

  const venue = fxVenues.find((v) => v.id === event.venueId);
  const set = fxSets.find((s) => s.eventId === event.id);
  const artist = set ? fxArtists.find((a) => a.id === set.artistId) : undefined;
  const mapVenue = fxMapVenues.find((m) => m.venueId === event.venueId);

  const fontData = await readFile("/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf");
  const dateLabel = event.startsAt.slice(0, 10);
  const setWindow = set
    ? `${set.startsAt.slice(11, 16)} - ${set.endsAt.slice(11, 16)}`
    : `${event.startsAt.slice(11, 16)} - ${event.endsAt.slice(11, 16)}`;
  const peakLevel = (mapVenue?.level ?? "busy").toUpperCase();

  const svg = await satori(
    {
      type: "div",
      props: {
        style: {
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          backgroundColor: "#0b0b10",
          color: "#f4f4f8",
          fontFamily: "DejaVu",
        },
        children: [
          {
            type: "div",
            props: {
              style: { display: "flex", justifyContent: "space-between", fontSize: 28, color: "#9a9aab" },
              children: ["PULSE NIGHT RECAP", dateLabel],
            },
          },
          {
            type: "div",
            props: {
              style: { display: "flex", flexDirection: "column", gap: 18 },
              children: [
                {
                  type: "div",
                  props: {
                    style: { fontSize: 56, color: "#f4f4f8" },
                    children: artist?.name ?? event.title,
                  },
                },
                {
                  type: "div",
                  props: {
                    style: { fontSize: 34, color: "#c8c8d6" },
                    children: venue?.name ?? event.venueId,
                  },
                },
                {
                  type: "div",
                  props: {
                    style: { fontSize: 28, color: "#9a9aab" },
                    children: `Set time: ${setWindow}`,
                  },
                },
              ],
            },
          },
          {
            type: "div",
            props: {
              style: {
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "24px 32px",
                borderRadius: 20,
                backgroundColor: "#191924",
                fontSize: 30,
              },
              children: ["PEAK LEVEL", peakLevel],
            },
          },
        ],
      },
    } as unknown as ReactNode, // satori accepts plain VDOM objects; React 19 ReactNode expects JSX key/props
    {
      width: 1080,
      height: 1350,
      fonts: [{ name: "DejaVu", data: fontData, weight: 700, style: "normal" }],
    }
  );

  return new NextResponse(svg, {
    status: 200,
    headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
  });
}
