import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const owner = '404MigzNotFound'
const path = 'README.md'
const before = readFileSync(path, 'utf8')
const region = /<!-- activity -->[\s\S]*?<!-- \/activity -->/g
assert.equal(before.match(region)?.length, 1)
const repos = []
for (let page = 1; ; page++) {
  const response = await fetch(`https://api.github.com/users/${owner}/repos?type=owner&per_page=100&page=${page}`, {
    headers: {Authorization: 'Bearer ' + process.env.GH_TOKEN},
    signal: AbortSignal.timeout(15000)
  })
  if (!response.ok) throw Error('Public repository listing failed with ' + response.status)
  const batch = await response.json()
  repos.push(...batch.filter(r => r.visibility === 'public' && r.owner.login === owner && !r.fork && r.name !== owner))
  if (batch.length < 100) break
}
assert(repos.length > 0)
// Count public source repositories only. Re-run on changes to the
// showcase as well as on the weekly schedule.
const total = key => repos.reduce((sum, r) => sum + r[key], 0)
const summary = `[${repos.length} original public repositories](https://github.com/${owner}?tab=repositories&type=source) · ${total('stargazers_count')} stars · ${total('forks_count')} forks received`
writeFileSync(path, before.replace(region, '<!-- activity -->\n' + summary + '\n<!-- /activity -->'))
