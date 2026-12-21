// @ts-nocheck (browser code; the test runs it the same way)
// What the printer pill in the top bar says, from the last known printer status. Pure: no printer is asked here.
// Never invented: a missing number is left out, and a status older than a minute is only "last known".
(() => {
  const mins = (m) => (m >= 60 ? `${Math.floor(m / 60)}u ${m % 60}m` : `${m}m`);
  /** @returns {{ tone: "idle"|"busy"|"done"|"danger"|"off", text: string, percent: number|null, title: string }} */
  function pillOf(s) {
    if (!s) return { tone: "off", text: "Printer", percent: null, title: "Nog niet gelezen. Klik om de printer te lezen." };
    const state = String(s.state ?? ""), job = s.job ?? {};
    // no answer from a printer that gave no temperature either = off, not broken (whatever language the message is in)
    if (s.nozzle == null && /onbereikbaar|unreachable|offline|time[d -]*out|ENETUNREACH|EHOSTUNREACH|ECONN|connection (failed|refused|lost)/i.test(`${state} ${job.error ?? ""}`)) return { tone: "off", text: "Niet bereikbaar", percent: null, title: "Staat hij aan, op dezelfde wifi?" };
    if (job.error || /fout|error|failed|mislukt/i.test(state)) return { tone: "danger", text: "Fout", percent: null, title: job.error || state || "De printer meldt een fout." };
    if (/print|bezig|running|druk|prepar|voorbereid/i.test(state)) {
      const p = Number.isFinite(job.percent) ? Math.round(job.percent) : null;
      const left = Number.isFinite(job.remaining_min) ? mins(Math.round(job.remaining_min)) : null;
      return { tone: "busy", text: [p != null ? `${p}%` : "Bezig", left ? `nog ${left}` : null].filter(Boolean).join(" · "), percent: p, title: job.name ? `Print: ${job.name}` : "De printer is aan het printen." };
    }
    if (/pauz|pause/i.test(state)) return { tone: "idle", text: "Gepauzeerd", percent: Number.isFinite(job.percent) ? Math.round(job.percent) : null, title: "De print staat op pauze." };
    if (/klaar|finish|idle|ready|stil|standby|leeg/i.test(state)) return { tone: "done", text: "Klaar", percent: null, title: "De printer staat klaar." };
    return { tone: "idle", text: state || "Printer", percent: null, title: "Laatst gelezen status." };
  }
  window.brooksPill = { pillOf };
})();
