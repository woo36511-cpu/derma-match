// Dry-run decision logic only: no network, database writes, or dispatch.
export const ALLOWED_WORKFLOWS = Object.freeze({
  'brand-discovery-watch.yml': 60,
  'qualification-dry-run.yml': 60,
});
export function planWatchdog({workflow,runs,now,graceMinutes=20,lastAttemptAt=null}) {
  if(!Object.hasOwn(ALLOWED_WORKFLOWS,workflow))return {decision:'blocked',reason:'workflow_not_allowed'};
  if(!Array.isArray(runs)||!Number.isFinite(now)||!Number.isFinite(graceMinutes)||graceMinutes<15||graceMinutes>60)return {decision:'blocked',reason:'invalid_or_unavailable_history'};
  const interval=ALLOWED_WORKFLOWS[workflow]*60000;
  const parsed=runs.map(r=>({...r,time:Date.parse(r.created_at)}));
  if(parsed.some(r=>!Number.isFinite(r.time)||r.time>now||r.head_branch!=='main'))return {decision:'blocked',reason:'invalid_history'};
  if(parsed.some(r=>r.status!=='completed'))return {decision:'skip',reason:'active_or_queued_run'};
  if(lastAttemptAt!==null&&(!Number.isFinite(lastAttemptAt)||lastAttemptAt>now||now-lastAttemptAt<interval))return {decision:'skip',reason:'dispatch_cooldown'};
  const latest=parsed.sort((a,b)=>b.time-a.time)[0];
  if(!latest)return {decision:'blocked',reason:'no_history_manual_review'};
  if(latest.conclusion!=='success')return {decision:'blocked',reason:'last_run_not_success'};
  if(now-latest.time<interval+graceMinutes*60000)return {decision:'skip',reason:'within_expected_interval'};
  return {decision:'candidate_for_dispatch',workflow,ref:'main',latestRunAt:new Date(latest.time).toISOString(),dispatchEffect:'none'};
}
