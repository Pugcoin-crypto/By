import type { SpecialDay } from "@/lib/types";

const holidayFmt = new Intl.DateTimeFormat("hu-HU", { month: "long", day: "numeric", weekday: "long", timeZone: "UTC" });

/** Upcoming holiday changes to the opening hours, shown to customers. */
export function HolidayNotice({ days, className = "mt-5" }: { days: SpecialDay[]; className?: string }) {
  return (
    <div className={`${className} rounded-2xl border border-ember/30 bg-ember/10 p-4 text-sm`}>
      <p className="font-semibold text-flame">Ünnepi nyitvatartás</p>
      <ul className="mt-2 space-y-1 text-tertiary">
        {days.map((d) => (
          <li key={d.date}>
            {holidayFmt.format(new Date(`${d.date}T12:00:00Z`))}:{" "}
            <span className="font-semibold text-white">
              {d.intervals.length ? d.intervals.map((i) => `${i.open}–${i.close}`).join(", ") : "zárva"}
            </span>
            {d.note && <span className="text-mute"> · {d.note}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}
