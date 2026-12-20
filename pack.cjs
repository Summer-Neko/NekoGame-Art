// Usage: node pack.cjs <verified gacha-art directory> <release tag>
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const JSZip = require('jszip');
const rail = 'https://raw.githubusercontent.com/Mar-7th/StarRailRes/master/';
const assets = 'https://static.nanoka.cc/assets/';
const encore = 'https://api.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconRoleHead150/T_IconRoleHead150_';
const silverWiki = 'https://sp.csxylic.com/';
const games = ['zzz', 'genshin', 'starRail', 'wuWa', 'silver'];

// Only accept identifiers. Neither upstream data nor renderer messages supply arbitrary URLs.
function imageURL(game, id, kind, pile) {
    if (typeof id !== 'string' || !['avatar', 'portrait'].includes(kind)) return null;
    if (id.startsWith('w_')) {
        const key = id.slice(2);
        if (game === 'silver' && kind === 'portrait' && /^\d{8}$/.test(key))
            return silverWiki+'icons/Character/Bg/T_Icon_CharacterWeapon_BG_'+key+'.webp';
        if (kind !== 'avatar') return null;
        if (game === 'genshin' && /^UI_EquipIcon_\w{1,60}$/.test(key)) return assets+'gi/'+key+'.webp';
        if (game === 'zzz' && /^Weapon_\w{1,60}$/.test(key)) return assets+'zzz/'+key+'.webp';
        if (game === 'starRail' && /^\d{5,6}$/.test(key)) return rail+'icon/light_cone/'+key+'.png';
        if (game === 'wuWa' && /^_?\d{6,10}(?:_UI)?$/.test(key))
            return 'https://api.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconWeapon/T_IconWeapon'+key+'.webp';
        if (game === 'silver' && /^\d{8}$/.test(key))
            return silverWiki+'icons/Character/CharacterWeapon/T_Icon_CharacterWeapon_'+key+'.webp';
        return null;
    }
    const icon = kind === 'avatar';
    if (game === 'zzz' && /^\d{1,6}$/.test(id))
        return assets + 'zzz/IconRole' + (icon ? 'Crop' : '') + id + '.webp';
    // The player and mannequins have icons, but no wish splash artwork.
    if (game === 'genshin' && !icon && /^(?:Player|Mannequin)(?:Boy|Girl)$/.test(id)) return null;
    if (game === 'genshin' && /^[A-Za-z0-9_]{1,64}$/.test(id))
        return assets + 'gi/' + (icon ? 'UI_AvatarIcon_' : 'UI_Gacha_AvatarIcon_') + id + '.webp';
    if (game === 'silver' && /^\d{4,6}$/.test(id))
        return silverWiki + 'icons/Character/' + (icon ? 'CharacterHead/icon_character_head_' :
            'TransparentIllustration/T_TransparentIllustration_') + id + '.webp';
    if (game === 'wuWa' && !icon && typeof pile === 'string' && /^[A-Za-z0-9_]{1,64}$/.test(pile))
        return 'https://api.encore.moe/resource/Data/Game/Aki/UI/UIResources/Common/Image/IconRolePile/T_IconRole_Pile_' + pile + '.webp';
    if (game === 'wuWa' && icon && /^\d{1,6}(?:_UI)?$/.test(id))
        return (id.endsWith('_UI') ? encore.replaceAll('150', '256') : encore) + id + '.webp';
    if (game === 'starRail' && /^\d{4,6}$/.test(id))
        return rail + (icon ? 'icon/character/' : 'image/character_preview/') + id + '.png';
    return null;
}

function members(game,catalog) {
    const items = [];
    function add(id,kind) {
        const pile = catalog.portraits?.[id];
        const url = imageURL(game,id,kind,pile);
        if (!url) throw Error('Missing image URL for '+id);
        const suffix = kind === 'portrait' ? (game === 'wuWa' ? '-' + pile : game === 'genshin' ? '-v2' : '-v3')
            : game === 'zzz' && !id.startsWith('w_') ? '-crop' : '';
        items.push([[game,id,kind].join('-') + suffix + path.extname(url),url]);
    }
    for (const id of [...new Set(Object.values(catalog.items))].sort()) {
        add(id,'avatar');
        if (imageURL(game, id, 'portrait', catalog.portraits?.[id])) add(id, 'portrait');
    }
    for (const id of [...new Set(Object.values(catalog.weapons))].sort()) {
        add('w_'+id,'avatar');
        if (game === 'silver') add('w_'+id,'portrait');
    }
    return items;
}

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

async function pack(game,tag,read) {
    if (!games.includes(game) || !/^art-[0-9.]{1,24}$/.test(tag)) throw Error('Invalid release');
    const output = path.join(__dirname,'release',tag);
    fs.mkdirSync(output, { recursive: true });
    const file = path.join(__dirname,'data', game + '.json');
    const catalog = JSON.parse(fs.readFileSync(file));
    const zip = new JSZip();
    const entries = {};
    // Never enumerate the user's directory. Only accept exact public filenames.
    function add(name) {
        if (!/^[a-zA-Z0-9_-]+\.(png|webp)$/.test(name)) throw Error('Unsafe asset name');
        const bytes = read(name);
        if (!bytes || bytes.length > 6*1024*1024 || !(name.endsWith('.png')
            ? bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a'
            : bytes.toString('ascii',8,12)==='WEBP')) throw Error('Invalid image '+name);
        zip.file(name,bytes,{date:new Date('2020-01-01T00:00:00Z')});
        entries[name] = [bytes.length,sha(bytes)];
    }
    for (const [name] of members(game,catalog)) add(name);
    const archive = await zip.generateAsync({type:'nodebuffer', compression:'STORE'});
    if (archive.length >= 96 * 1024 ** 2) throw Error('Release too large');
    fs.writeFileSync(path.join(output,game+'.zip'),archive);
    catalog.pack = {tag, bytes: archive.length, sha256:sha(archive), entries};
    fs.writeFileSync(file, JSON.stringify(catalog,null,2)+'\n');
    console.log(game,Object.keys(entries).length,archive.length);
}

module.exports = {pack,members,games};
if (require.main === module) {
    const [source,tag]=process.argv.slice(2);
    (async()=>{for (const game of games) await pack(game,tag,name=>fs.readFileSync(path.join(source,name)));})();
}
