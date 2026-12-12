import { connection } from "next/server";
import { now } from "@/lib/time";
import { TonightList } from "./TonightList";
import { dayLabel } from "./format";

export default async function Page() {
  await connection(); // the date comes from the demo clock at request time
  const at = now().toISOString();
  return <TonightList dateLabel={dayLabel(at)} nowIso={at} />;
}
