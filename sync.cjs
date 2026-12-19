// Node 22+. Only names, asset identifiers and crop positions go into data/.
const fs = require('node:fs');
const path = require('node:path');
const { aliases, focus } = require('./overrides.json');
const root = 'https://raw.githubusercontent.com/';
const waves = root + 'WuwaMetric/WuwaMetric-Data/HEAD/';
const enka = root + 'EnkaNetwork/API-docs/master/store/';
const rail = root + 'Mar-7th/StarRailRes/master/index_new/';
const games = ['zzz','genshin','starRail','wuWa','silver'];
async function json(url) {
    for (let i = 0; ; i++) {
        try {
            const r = await fetch(url, {signal: AbortSignal.timeout(30000)});
            if (!r.ok) throw Error(r.status + ' ' + url);
            return await r.json();
        } catch (e) {
            if (i === 2) throw e;
            await new Promise(resolve => setTimeout(resolve, 1200 * (i+1)));
        }
    }
}
async function build(game) {
    const file = path.join(__dirname, 'data', game + '.json');
    const old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : {};
    const weapons = Object.create(null);
    const labels = {...old.labels};
    const items = Object.create(null), portraits = {...old.portraits};
    function add(id, names, group = items, chinese = true) {
        if (!id || !/^[A-Za-z0-9_]{1,64}$/.test(id)) return;
        const key = group === weapons ? 'w_' + id : id;
        if (chinese && typeof names[0] === 'string' && names[0].trim() && names[0].length < 81 && !/[<>{}]/.test(names[0])) labels[key] = names[0].trim();
        for (const name of names) {
            if (typeof name === 'string' && name.trim() && name.length < 81 && !/[<>{}]/.test(name)) group[name.trim()] = String(id);
        }
    }
    if (game === 'zzz' || game === 'genshin') {
        const base = enka + (game === 'zzz' ? 'zzz/' : 'gi/');
        const [entries, loc] = await Promise.all(['avatars','locs'].map(k=>json(base+k+'.json')));
        for (const row of Object.values(entries)) {
            const id = game === 'zzz' ? row.Image?.match(/\/IconRole(\d+)\.png$/)?.[1]
                : row.SideIconName?.match(/UI_AvatarIcon_Side_(\w+)\.png$/)?.[1];
            const key = game === 'zzz' ? row.Name : row.NameTextMapHash;
            add(id, ['zh-cn','zh-tw','en','ja'].map(lang => loc[lang]?.[key]));
        }
        for (const row of Object.values(await json(base+'weapons.json'))) {
            const z = game === 'zzz';
            if (row.Rarity < (z ? 2 : 3)) continue;
            const id = (z ? row.ImagePath : row.Icon)?.match(/\/(\w+)\.png$/)?.[1];
            const key = z ? row.ItemName : row.NameTextMapHash;
            add(id, ['zh-cn','zh-tw','en','ja','ko'].map(lang => loc[lang]?.[key]), weapons);
        }
    } else if (game === 'starRail') {
        for (const lang of ['cn','cht','en','jp']) {
            const entries = await json(rail + lang + '/characters.json');
            for (const row of Object.values(entries)) add(row.id, [row.name], items, lang === 'cn');
            const cones = await json(rail + lang + '/light_cones.json');
            for (const row of Object.values(cones)) add(row.id, [row.name], weapons, lang === 'cn');
        }
    } else if (game === 'wuWa') {
        const details = new Map();
        for (const lang of ['zh-cn','zh-tw','en-us','ja-jp']) {
            const catalog = await json(waves + lang + '/weapon/index.json');
            for (const w of catalog.weapons) {
                if (w.QualityId >= 3) add(w.Icon?.match(/T_IconWeapon(\w+)\.webp$/)?.[1], [w.Name], weapons, lang === 'zh-cn');
            }
            const {roleList} = await json(waves + lang + '/character/index.json');
            for (const row of roleList) {
                const id = row.RoleHeadIcon?.match(/T_IconRoleHead150_(\d+(?:_UI)?)\.webp$/)?.[1];
                add(id, [row.Name], items, lang === 'zh-cn');
                if (id && !portraits[id] && /^\d+$/.test(row.Id)) details.set(id, row.Id);
            }
        }
        const queue = [...details];
        await Promise.all(Array.from({length: 4}, async () => {
            while (queue.length) {
                const [id, role] = queue.shift();
                const row = await json(waves + 'zh-cn/character/' + role + '.json').catch(()=>null);
                const name = row?.FormationRoleCard?.match(/T_IconRole_Pile_(\w+)\.webp$/)?.[1];
                if (name) portraits[id] = name;
                else console.warn('No portrait', role);
            }
        }));
    } else {
        const {motives} = await json(root + 'mc-ctrl/SilverPalaceWiki/HEAD/WikiOutput/motives.json');
        for (const m of motives) add(m.IconPath?.match(/CharacterWeapon_(\d+)\.png$/)?.[1], ['zh','zhtw','en','ja','ko'].map(lang=>m.Name[lang]), weapons);
        const {characters} = await json(root + 'mc-ctrl/SilverPalaceWiki/HEAD/WikiOutput/characters.json');
        for (const row of characters) {
            if (row.id < 1000 || row.id > 9999) continue;
            for (const lang of ['zh','zhtw','en','ja']) {
                add(row.id, [row.names[lang], row.id > 1002 && row.title[lang],
                    row.name_with_job[lang]?.replace('{0}',row.names[lang])], items, lang === 'zh');
            }
        }
    }
    for (const [id, names] of Object.entries(aliases[game] || {})) add(id,names,items,false);
    const count = Object.keys(items).length;
    if (count < Math.max(20,Object.keys(old.items || {}).length * .85)) throw Error('Unexpected roster size ' + game);
    const sorted = o => Object.fromEntries(Object.keys(o).sort().map(k=>[k,o[k]]));
    const data = {labels: sorted(labels), weapons: sorted({...old.weapons,...weapons}), items: sorted({...old.items,...items}), portraits: sorted(portraits), focus: focus[game] || {}, pack: old.pack};
    fs.writeFileSync(file+'.tmp',JSON.stringify(data,null,2)+'\n');
    fs.renameSync(file+'.tmp',file);
    console.log(game,count,'names', new Set(Object.values(items)).size,'IDs',Object.keys(portraits).length,'portrait overrides');
}
Promise.all(games.map(build)).catch(error=>{console.error(error.message);process.exitCode=1});
