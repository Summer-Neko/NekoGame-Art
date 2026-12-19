// Reuse verified members of the last public bundle. No access to player directories.
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const JSZip = require('jszip');
const {games, pack, members} = require('./pack.cjs');
const sha = b => createHash('sha256').update(b).digest('hex');

async function get(url, limit, release = false) {
    for (let n = 1; ; n++) {
        try {
            const r = await fetch(url, {redirect: release ? 'follow' : 'error', signal: AbortSignal.timeout(45000)});
            if (!r.ok || Number(r.headers.get('content-length')) > limit) throw Error('HTTP '+r.status);
            const chunks = [];
            let size = 0;
            for await (const chunk of r.body) {
                if ((size += chunk.length) > limit) throw Error('Asset too large');
                chunks.push(chunk);
            }
            return Buffer.concat(chunks);
        } catch (err) {
            if (n >= 3) throw err;
            await new Promise(r=>setTimeout(r,n*1500));
        }
    }
}

async function refresh(game, tag, force = false) {
    const catalog = JSON.parse(fs.readFileSync(path.join(__dirname,'data',game+'.json')));
    const previous = catalog.pack;
    const list = members(game,catalog);
    const old = previous?.entries || {};
    if (!force && list.length === Object.keys(old).length && list.every(([name])=>old[name])) {
        console.log(game,'no image changes');
        return;
    }
    let zip;
    if (previous && !force) {
        if (!/^art-[0-9.]+$/.test(previous.tag)) throw Error('Unexpected tag');
        const data = await get('https://github.com/Summer-Neko/NekoGame-Art/releases/download/'+previous.tag+'/'+game+'.zip',96*1024**2,true);
        if (data.length !== previous.bytes || sha(data) !== previous.sha256) throw Error('Previous release checksum mismatch');
        zip = await JSZip.loadAsync(data);
    }
    const images = new Map();
    const queue = list.slice();
    async function worker() {
        while (queue.length) {
            const [name, url] = queue.shift();
            const hit = zip && old[name];
            const bytes = hit ? await zip.file(name).async('nodebuffer') : await get(url,6*1024**2);
            if (hit && (bytes.length !== hit[0] || sha(bytes) !== hit[1])) throw Error('Bad member '+name);
            images.set(name,bytes);
        }
    }
    await Promise.all(Array.from({length:4},worker));
    await pack(game,tag,name=>images.get(name));
}

async function main() {
    const tag = process.argv[2];
    if (!/^art-[0-9.]{1,24}$/.test(tag)) throw Error('Expected release tag');
    const failures = [];
    for (const game of games) {
        try { await refresh(game, tag, process.argv[3] === '--force'); }
        catch (e) { failures.push(game); console.error(game, e.message); }
    }
    if (failures.length) {
        // Keep the previous pack on affected games, while still publishing working games.
        if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT,'incomplete=true\n');
        else process.exitCode = 1;
    }
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
