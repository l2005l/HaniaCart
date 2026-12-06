const { sportApi } = await import(process.cwd() + "/h/sport/api.js");
const call = async (p) => { const t = Date.now(); const r = await sportApi(new Request("https://sport.hania360.com/api/sport/" + p), { waitUntil() {} }, {}); const j = await r.json(); return [r.status, j, Date.now() - t]; };
const sum = {
  il: (j) => [j.table && j.table.length, j.matches && j.matches.length, j.table && j.table.slice(0, 3).map((r) => r.name + " " + r.p + "/" + r.pts).join(","), (j.leaders.goals[0] || {}).name, j.matches && j.matches.filter((m) => !m.done).slice(0, 2).map((m) => m.round + " " + m.home.name + "-" + m.away.name + " " + m.utc).join(" | "), Math.max(...j.matches.map((m) => m.round)), j.source],
  world: (j) => j.leagues.map((l) => l.league + ":" + l.matches.length + " " + (l.matches[0] ? l.matches[0].home.name + " " + l.matches[0].score : "")),
  team: (j) => [j.name, j.pos && JSON.stringify(j.pos), j.past.length, j.next.length, j.next[0] && j.next[0].comp + " " + j.next[0].home.name + "-" + j.next[0].away.name, j.squad.length, j.coach],
  europe: (j) => j.comps.map((c) => c.league + " rows:" + JSON.stringify(c.rows) + " ms:" + c.matches.length + " " + c.matches.slice(-2).map((m) => m.home.name + " " + m.score + " " + m.away.name).join(";")),
  nt: (j) => [j.coach, j.past.length, j.next.length, j.past.slice(-2).map((m) => m.comp + " " + m.home.name + " " + m.score + " " + m.away.name).join(";"), j.next.map((m) => m.comp + " " + m.home.name + "-" + m.away.name).join(";"), j.squad.map((g) => g.line + g.players.length).join(",")],
  abroad: (j) => j.players.map((p) => p.name + "@" + p.team.name + " " + (p.last && p.last.opp)).slice(0, 12),
  search: (j) => j.results.map((r) => r.type + ":" + r.name + ":" + r.id),
  player: (j) => [j.name, j.team.name, j.pos, j.season && JSON.stringify(j.season), j.recent.length, j.next && j.next.comp],
  match: (j) => [j.league, j.home.name, j.home.score, j.away.score, j.away.name, j.events.length, !!j.lineup, j.stats.length, j.venue],
};
const ps = ["il", "league?id=128", "league?id=9097", "world?d=20261205", "world?d=20261206", "team?id=7855", "team?id=9754", "team?id=300000000359", "team?id=8567", "europe", "nt", "abroad", "search?q=Arsenal", "player?id=400000376481", "match?id=200401879213"];
for (const p of ps) {
  try { const [s, j, ms] = await call(p); const k = p.split(/[?=]/)[0]; const f = sum[k === "league" ? "il" : k]; console.log("Z L", p, s, ms + "ms", JSON.stringify(s === 200 && f ? f(j) : j).slice(0, 900)); }
  catch (e) { console.log("Z L", p, "ERR", e.message); }
}
const w = await call("world?d=20261206"); const m = w[1].leagues.flatMap((l) => l.matches).find((x) => x.id > 2e11); if (m) { const r = await call("match?id=" + m.id); console.log("Z L match2", JSON.stringify(sum.match(r[1]))); }
const il = await call("il"); const im = il[1].matches.find((x) => x.done); if (im) { const r = await call("match?id=" + im.id); console.log("Z L ilmatch", JSON.stringify(sum.match(r[1]))); }
