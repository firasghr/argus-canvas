// Pure local record presentation helpers.
export function selectRecords(snapshot, query, state) {
 const q = query.trim().toLowerCase();
 return snapshot.jobs.filter(job => (state === "all" || job.state === state) && (!q || [job.id,job.action,job.state].some(value=>value.toLowerCase().includes(q)))).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt)||a.id.localeCompare(b.id));
}
export function recordDetail(snapshot,id) {
 const job=snapshot.jobs.find(j=>j.id===id);
 if(!job)return null;
 return {job,evidence:snapshot.evidence.filter(e=>e.runId===id).sort((a,b)=>Date.parse(a.collectedAt)-Date.parse(b.collectedAt)||a.id.localeCompare(b.id)),events:snapshot.events.filter(e=>e.runId===id).sort((a,b)=>a.sequence-b.sequence)};
}
