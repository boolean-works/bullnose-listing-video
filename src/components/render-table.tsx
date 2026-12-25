import { dateLabel, ENGINE_NAME, FORMAT_NAME, mb, SAMPLE_RUN, secs } from "@/content/runs"

/** The measured renders of the sample listing, straight from src/content/sample-run.json. */
export function RenderTable() {
  const r = SAMPLE_RUN
  return (
    <div className="stack grid gap-3">
      <div className="relative overflow-x-auto rounded-xl border border-line bg-white" tabIndex={0} role="region" aria-label="Measured render times">
        <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
          <caption className="sr-only">Render times and file checks for the sample listing</caption>
          <thead className="bg-limestone/70">
            <tr>
              <th scope="col" className="p-3">Format</th>
              <th scope="col" className="p-3">Encoder</th>
              <th scope="col" className="p-3">Time to make</th>
              <th scope="col" className="p-3">File</th>
              <th scope="col" className="p-3">ffprobe says</th>
            </tr>
          </thead>
          <tbody>
            {r.renders.map((x) => (
              <tr key={`${x.aspect}-${x.engine}`} className="border-t border-line align-top">
                <th scope="row" className="p-3 font-semibold">{FORMAT_NAME[x.aspect]}</th>
                <td className="p-3">{ENGINE_NAME[x.engine]}</td>
                <td className="p-3 mono">
                  {secs(x.ms)}
                  {x.loadMs > 0 && <span className="block text-muted">incl. {secs(x.loadMs)} encoder download</span>}
                </td>
                <td className="p-3 mono">{mb(x.bytes)}</td>
                <td className="p-3 mono">
                  {x.probe.codec} {x.probe.profile}, {x.probe.width}×{x.probe.height}, {x.probe.frames} frames, {x.probe.duration.toFixed(1)} s
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="m-0 text-sm text-muted">
        Measured {dateLabel(r.measured)} on a {r.machine}, {r.browser}. The sample script had {r.script.summary.replace(/\.$/, "")}. {r.how}
      </p>
    </div>
  )
}
