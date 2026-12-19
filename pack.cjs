// Usage: node pack.cjs <verified gacha-art directory> <release tag>
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const JSZip = require('jszip');
const [source, tag] = process.argv.slice(2);
if (!source || !/^art-[\d.]+$/.test(tag)) throw Error('Expected source and art-YYYY.MM.DD tag');
const output = path.join(__dirname, 'release', tag);
fs.mkdirSync(output, { recursive: true });
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

async function pack(game) {
    const file = path.join(__dirname,'data', game + '.json');
    const catalog = JSON.parse(fs.readFileSync(file));
    const zip = new JSZip();
    const entries = {};
    // Never enumerate the user's directory. Only accept exact public filenames.
    function add(name) {
        if (!/^[a-zA-Z0-9_-]+\.(png|webp)$/.test(name)) throw Error('Unsafe asset name');
        const bytes = fs.readFileSync(path.join(source,name));
        if (bytes.length > 6*1024*1024 || !(name.endsWith('.png')
            ? bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'
            : bytes.toString('ascii',8,12)==='WEBP')) throw Error('Invalid image '+name);
        zip.file(name,bytes,{date:new Date('2020-01-01T00:00:00Z')});
        entries[name] = [bytes.length,sha(bytes)];
    }
    const ext = game === 'starRail' ? '.png' : '.webp';
    const ids = [...new Set(Object.values(catalog.items))].sort();
    for (const id of ids) {
        add(game+'-'+id+'-avatar'+(game === 'zzz' ? '-crop' : '')+ext);
        if (game === 'genshin' && !/^(Player|Mannequin)(Girl|Boy)$/.test(id))
            add(game+'-'+id+'-portrait-v2.webp');
        if (game === 'wuWa' && catalog.portraits[id])
            add(game+'-'+id+'-portrait-'+catalog.portraits[id]+'.webp');
    }
    for (const id of [...new Set(Object.values(catalog.weapons))].sort()) add(game+'-w_'+id+'-avatar'+ext);
    const archive = await zip.generateAsync({type:'nodebuffer', compression:'STORE'});
    fs.writeFileSync(path.join(output,game+'.zip'),archive);
    catalog.pack = {tag, bytes: archive.length, sha256:sha(archive), entries};
    fs.writeFileSync(file, JSON.stringify(catalog,null,2)+'\n');
    console.log(game,Object.keys(entries).length,archive.length);
}
(async()=>{ for(const game of ['genshin','starRail','wuWa','zzz','silver']) await pack(game); })();
