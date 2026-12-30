// Starts Garden Studio against a throwaway copy of the repository so tests never touch real posts.
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'

const root = path.resolve('.studio-test')
fs.rmSync(root, {recursive: true, force: true})
for (const dir of ['src/posts', 'src/data', 'public']) {
  fs.cpSync(dir, path.join(root, dir), {recursive: true})
}
const git = (...args) => execFileSync('git', args, {cwd: root, stdio: 'pipe'})
git('init', '-q')
git('config', 'user.email', 'studio@test.local')
git('config', 'user.name', 'Studio Test')
git('add', '-A')
git('commit', '-qm', 'sandbox')

process.env.STUDIO_ROOT = root
process.env.STUDIO_PORT = '4312'
process.env.STUDIO_COMMIT = '1'
process.env.STUDIO_PUSH = '0'
delete process.env.STUDIO_PASSWORD

await import('../studio/server.mjs')
