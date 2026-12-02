/* Smalley's Zombies - account server.
   Put this file in your GitHub repo as  api/acct.js  (a folder called api, with this file inside).
   Vercel runs it automatically. It needs an Upstash Redis database connected in Vercel -> Storage.
   Check it works by opening  https://YOUR-SITE/api/acct  in a browser. */
'use strict';
/* ===== SMALLEY'S ZOMBIES: ACCOUNT CATALOG (shared by the game and the account server) ===== */
const ACAT=(function(){
  const RAR={c:{n:'COMMON',col:'#b8c4cc',w:60},r:{n:'RARE',col:'#4aa8ff',w:27},e:{n:'EPIC',col:'#c06aff',w:10},l:{n:'LEGENDARY',col:'#ffb020',w:3},x:{n:'EXCLUSIVE',col:'#ff5a3a',w:0}};
  const PRICE={sk:{c:500,r:1000,e:2000,l:3500},nc:{c:100,r:200,e:400,l:800},fr:{c:200,r:400,e:800,l:1500}};
  // ---- the three OLD crates are parked: flip PRESENTS_ON to false to bring them back (the presents replace them for now) ----
  const PRESENTS_ON=true;
  const OLD_CRATE={nc:{n:'NAME COLOR CRATE',p:150,col:'#ffd84a'},fr:{n:'FRAME CRATE',p:300,col:'#4aa8ff'},sk:{n:'SKIN CRATE',p:750,col:'#ff7a2a'}};
  // presents hold everything (skins, name colors and frames together); the bigger the present, the rarer the stuff inside
  const PRESENT={
    ps:{n:'SMALL PRESENT',p:200,col:'#5cff9a',paper:'#2fa84a',ribbon:'#ffd24a',size:1,mix:{nc:42,fr:30,sk:28},rar:{c:66,r:27,e:7,l:0},old:'nc'},
    pm:{n:'MEDIUM PRESENT',p:500,col:'#58d7ff',paper:'#2a6ad8',ribbon:'#ffffff',size:2,mix:{nc:20,fr:28,sk:52},rar:{c:34,r:42,e:20,l:4},old:'fr'},
    pl:{n:'LARGE PRESENT',p:1200,col:'#ff4d6d',paper:'#c0202a',ribbon:'#ffd24a',size:3,mix:{nc:8,fr:18,sk:74},rar:{c:6,r:34,e:42,l:18},old:'sk'}};
  const CRATE=PRESENTS_ON?PRESENT:OLD_CRATE;
  const CKEYS=Object.keys(CRATE);
  const I={};
  const add=(t,id,n,r,o)=>{I[id]=Object.assign({id,t,n,r,shop:true,crate:true},o||{});};
  // ---- skins ----
  add('sk','def','Classic Survivor','c',{shop:false,crate:false,free:true});
  const D=[['Sheriff','r'],['Masked Outlaw','r'],['Poncho Rider','c'],['Prospector','c'],['Gambler','r'],['Banker','c'],['Sun Hat Drifter','c'],['Blue Bandit','c'],['Railroad Engineer','r'],['Undertaker','e'],['Saloon Star','e'],['Bounty Hunter','e'],['Gold Digger','r'],['Desert Raider','c'],['Dust Devil Punk','l']];
  D.forEach((d,i)=>add('sk','d'+(i+1),d[0],d[1],{set:'Desert',src:['az6',i],aura:d[1]==='l'?'fire':null}));
  add('sk','h1','Teal Track Jacket','c',{set:'Horizon High',src:['az0',6]});
  add('sk','h2','Varsity Captain','r',{set:'Horizon High',src:['az0',7]});
  const S=[['Hard Hat Hero','c'],['Lab Assistant','r'],['Hazmat Monitor','e'],['Cadet','c'],['Safety Officer','c'],['Night Welder','r'],['Field Scout','c'],['Shadow Ops','e']];
  S.forEach((d,i)=>add('sk','s'+(i+1),d[0],d[1],{set:'Second Floor',src:['az1',i]}));
  const M=[['DJ Neon','r'],['Arcade Ace','r'],['Toxic Punk','e'],['Mall Walker','c'],['Pop Star','r'],['Ultraviolet','e'],['Fire Starter','e'],['Ice Cool','c']];
  M.forEach((d,i)=>add('sk','m'+(i+1),d[0],d[1],{set:'Midnight Mall',src:['az4',i]}));
  add('sk','x1','Ghost Pilgrim','l',{set:'Crate Legends',shop:false,src:['own','x1'],aura:'ghost'});
  add('sk','x2','Golden Gunslinger','l',{set:'Crate Legends',shop:false,src:['own','x2'],aura:'gold'});
  add('sk','x3','Neon Nightmare','l',{set:'Crate Legends',shop:false,src:['own','x3'],aura:'neon'});
  // living legendaries: they react when you get a kill
  add('sk','x4','Seraph','l',{set:'Living Legends',shop:false,src:['own','x4'],aura:'wings',fx:'Wings flap and glow gold on every kill'});
  add('sk','x5','Phoenix Ascendant','l',{set:'Living Legends',shop:false,src:['own','x5'],aura:'phoenix',fx:'Flame wings flare and burst into embers on every kill'});
  add('sk','x6','Storm Caller','l',{set:'Living Legends',shop:false,src:['own','x6'],aura:'storm',fx:'Lightning arcs off you on every kill'});
  add('sk','x7','Void Reaper','l',{set:'Living Legends',shop:false,src:['own','x7'],aura:'void',fx:'Souls stream in and you glow purple, then fade, on every kill'});
  add('sk','x8','Crystal Monarch','l',{set:'Living Legends',shop:false,src:['own','x8'],aura:'prism',fx:'A rainbow shockwave rings out on every kill'});
  // account-only skin: the server hands it to the account with this exact name and takes it back if the name changes
  add('sk','mx1','Solar Eclipse','x',{set:'Exclusive',shop:false,crate:false,own:'maxmarcuuu',src:['own','mx1'],aura:'eclipse',fx:'A golden corona flares and sweeps out on every kill',excl:'Made only for the account maxmarcuuu'});
  const T=[['Scarecrow','e','leaf'],['Harvest Chef','e','leaf'],['Pilgrim Captain','l','gold'],['Pumpkin King','l','fire'],['Turkey Tom','l','feather']];
  T.forEach((d,i)=>add('sk','t'+(i+1),d[0],d[1],{set:'Harvest Pass',shop:false,crate:false,pass:true,src:['own','t'+(i+1)],aura:d[2]}));
  // ---- MINI SEASON: NAUGHTY OR NICE (pass-only, limited) ----
  const NSK=[['ng1','Gingerbread Guard','c','Nice List','aura0'],['ng2','Elf Recruit','r','Nice List',null],['ng3','Elf Sniper','e','Nice List','snow'],['ng4','Mrs. Kringle','e','Nice List','snow'],
             ['nk1','Soot Sneak','c','Naughty List',null],['nk2','Coal Bandit','r','Naughty List',null],['nk3','Ornament Bomber','e','Naughty List','fire'],['nk4','Icicle Assassin','e','Naughty List','snow']];
  NSK.forEach(d=>add('sk',d[0],d[1],d[2],{set:d[3],shop:false,crate:false,pass:true,mini:true,src:['own',d[0]],aura:d[4]==='aura0'?null:d[4]}));
  add('sk','ng5','Santa Claus','l',{set:'Nice List',shop:false,crate:false,pass:true,mini:true,src:['own','ng5'],aura:'santa',fx:'Gifts burst out and snow swirls on every kill'});
  add('sk','nk5','The Yule Beast','l',{set:'Naughty List',shop:false,crate:false,pass:true,mini:true,src:['own','nk5'],aura:'yule',fx:'Red eyes flare and claws slash the air on every kill'});
  const NNC=[['nn1','Candle Glow','c','#ffe9a0'],['nn2','Mint Frost','r','#a8ffe8'],['nn3','Frostwave','e','#bff0ff','frost'],['nn4','Christmas Spirit','l','#ff4a4a','xmas'],
             ['nx1','Soot','c','#a89c9c'],['nx2','Burnt Orange','r','#ff7a3a'],['nx3','Coal Ember','e','#ff5a1a','ember'],['nx4','Cursed Yule','l','#ff2a3a','cursed']];
  NNC.forEach(d=>add('nc',d[0],d[1],d[2],{col:d[3],fx:d[4]||null,shop:false,crate:false,pass:true,mini:true}));
  const NFR=[['nf1','Candy Stripe','c','repeating-linear-gradient(45deg,#e8202a 0 7px,#ffffff 7px 14px)',0],['nf2','Tinsel Wreath','e','conic-gradient(#1f9a3a,#e0202a,#ffd24a,#1f9a3a,#e0202a,#ffd24a,#1f9a3a)',1],['nf3','Northern Lights','l','conic-gradient(#3affc8,#4a8cff,#b04aff,#3affc8,#4aff7a,#4a8cff,#3affc8)',1],
             ['kf1','Iron Chains','c','repeating-linear-gradient(90deg,#3a3a42 0 6px,#8a8a96 6px 9px,#1a1a20 9px 14px)',0],['kf2','Hellfire Ring','e','conic-gradient(#ff2a0a,#ffb020,#2a0a04,#ff4a1a,#ffb020,#ff2a0a)',1],['kf3','Black Wreath','l','conic-gradient(#0a0a10,#c01020,#0a0a10,#1f6a2a,#0a0a10,#c01020,#0a0a10)',1]];
  NFR.forEach(d=>add('fr',d[0],d[1],d[2],{css:d[3],anim:!!d[4],shop:false,crate:false,pass:true,mini:true}));
  // ---- name colors ----
  add('nc','n0','Classic White','c',{shop:false,crate:false,free:true,col:'#ffffff'});
  [['Sunflower','c','#ffd84a'],['Pumpkin','c','#ff9a3c'],['Cranberry','c','#ff5a72'],['Sky','c','#6ac8ff'],['Mint','c','#7affc0'],
   ['Maple','r','#ff6a2a'],['Lavender','r','#c49bff'],['Forest','r','#4ad86a'],['Rose','r','#ff8ad8'],
   ['Candy Corn','e','#ffb020','candy'],['Ember','e','#ff5a1a','ember'],['Gold Shine','l','#ffd24a','gold'],['Rainbow','l','#ff4a4a','rainbow']]
   .forEach((d,i)=>add('nc','n'+(i+1),d[0],d[1],{col:d[2],fx:d[3]||null}));
  // ---- profile frames ----
  add('fr','f0','No Frame','c',{shop:false,crate:false,free:true,css:'#3a2a1a'});
  [['Wood','c','linear-gradient(135deg,#8a5a2a,#c08a4a,#6a4018)'],['Copper','c','linear-gradient(135deg,#b8642a,#f0a060,#8a4418)'],['Autumn Leaves','c','conic-gradient(#ff7a1a,#ffd84a,#c0392b,#ff9a3c,#8a3a0a,#ff7a1a)'],
   ['Silver','r','linear-gradient(135deg,#9aa4b0,#ffffff,#6a7480)'],['Pumpkin Patch','r','repeating-linear-gradient(90deg,#ff8a1c 0 8px,#d0600a 8px 12px)'],['Storm','r','conic-gradient(#6a2ad8,#c06aff,#3a0a7a,#a04aff,#6a2ad8)'],
   ['Gold','e','linear-gradient(135deg,#a87a0a,#ffe27a,#c9962a,#fff3b0)'],['Neon','e','conic-gradient(#ff3ad8,#2ad8ff,#6aff4a,#ffd633,#ff3ad8)'],
   ['Turkey Feathers','l','conic-gradient(#8a3a0a,#e0701c,#ffd84a,#c0392b,#5a2a0a,#e0b030,#8a3a0a)'],['Diamond','l','conic-gradient(#a8f0ff,#ffffff,#6ac8ff,#e8ffff,#4a8cff,#a8f0ff)']]
   .forEach((d,i)=>add('fr','f'+(i+1),d[0],d[1],{css:d[2],anim:d[1]==='l'||d[1]==='e'}));
  add('fr','f11','Champion','x',{shop:false,crate:false,css:'conic-gradient(#ffd24a,#ff5a3a,#ffd24a,#fff3b0,#ffd24a)',anim:true,excl:'Top 3 on the monthly Player V Player ladder'});
  // ================= CHRISTMAS 2026: 54 new skins, new name colors + frames, presents, and the two 50-tier passes =================
  // XSK rows: [id, name, rarity, set, hat, torso, accent, pants, hat color, aura, extra]  (the game builds the palettes from this table)
  const XSK=[
    // ---- presents: common ----
    ['xc1','Cocoa Kid','c','Christmas','beanie','#8a5a3a','#ffffff','#4a3220','#c0392b',null],
    ['xc2','Snowball Scout','c','Christmas','earmuffs','#5a8ad0','#ffffff','#2a3a5a','#ffffff',null],
    ['xc3','Cookie Baker','c','Christmas','tgchef','#f4eee0','#d03a3a','#5a3a22','#ffffff',null],
    ['xc4','Mitten Mike','c','Christmas','beanie','#c0392b','#2f8a3a','#2a2a3a','#2f8a3a',null],
    ['xc5','Candy Cane Cadet','c','Christmas','candyhat','#e8e8f0','#e0202a','#c0392b','#e0202a',null],
    ['xc6','Sweater Weather','c','Christmas','beanie','#2f8a3a','#e0202a','#3a3a4a','#e0202a',null],
    ['xc7','Carol Singer','c','Christmas','derby','#6a2a8a','#ffd24a','#2a2030','#2a1a3a',null],
    ['xc8','Wrapping Paper','c','Christmas','bauble','#ffd24a','#e0202a','#1f8a3a','#e0202a',null],
    ['xc9','Sled Racer','c','Christmas','goggles','#ff7a2a','#ffffff','#2a3a5a','#222222',null,{lens:'#7ae0ff'}],
    ['xc10','Frosty Fan','c','Christmas','snowman','#eef4ff','#2a2a3a','#8ab0d8','#1a1a22',null],
    ['xc11','Tinsel Tom','c','Christmas','mohawk','#c8d0d8','#ff3ad8','#3a4a5a','#c8d0d8',null],
    ['xc12','Fireplace Guard','c','Christmas','hardhat','#8a2a1a','#ffb020','#2a1a14','#d8402a',null],
    // ---- presents: rare ----
    ['xr1','Reindeer Rancher','r','Christmas','antlers','#8a5a2a','#e0202a','#3a2a1a','#6a4018',null],
    ['xr2','Nutcracker Sentry','r','Christmas','nutcracker','#c0202a','#ffd24a','#f4f4f4','#c0202a',null],
    ['xr3','Wreath Warden','r','Christmas','wreath','#1f6a2a','#e0202a','#3a2a1a','#1f8a3a',null],
    ['xr4','Snow Ranger','r','Christmas','army','#dfe8f0','#2a5a9a','#5a6a80','#e8eef4',null],
    ['xr5','Ice Skater','r','Christmas','earmuffs','#7ac8ff','#ffffff','#2a3a7a','#2a3a7a',null],
    ['xr6','Sleigh Mechanic','r','Christmas','goggles','#d8402a','#ffd24a','#3a3a44','#222222',null,{lens:'#ffb020'}],
    ['xr7','Poinsettia','r','Christmas','bun','#d8302a','#2f8a3a','#3a2a1a','#e0202a',null,{hair:'#3a1a14'}],
    ['xr8','Toy Soldier','r','Christmas','nutcracker','#2a4aa8','#ffd24a','#c0202a','#2a4aa8',null],
    ['xr9','Cocoa Baron','r','Christmas','tophat','#5a3220','#ffd24a','#2a1810','#3a2014',null],
    ['xr10','Glitter Elf','r','Christmas','elfcap','#c04ad8','#ffd24a','#2a2a5a','#c04ad8',null],
    // ---- presents: epic ----
    ['xe1','Frost Mage','e','Christmas','icecrown','#3a6ad8','#bff0ff','#1a2a6a','#3a6ad8','snow'],
    ['xe2','Ember Elf','e','Christmas','elfcap','#e0501a','#ffd24a','#4a1a0a','#c0300a','fire'],
    ['xe3','Gingerbread General','e','Christmas','nutcracker','#a86a2a','#ffffff','#6a3a14','#a86a2a','gold'],
    ['xe4','Twelve Drummers','e','Christmas','nutcracker','#1a3a8a','#ffd24a','#f4f4f4','#1a3a8a','gold'],
    ['xe5','Glacier Knight','e','Christmas','hood','#8ad0ff','#ffffff','#2a4a7a','#4a8ad0','snow',{lens:'#e8ffff'}],
    ['xe6','Star Chaser','e','Christmas','starcrown','#1a1a5a','#ffd24a','#10103a','#ffd24a','gold'],
    ['xe7','Mistletoe Menace','e','Christmas','wreath','#2a6a3a','#e0202a','#1a3a22','#2f8a3a','leaf'],
    ['xe8','Jingle Bell Rocker','e','Christmas','mohawk','#2a2a2a','#e0202a','#14141a','#e0202a','neon'],
    // ---- presents: legendary ----
    ['xl1','Snow Queen','l','Christmas','icecrown','#e8f8ff','#7ae8ff','#9ad8f0','#c8f0ff','snow',{fx:'Frost swirls around you'}],
    ['xl2','Ghost of Christmas Past','l','Christmas','tgpilgrim','#c8d8e8','#ffffff','#8a9ab0','#dfe8f0','ghost',{fx:'A ghostly glow follows you'}],
    ['xl3','Sugar Plum Fairy','l','Christmas','starcrown','#ff9ad8','#ffffff','#c04ab0','#ffb0e8','neon',{fx:'Pink and teal rings pulse around you'}],
    ['xl4','Midnight Nutcracker','l','Christmas','nutcracker','#10142a','#ffd24a','#0a0c1a','#10142a','gold',{fx:'Golden sparks orbit you'}],
    // ---- SANTA PASS (Nice list) ----
    ['sn1','Workshop Apprentice','c','Santa Pass','elfcap','#2aa84a','#ffd24a','#7a1a1a','#2aa84a',null,{pass:'nice'}],
    ['sn2','Snowfall Scout','c','Santa Pass','earmuffs','#bcd8f0','#e0202a','#2a4a7a','#e0202a',null,{pass:'nice'}],
    ['sn3','Toy Tinkerer','r','Santa Pass','goggles','#e0202a','#ffd24a','#2a3a2a','#222222',null,{pass:'nice',lens:'#9af4ff'}],
    ['sn4','Sleigh Pilot','r','Santa Pass','goggles','#8a5a2a','#ffffff','#3a2a1a','#3a2a1a',null,{pass:'nice',lens:'#ffe27a'}],
    ['sn5','Reindeer Rider','e','Santa Pass','antlers','#a86a3a','#e0202a','#4a2a14','#8a5a2a','snow',{pass:'nice'}],
    ['sn6','Candy Commander','e','Santa Pass','candyhat','#ffffff','#e0202a','#2f8a3a','#e0202a','fire',{pass:'nice'}],
    ['sn7','Head Elf','e','Santa Pass','elfcap','#d8302a','#ffd24a','#2a7a3a','#d8302a','gold',{pass:'nice'}],
    ['sn8','Frost Guardian','l','Santa Pass','icecrown','#9ad8ff','#ffffff','#2a5a9a','#9ad8ff','snow',{pass:'nice',fx:'Snow spirals around you'}],
    ['sn9','Christmas Spirit','l','Santa Pass','starcrown','#e02a2a','#ffd24a','#1f8a3a','#ffd24a','santa',{pass:'nice',fx:'Gifts burst out and snow swirls on every kill'}],
    ['sn10','Winter Sovereign','l','Santa Pass','winterking','#f4f8ff','#ffd24a','#c0202a','#e8f4ff','aurora',{pass:'nice',fx:'Northern lights ribbon around you, and a gift-wrapped aurora blast bursts out on every kill'}],
    // ---- KRAMPUS PASS (Naughty list) ----
    ['kr1','Soot Imp','c','Krampus Pass','beanie','#3a3a44','#ff3a2a','#15151a','#2a2a30',null,{pass:'naughty'}],
    ['kr2','Coal Collector','c','Krampus Pass','hardhat','#2a2a30','#ffb020','#101014','#1a1a1e',null,{pass:'naughty'}],
    ['kr3','Chain Gang','r','Krampus Pass','beanie','#5a5a66','#c01020','#1a1a22','#3a3a44',null,{pass:'naughty'}],
    ['kr4','Switch Bearer','r','Krampus Pass','outlaw','#4a1a1a','#ff6a4a','#1a0a0a','#2a1010',null,{pass:'naughty',mask:'#c01020'}],
    ['kr5','Frostbite Fiend','e','Krampus Pass','horns','#2a4a7a','#bff0ff','#10203a','#3a6aa8','snow',{pass:'naughty'}],
    ['kr6','Cinder Witch','e','Krampus Pass','hood','#3a1a4a','#ff7a1a','#14081c','#2a1030','fire',{pass:'naughty',lens:'#ff7a1a'}],
    ['kr7','Sleigh Thief','e','Krampus Pass','tophat','#2a2a32','#e0202a','#0c0c10','#1a1a1e','fire',{pass:'naughty'}],
    ['kr8','Hellhound Herder','l','Krampus Pass','horns','#5a1010','#ffb020','#1a0606','#8a1a0a','fire',{pass:'naughty',fx:'Embers rise off you'}],
    ['kr9','Yule Demon','l','Krampus Pass','krampus','#3a0a0a','#ff2a2a','#120404','#5a0e0e','yule',{pass:'naughty',fx:'Red eyes flare and claws slash the air on every kill'}],
    ['kr10','Krampus, Lord of Yule','l','Krampus Pass','krampuslord','#120408','#ff3a1a','#0a0204','#2a0a0e','hellyule',{pass:'naughty',fx:'Hellfire chains orbit you, and a chain-and-ember blast explodes out on every kill'}]
  ];
  XSK.forEach(d=>{const o=d[10]||{};add('sk',d[0],d[1],d[2],{set:d[3],shop:false,crate:!o.pass,pass:!!o.pass,path:o.pass||null,src:['own',d[0]],aura:d[9]||null,fx:o.fx||undefined});});
  // new name colors: present-only ones first, then the two pass ones (fx keys are drawn by ncCol and the .nc-* css)
  [['xn1','Cocoa','c','#c8905a'],['xn2','Pine','c','#4ad86a'],['xn3','Cranberry Sauce','c','#e0405a'],['xn4','Snowdrift','r','#eaf6ff'],['xn5','Gift Ribbon','r','#ff4a8a'],
   ['xn6','Jingle Gold','e','#ffd24a','gold'],['xn7','Candy Cane','e','#ff4a4a','candycane'],['xn8','Northern Star','l','#9affd8','aurora']]
   .forEach(d=>add('nc',d[0],d[1],d[2],{col:d[3],fx:d[4]||null,shop:false,crate:true,set:'Christmas'}));
  add('nc','nn5','Aurora Glow','l',{col:'#9affd8',fx:'aurora',shop:false,crate:false,pass:true,path:'nice'});
  add('nc','nx5','Brimstone','l',{col:'#ff5a1a',fx:'brim',shop:false,crate:false,pass:true,path:'naughty'});
  // new frames
  [['xf1','Holly Border','c','repeating-linear-gradient(90deg,#1f8a3a 0 8px,#e0202a 8px 12px,#1f8a3a 12px 20px)',0],['xf2','Snowflake','c','conic-gradient(#eaf6ff,#9ad8ff,#ffffff,#bcd8f0,#eaf6ff)',0],
   ['xf3','Gingerbread Trim','r','repeating-linear-gradient(45deg,#a86a2a 0 6px,#ffffff 6px 9px,#7a4a1a 9px 15px)',0],['xf4','Peppermint Swirl','r','repeating-conic-gradient(#e0202a 0 15deg,#ffffff 15deg 30deg)',1],
   ['xf5','Gold Garland','e','conic-gradient(#ffd24a,#1f8a3a,#ffe27a,#e0202a,#ffd24a,#1f8a3a,#ffd24a)',1],['xf6','Aurora Borealis','l','conic-gradient(#3affc8,#4a8cff,#b04aff,#ff4ad8,#3affc8,#4aff7a,#3affc8)',1]]
   .forEach(d=>add('fr',d[0],d[1],d[2],{css:d[3],anim:!!d[4],shop:false,crate:true,set:'Christmas'}));
  add('fr','nf4','Starlight Garland','e',{css:'conic-gradient(#ffe27a,#9ad8ff,#ffffff,#ffd24a,#ffe27a,#bff0ff,#ffe27a)',anim:true,shop:false,crate:false,pass:true,path:'nice'});
  add('fr','kf4','Ember Chains','e',{css:'conic-gradient(#ff3a0a,#2a0a04,#ffb020,#3a3a42,#ff3a0a,#8a8a96,#ff3a0a)',anim:true,shop:false,crate:false,pass:true,path:'naughty'});
  // ---- account levels: the 15 desert skins unlock one by one ----
  const LEVEL_SKINS=['d3','d4','d6','d7','d8','d14','d1','d2','d5','d9','d13','d10','d11','d12','d15'];
  const xpTotal=L=>{L=Math.max(1,L|0);let t=0;for(let k=1;k<L;k++)t+=300+100*k+2*k*k;return t;};   // total XP needed to reach level L - every level costs more than the last
  const LEVEL_LEGENDS={20:'x4',35:'x5',50:'x6',70:'x7',90:'x8'};
  const levelReward=L=>{const r=[{c:L<=16?100:150}];if(L>=2&&L<=16)r.push({it:LEVEL_SKINS[L-2]});if(LEVEL_LEGENDS[L])r.push({it:LEVEL_LEGENDS[L]});if(L%5===0)r.push({cr:CKEYS[((L/5)-1)%3]});return r;};
  // ---- the season pass (update SEASON to start a new season) ----
  const SEASON={id:'s1',n:'HARVEST HAVOC',sub:'Season 1  -  Thanksgiving',start:'2026-11-20',end:'2026-12-01',xpPer:1000,tiers:[
    [{c:500}],[{it:'n1'}],[{c:150}],[{it:'m4'}],[{cr:'nc'}],[{it:'f1'}],[{c:200}],[{it:'n6'}],[{it:'s4'}],[{it:'t1'},{cr:'fr'}],
    [{c:200}],[{it:'f3'}],[{it:'s5'}],[{it:'n2'}],[{cr:'sk'}],[{c:250}],[{it:'f2'}],[{it:'h1'}],[{it:'n3'}],[{it:'t2'},{cr:'nc'}],
    [{c:250}],[{it:'f5'}],[{it:'m2'}],[{it:'n7'}],[{cr:'sk'}],[{c:300}],[{it:'f4'}],[{it:'s6'}],[{it:'n10'}],[{it:'t3'},{cr:'fr'}],
    [{c:300}],[{it:'f6'}],[{it:'s2'}],[{it:'n9'}],[{cr:'sk'}],[{c:350}],[{it:'f7'}],[{it:'m6'}],[{it:'n11'}],[{it:'t4'},{cr:'sk'}],
    [{c:400}],[{it:'f8'}],[{it:'m7'}],[{it:'n12'}],[{cr:'sk'}],[{c:500}],[{it:'f9'}],[{it:'s8'}],[{c:1000}],[{it:'t5'},{cr:'sk'}]]};
  // ---- the mini season: pick a path on first open, 15 tiers each. Dates are midnight Pacific (08:00 UTC). ----
  const NICE=[[{c:300}],[{it:'nn1'}],[{it:'nf1'}],[{it:'ng1'}],[{cr:'nc'},{c:150}],[{it:'nn2'}],[{it:'ng2'}],[{c:400}],[{it:'nf2'}],[{it:'ng3'},{cr:'fr'}],[{it:'nn3'}],[{it:'ng4'}],[{c:600},{cr:'sk'}],[{it:'nf3'}],[{it:'ng5'},{it:'nn4'}]];
  const NAUGHTY=[[{c:300}],[{it:'nx1'}],[{it:'kf1'}],[{it:'nk1'}],[{cr:'nc'},{c:150}],[{it:'nx2'}],[{it:'nk2'}],[{c:400}],[{it:'kf2'}],[{it:'nk3'},{cr:'fr'}],[{it:'nx3'}],[{it:'nk4'}],[{c:600},{cr:'sk'}],[{it:'kf3'}],[{it:'nk5'},{it:'nx4'}]];
  const MINI={id:'m1',n:'NAUGHTY OR NICE',sub:'Mini Season  -  3 days only',start:'2026-12-01',end:'2026-12-04',xpPer:350,paths:true,tiersBy:{nice:NICE,naughty:NAUGHTY},tiers:NICE,
    labels:{nice:['Warm Welcome','Candle Glow','Candy Stripe','Cookie Patrol','Stocking Stuffers','Mint Frost','Elf Recruit','Cocoa Break','Tinsel Wreath','Sniper Nest','Snowglobe','Mrs. Kringle','Sleigh Fund','Northern Lights','SANTA CLAUS!'],
            naughty:['Sneaky Start','Soot Stain','Iron Chains','Soot Sneak','Stolen Stockings','Burnt Orange','Coal Bandit','Ransom Cash','Hellfire Ring','Ornament Bomber','Cursed Cocoa','Icicle Assassin','Stolen Sleigh Cash','Black Wreath','THE YULE BEAST!']}};
  // ---- the NAUGHTY OR NICE mini season is parked for later: flip MINI_ON to true to bring it back (its items are still in the catalog) ----
  const MINI_ON=false;
  // ---- the current pass: a short, random 10-tier pass ----
  const SPRINT={id:'s2',n:'SNOWDAY SPRINT',sub:'Short Pass  -  10 tiers  -  until Dec 3',start:'2026-12-01',end:'2026-12-04',xpPer:300,tiers:[
    [{c:200}],[{it:'n4'}],[{cr:'nc'}],[{c:250}],[{it:'f2'}],[{it:'s7'}],[{cr:'fr'}],[{c:300}],[{it:'n6'}],[{it:'m5'},{cr:'sk'},{c:500}]]};
  // ---- CHRISTMAS CLASH: the 50-tier pass. Pick SANTA (nice) or KRAMPUS (naughty) on first open; each side has its own 50 tiers. Dates are midnight Pacific (08:00 UTC). ----
  const XMAS_ON=true;
  const tk=s=>s.split('+').map(x=>/^c\d+$/.test(x)?{c:+x.slice(1)}:(x==='ps'||x==='pm'||x==='pl')?{cr:x}:{it:x});
  const XNICE=['c300','ps','nn1','sn1','ps','nf1','c250','ng1','sn2','pm','c300','nn2','ps','sn3','nf2','c350','ps','ng2','sn4','pm+c200','nn3','ps','c400','sn5','pl','ng3','ps','c450','sn6','pm','nf3','ps','c500','sn7','pm','ng4','ps','c600','sn8','pl+nn4','ps','c700','nf4','sn9','pl','ng5','pm','c800','nn5+ps','sn10+pl+c1500'].map(tk);
  const XNAUGHTY=['c300','ps','nx1','kr1','ps','kf1','c250','nk1','kr2','pm','c300','nx2','ps','kr3','kf2','c350','ps','nk2','kr4','pm+c200','nx3','ps','c400','kr5','pl','nk3','ps','c450','kr6','pm','kf3','ps','c500','kr7','pm','nk4','ps','c600','kr8','pl+nx4','ps','c700','kf4','kr9','pl','nk5','pm','c800','nx5+ps','kr10+pl+c1500'].map(tk);
  const XMAS={id:'s3',n:'CHRISTMAS CLASH',sub:'Santa or Krampus  -  50 tiers each  -  until New Year',start:'2026-12-01',end:'2027-01-02',xpPer:1100,paths:true,tiersBy:{nice:XNICE,naughty:XNAUGHTY},tiers:XNICE,labels:{nice:[],naughty:[]}};
  const miniStart=()=>MINI_ON?Date.parse(MINI.start+'T08:00:00Z'):Infinity;
  const curSeason=t=>XMAS_ON?XMAS:(MINI_ON&&(t||Date.now())>=miniStart()?MINI:SPRINT);
  // ---- opening a crate / present: pick the item (the server uses Math.random, the opening reel in the game uses the same function) ----
  const wpick=(o,rnd)=>{let tot=0;for(const k in o)tot+=o[k];let r=rnd()*tot;for(const k in o){r-=o[k];if(r<0)return k;}return Object.keys(o)[0];};
  const roll=(k,rnd)=>{
    const C=CRATE[k];if(!C)return null;rnd=rnd||Math.random;
    if(!C.mix){const pool=Object.values(I).filter(i=>i.t===k&&i.crate);const rr=rnd()*100;let acc=0,rar='c';for(const q of ['l','e','r','c']){acc+=RAR[q].w;if(rr<acc){rar=q;break;}}let ch=pool.filter(i=>i.r===rar);if(!ch.length)ch=pool;return ch[Math.floor(rnd()*ch.length)].id;}
    const t=wpick(C.mix,rnd);let rar=wpick(C.rar,rnd);const pool=Object.values(I).filter(i=>i.t===t&&i.crate);
    const ord=['l','e','r','c'];let ch=[];for(let q=ord.indexOf(rar);q<ord.length&&!ch.length;q++)ch=pool.filter(i=>i.r===ord[q]);if(!ch.length)ch=pool;
    return ch[Math.floor(rnd()*ch.length)].id;
  };
  // ---- quests ----
  const Q={
    // daily: one zombie quest, one Gun Game quest, one general quest every day
    dz:[{id:'dz1',n:'Get 15 zombie kills',k:'zk',g:15},{id:'dz2',n:'Get 40 zombie kills',k:'zk',g:40},{id:'dz3',n:'Survive 5 rounds',k:'rs',g:5},{id:'dz4',n:'Survive 10 rounds',k:'rs',g:10}],
    dg:[{id:'dg1',n:'Win a Player V Player round',k:'ggr',g:1},{id:'dg2',n:'Get 5 Player V Player kills',k:'ggk',g:5},{id:'dg3',n:'Grab a heal pack after a kill',k:'ggh',g:1},{id:'dg4',n:'Make the final 3 in Player V Player twice',k:'ggt3',g:2}],
    dx:[{id:'dx1',n:'Finish 2 games',k:'gc',g:2},{id:'dx2',n:'Play for 15 minutes',k:'tp',g:900,time:1},{id:'dx3',n:'Deal 2,000 damage',k:'dmg',g:2000}],
    w:[{id:'w1',n:'Finish games on 3 different maps',k:'gcm',g:3,set:1},{id:'w2',n:'Get 300 zombie kills',k:'zk',g:300},{id:'w3',n:'Win 3 Player V Player matches',k:'ggm',g:3},{id:'w4',n:'Survive 40 rounds',k:'rs',g:40},{id:'w5',n:'Get 30 Player V Player kills',k:'ggk',g:30}],
    m:[{id:'mq1',n:'Horizon High: reach round 10',k:'br.0',g:10,map:0},{id:'mq2',n:'Horizon High: escape up the stairs',k:'mw.0',g:1,map:0},{id:'mq3',n:'The Second Floor: reach round 10',k:'br.1',g:10,map:1},
       {id:'mq4',n:"Gobbler's Hollow: beat the Gobbler",k:'mw.3',g:1,map:3},{id:'mq5',n:'Midnight Mall: survive all 20 rounds',k:'mw.4',g:1,map:4},
       {id:'mq6',n:'Western Arizona City: reach round 10',k:'br.5',g:10,map:5},{id:'mq7',n:'Western Arizona City: reach round 20',k:'br.5',g:20,map:5},{id:'mq8',n:'Player V Player: win a match',k:'ggm',g:1,map:6}],
    g:[{id:'gq1',n:'Win a round with a melee weapon',k:'ggml',g:1},{id:'gq2',n:'Survive the storm to the last 3',k:'ggt3',g:1},{id:'gq3',n:'Get a barrel kill',k:'ggbk',g:1},{id:'gq4',n:'Grab 5 heal packs',k:'ggh',g:5},
       {id:'gq5',n:'Get 25 Player V Player kills',k:'ggk',g:25},{id:'gq6',n:'Win 10 Player V Player rounds',k:'ggr',g:10},{id:'gq7',n:'Win 5 Player V Player matches',k:'ggm',g:5},{id:'gq8',n:'Win 3 matches in a row',k:'ggbs',g:3}]
  };
  const QR={d:[{x:250},{c:75}],w:[{x:1200},{c:300}],m:[{x:1000},{c:400}],g:[{x:600},{c:200}]};
  const XP={zk:5,rs:40,gc:100,mw:500,ggk:30,ggr:80,ggm:300,ggl:60,ggt3:20};
  const CO={rs:5,gc:25,mw:250,ggr:20,ggm:100};
  const LADDER={pts:{ggk:1,ggr:3,ggm:10},prize:[{c:3000,it:'f11'},{c:2000,it:'f11'},{c:1500,it:'f11'},{c:750},{c:750},{c:750},{c:750},{c:750},{c:750},{c:750}]};
  const MAPN=['Horizon High','The Second Floor','The Final Lesson',"Gobbler's Hollow",'Midnight Mall','Western Arizona City','Player V Player'];
  // ---- double XP event: every XP gain is multiplied while it is on (the server applies it, the menu shows it) ----
  const BOOST={mult:2,end:'2026-12-01T08:00:00Z',title:'DOUBLE XP!'};
  const boostOn=t=>(t||Date.now())<Date.parse(BOOST.end);
  const boostMul=t=>boostOn(t)?BOOST.mult:1;
  return {BOOST,boostOn,boostMul,RAR,PRICE,CRATE,CKEYS,PRESENTS_ON,OLD_CRATE,roll,XSK,XMAS_ON,XMAS,I,LEVEL_SKINS,LEVEL_LEGENDS,xpTotal,levelReward,get SEASON(){return curSeason();},SEASONS:{harvest:SEASON,mini:MINI,sprint:SPRINT},MINI_ON,curSeason,miniStart,Q,QR,XP,CO,LADDER,MAPN};
})();

/* ===== the account server (one Vercel function, no packages needed) ===== */
const crypto=require('crypto');
const SRV_V='1.0';
const SESS_TTL=60*60*24*45;               // logins last 45 days (refreshed every visit)
const DAY=86400000,PT=8*3600000;           // days and weeks roll over at midnight Pacific time
const BAD=['fuck','shit','bitch','cunt','dick','pussy','nigg','fag','rape','nazi','porn','sex','cock','whore','slut','penis','vagin','hitler','kkk','retard'];

function U(msg,code){const e=new Error(msg);e.user=1;e.code=code||400;return e;}
function envDB(){
  const e=process.env;
  const keys=Object.keys(e).filter(k=>/(_REST_API_URL|_REDIS_REST_URL)$/.test(k)&&e[k]).sort((a,b)=>(/^KV_/.test(a)?-1:0)-(/^KV_/.test(b)?-1:0));
  for(const k of keys){const tk=k.replace(/URL$/,'TOKEN');if(e[tk])return {url:String(e[k]).replace(/\/+$/,''),tok:e[tk],un:k};}
  return null;
}
async function R(db,cmd){
  const r=await fetch(db.url,{method:'POST',headers:{Authorization:'Bearer '+db.tok,'Content-Type':'application/json'},body:JSON.stringify(cmd)});
  let j;try{j=await r.json();}catch(e){throw new Error('database gave a bad answer ('+r.status+')');}
  if(j&&j.error)throw new Error('database: '+j.error);
  return j?j.result:null;
}
async function RP(db,cmds){
  if(!cmds.length)return [];
  const r=await fetch(db.url+'/pipeline',{method:'POST',headers:{Authorization:'Bearer '+db.tok,'Content-Type':'application/json'},body:JSON.stringify(cmds)});
  let j;try{j=await r.json();}catch(e){throw new Error('database gave a bad answer ('+r.status+')');}
  if(!Array.isArray(j))throw new Error('database: '+((j&&j.error)||'bad pipeline answer'));
  return j.map(x=>{if(x&&x.error)throw new Error('database: '+x.error);return x?x.result:null;});
}
async function readBody(req){
  if(req.body&&typeof req.body==='object'&&!Buffer.isBuffer(req.body))return req.body;
  if(typeof req.body==='string'){try{return JSON.parse(req.body||'{}');}catch(e){return {};}}
  if(Buffer.isBuffer(req.body)){try{return JSON.parse(req.body.toString('utf8')||'{}');}catch(e){return {};}}
  return await new Promise(res=>{let s='';req.on('data',c=>{s+=c;if(s.length>200000)s='';});req.on('end',()=>{try{res(JSON.parse(s||'{}'));}catch(e){res({});}});req.on('error',()=>res({}));});
}
function qs(req){if(req.query)return req.query;const o={};const i=(req.url||'').indexOf('?');if(i>=0)for(const kv of req.url.slice(i+1).split('&')){const [k,v]=kv.split('=');o[decodeURIComponent(k)]=decodeURIComponent(v||'');}return o;}
const ln=n=>String(n||'').toLowerCase();
function cleanUser(n){
  n=String(n||'').trim();
  if(!/^[A-Za-z0-9_]{3,11}$/.test(n))throw U('Usernames are 3 to 11 letters, numbers or _ (no spaces).');
  const l=n.toLowerCase().replace(/_/g,'');if(BAD.some(b=>l.includes(b)))throw U('Please pick a different username.');
  return n;
}
function cleanPass(p){p=String(p||'');if(p.length<4)throw U('Passwords need at least 4 characters.');if(p.length>64)throw U('That password is too long.');return p;}
const hashPw=(pw,salt)=>crypto.scryptSync(String(pw),String(salt),32).toString('hex');
const same=(a,b)=>{try{const x=Buffer.from(String(a),'hex'),y=Buffer.from(String(b),'hex');return x.length===y.length&&x.length>0&&crypto.timingSafeEqual(x,y);}catch(e){return false;}};
function recCode(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';const b=crypto.randomBytes(12);for(let i=0;i<12;i++)s+=A[b[i]%A.length];return s.slice(0,4)+'-'+s.slice(4,8)+'-'+s.slice(8);}
const normRC=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
const dayKey=(t)=>Math.floor(((t||Date.now())-PT)/DAY);
const weekKey=(t)=>Math.floor((dayKey(t)+3)/7);
function monthKey(t,back){const d=new Date((t||Date.now())-PT);let y=d.getUTCFullYear(),m=d.getUTCMonth()-(back||0);while(m<0){m+=12;y--;}return y+'-'+String(m+1).padStart(2,'0');}
function seed(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return ()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return ((h>>>0)%100000)/100000;};}
function ip(req){return String((req.headers&&(req.headers['x-forwarded-for']||req.headers['x-real-ip']))||'?').split(',')[0].trim().slice(0,60);}
async function limit(db,key,max,sec){const r=await RP(db,[['SET','rl:'+key,'0','EX',sec,'NX'],['INCR','rl:'+key]]);return (r[1]|0)>max;}

/* ---------- profiles ---------- */
function newUser(n,pw,rc){
  const ps=crypto.randomBytes(12).toString('hex'),rs=crypto.randomBytes(12).toString('hex');
  return fix({v:1,n,ph:hashPw(pw,ps),ps,rh:hashPw(normRC(rc),rs),rs,c:Date.now()});
}
function fix(u){
  u.v=1;u.xp=u.xp|0;u.lv=Math.max(1,u.lv|0);u.co=u.co|0;u.st=u.st||{};
  for(const k of ['gcm','mw','br','gp'])u.st[k]=u.st[k]||{};
  u.inv=u.inv||{};u.inv.sk=u.inv.sk||['def'];u.inv.nc=u.inv.nc||['n0'];u.inv.fr=u.inv.fr||['f0'];u.inv.cr=Object.assign({nc:0,fr:0,sk:0,ps:0,pm:0,pl:0},u.inv.cr||{});
  // the presents replaced the three crates: any crates a player still had turn into presents (name color -> small, frame -> medium, skin -> large)
  if(ACAT.PRESENTS_ON){const c=u.inv.cr;for(const [o,nk] of [['nc','ps'],['fr','pm'],['sk','pl']]){if(c[o]>0){c[nk]=(c[nk]|0)+c[o];c[o]=0;}}}
  u.eq=Object.assign({sk:'def',nc:'n0',fr:'f0'},u.eq||{});
  const nl=ln(u.n);
  for(const id in ACAT.I){const it=ACAT.I[id];if(!it.own)continue;const has=u.inv[it.t].includes(id);
    if(nl===it.own){if(!has)u.inv[it.t].push(id);}
    else if(has&&!u.ch){u.inv[it.t]=u.inv[it.t].filter(x=>x!==id);if(u.eq[it.t]===id)u.eq[it.t]=it.t==='sk'?'def':(it.t==='nc'?'n0':'f0');}}
  u.rn=u.rn|0;
  // CHRISTMAS 2026 (one time only): every account's level goes back to 1 so everybody can grind the new levels together
  if(!u.rl1){u.rl1=1;u.lv=1;u.xp=0;}
  u.q=u.q||{};u.q.done=u.q.done||[];
  u.sp=u.sp||{id:null,xp:0,got:0};u.lad=u.lad||{paid:''};u.nt=u.nt||[];u.fx=u.fx||{};
  return u;
}
async function loadUser(db,l){const s=await R(db,['GET','u:'+l]);if(!s)return null;try{return fix(JSON.parse(s));}catch(e){return null;}}
function card(u){return {n:u.n,lv:u.lv,nc:u.eq.nc,fr:u.eq.fr,sk:u.eq.sk};}
/* all-time leaderboards: zombie kills, highest wave, highest level (level then XP), total XP */
const LBK=['zk','wv','lv','xp'];
function lbScores(u){const st=u.st||{};let wv=0;for(const k in st.br||{})wv=Math.max(wv,st.br[k]|0);return {zk:st.zk|0,wv,lv:(u.lv|0)*1e8+Math.min(u.xp|0,99999999),xp:u.xp|0};}
function lbCmds(u){const l=ln(u.n),sc=lbScores(u),c=[];for(const k of LBK)if(sc[k]>0)c.push(['ZADD','lb:'+k,sc[k],l]);return c;}
async function saveUser(db,u){await RP(db,[['SET','u:'+ln(u.n),JSON.stringify(u)],['SET','pc:'+ln(u.n),JSON.stringify(card(u))]].concat(lbCmds(u)));}
async function auth(db,b){
  const tok=String(b.tok||'');if(!/^[a-f0-9]{48}$/.test(tok))throw U('Please log in again.',401);
  const r=await RP(db,[['GET','s:'+tok],['EXPIRE','s:'+tok,SESS_TTL]]);
  if(!r[0])throw U('Your login ran out. Please log in again.',401);
  let u=await loadUser(db,r[0]);
  if(!u){const al=await R(db,['GET','al:'+r[0]]);if(al){u=await loadUser(db,al);if(u)await R(db,['SET','s:'+tok,ln(u.n),'EX',SESS_TTL]);}}
  if(!u)throw U('That account was not found.',401);
  Object.defineProperty(u,'tk',{value:tok,enumerable:false,writable:true,configurable:true});
  return u;
}
async function authOpt(db,b){try{return await auth(db,b);}catch(e){if(e&&e.user)return null;throw e;}}   // for pages anyone may look at (ladders, profiles): a missing or old login just means "guest"
/* one-time fill of the all-time boards from every saved account (boards used to fill only as players saved) */
async function lbBackfill(db){
  if(await R(db,['GET','lb:fill1']))return;
  let cur='0',n=0;
  do{
    const r=await R(db,['SCAN',cur,'MATCH','u:*','COUNT',300]);cur=String((r&&r[0])||'0');const keys=(r&&r[1])||[];
    if(keys.length){const vals=await R(db,['MGET',...keys]),cmds=[];
      vals.forEach(sv=>{if(!sv)return;let u;try{u=fix(JSON.parse(sv));}catch(e){return;}for(const c of lbCmds(u))cmds.push(c);cmds.push(['SET','pc:'+ln(u.n),JSON.stringify(card(u))]);});
      if(cmds.length)await RP(db,cmds);}
  }while(cur!=='0'&&++n<40);
  if(cur==='0')await R(db,['SET','lb:fill1','1']);
}
async function newSession(db,u){const tok=crypto.randomBytes(24).toString('hex');await R(db,['SET','s:'+tok,ln(u.n),'EX',SESS_TTL]);return tok;}

/* ---------- rewards ---------- */
const own=(u,id)=>{const it=ACAT.I[id];return !!it&&(u.inv[it.t]||[]).includes(id);};
const dupCoins=it=>Math.round(((ACAT.PRICE[it.t]||{})[it.r]||200)*0.4);
function give(u,rw,G,why){
  for(const r of rw){
    if(r.c){u.co+=r.c;G.co+=r.c;G.list.push({k:'c',v:r.c,why});}
    if(r.x)addXP(u,r.x,G,why);
    if(r.cr){u.inv.cr[r.cr]=(u.inv.cr[r.cr]|0)+1;G.list.push({k:'cr',v:r.cr,why});}
    if(r.it){const it=ACAT.I[r.it];if(!it)continue;
      if(own(u,r.it)){const d=dupCoins(it);u.co+=d;G.co+=d;G.list.push({k:'dup',v:r.it,c:d,why});}
      else{u.inv[it.t].push(r.it);G.list.push({k:'it',v:r.it,why});}}
  }
}
function seasonOn(t){const S=ACAT.SEASON;t=t||Date.now();return t>=Date.parse(S.start+'T08:00:00Z')&&t<Date.parse(S.end+'T08:00:00Z');}
function tiers(u,G){
  const S=ACAT.SEASON;if(u.sp.id!==S.id){if(!seasonOn())return;u.sp={id:S.id,xp:0,got:0};}
  const T=S.paths?(u.sp.path?S.tiersBy[u.sp.path]:null):S.tiers;if(!T)return;   // a path season pays nothing until a path is chosen (the XP still counts)
  const reach=Math.min(T.length,1+Math.floor(u.sp.xp/S.xpPer));
  while(u.sp.got<reach){u.sp.got++;give(u,T[u.sp.got-1],G,'Season tier '+u.sp.got);G.tier=u.sp.got;}
}
function addXP(u,x,G,why,noPass){
  x=Math.max(0,Math.round(x*ACAT.boostMul()));if(!x)return;u.xp+=x;G.xp+=x;
  if(!noPass&&seasonOn()&&u.sp.id===ACAT.SEASON.id)u.sp.xp+=x;
  while(u.lv<100&&u.xp>=ACAT.xpTotal(u.lv+1)){u.lv++;G.lv=u.lv;give(u,ACAT.levelReward(u.lv),G,'Level '+u.lv);}
}
function nowQuests(u,l){
  const dk=dayKey(),wk=weekKey(),Q=ACAT.Q;
  if(!u.q.d||u.q.d.k!==dk){const r=seed(l+'|d|'+dk),pk=a=>a[Math.floor(r()*a.length)];u.q.d={k:dk,l:[pk(Q.dz),pk(Q.dg),pk(Q.dx)].map(q=>({id:q.id,p:0,s:[]}))};}
  if(!u.q.w||u.q.w.k!==wk){const r=seed(l+'|w|'+wk),a=Q.w.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}u.q.w={k:wk,l:a.slice(0,3).map(q=>({id:q.id,p:0,s:[]}))};}
}
const qdef=id=>{for(const k in ACAT.Q)for(const q of ACAT.Q[k])if(q.id===id)return q;return null;};
function statAt(st,k){if(k.indexOf('.')<0)return st[k]|0;const [a,b]=k.split('.');return (st[a]&&st[a][b])|0;}
async function ladderPay(db,u){
  const prev=monthKey(0,1);if(u.lad.paid===prev)return;u.lad.paid=prev;
  const r=await RP(db,[['ZREVRANK','lad:'+prev,ln(u.n)],['ZSCORE','lad:'+prev,ln(u.n)]]);
  const rk=r[0],sc=+r[1]||0;if(rk===null||rk===undefined||sc<=0)return;
  const P=ACAT.LADDER.prize[rk|0];if(!P)return;
  const G={xp:0,co:0,list:[]};const rw=[{c:P.c}];if(P.it)rw.push({it:P.it});give(u,rw,G,'Ladder #'+((rk|0)+1));
  u.nt.push({k:'lad',m:prev,rk:(rk|0)+1,g:G.list});
}
function view(u){
  const S=ACAT.SEASON;
  const v={n:u.n,lv:u.lv,xp:u.xp,xpL:ACAT.xpTotal(u.lv),xpN:ACAT.xpTotal(u.lv+1),co:u.co,st:u.st,inv:u.inv,eq:u.eq,
    q:{d:u.q.d,w:u.q.w,done:u.q.done},sp:u.sp.id===S.id?u.sp:{id:S.id,xp:0,got:0},son:seasonOn(),nt:u.nt.slice(-6),rcw:!!u.rcw,rn:u.rn|0};
  return v;
}

/* ---------- actions ---------- */
const H={};
H.reg=async(db,b,req)=>{
  if(await limit(db,'reg:'+ip(req),8,3600))throw U('Too many new accounts from here. Try again in an hour.',429);
  const n=cleanUser(b.name),pw=cleanPass(b.pass);
  const rc=recCode(),u=newUser(n,pw,rc);u.rcw=1;
  const ok=await R(db,['SET','u:'+ln(n),JSON.stringify(u),'NX']);
  if(ok!=='OK')throw U('That username is taken. Try another one.');
  const G={xp:0,co:0,list:[]};nowQuests(u,ln(n));tiers(u,G);u.lad.paid=monthKey(0,1);
  await saveUser(db,u);const tok=await newSession(db,u);
  return {tok,rc,me:view(u),g:G};
};
H.login=async(db,b,req)=>{
  const n=String(b.name||'').trim(),l=ln(n);if(!l)throw U('Type your username.');
  if(await limit(db,'lg:'+l,12,900)||await limit(db,'lgip:'+ip(req),40,900))throw U('Too many tries. Wait 15 minutes and try again.',429);
  const u=await loadUser(db,l);if(!u||!same(u.ph,hashPw(String(b.pass||''),u.ps)))throw U('Wrong username or password.',401);
  await R(db,['DEL','rl:lg:'+l]);
  const G={xp:0,co:0,list:[]};nowQuests(u,l);tiers(u,G);await ladderPay(db,u);await saveUser(db,u);
  const tok=await newSession(db,u);return {tok,me:view(u),g:G};
};
H.recover=async(db,b,req)=>{
  const l=ln(String(b.name||'').trim());if(!l)throw U('Type your username.');
  if(await limit(db,'rc:'+l,8,3600)||await limit(db,'rcip:'+ip(req),30,3600))throw U('Too many tries. Try again later.',429);
  const pw=cleanPass(b.pass);const u=await loadUser(db,l);
  if(!u||!same(u.rh,hashPw(normRC(b.rc),u.rs)))throw U('That recovery code does not match this username.',401);
  const rc=recCode();u.ps=crypto.randomBytes(12).toString('hex');u.ph=hashPw(pw,u.ps);u.rs=crypto.randomBytes(12).toString('hex');u.rh=hashPw(normRC(rc),u.rs);u.rcw=1;
  const G={xp:0,co:0,list:[]};nowQuests(u,l);tiers(u,G);await ladderPay(db,u);await saveUser(db,u);
  const tok=await newSession(db,u);return {tok,rc,me:view(u),g:G};
};
H.out=async(db,b)=>{const tok=String(b.tok||'');if(/^[a-f0-9]{48}$/.test(tok))await R(db,['DEL','s:'+tok]);return {};};
H.me=async(db,b)=>{const u=await auth(db,b);const G={xp:0,co:0,list:[]};nowQuests(u,ln(u.n));tiers(u,G);await ladderPay(db,u);await saveUser(db,u);return {me:view(u),g:G};};
H.rcok=async(db,b)=>{const u=await auth(db,b);u.rcw=0;await saveUser(db,u);return {me:view(u)};};
H.path=async(db,b)=>{
  const u=await auth(db,b),S=ACAT.SEASON,p=String(b.p||'');
  if(!S.paths)throw U('There is no path to choose right now.');
  if(!seasonOn())throw U('This mini season is not running right now.');
  if(p!=='nice'&&p!=='naughty')throw U('Pick the Nice path or the Naughty path.');
  if(u.sp.id!==S.id)u.sp={id:S.id,xp:0,got:0};
  if(u.sp.path)throw U('You already chose the '+u.sp.path.toUpperCase()+' path. It cannot be changed.');
  u.sp.path=p;const G={xp:0,co:0,list:[]};tiers(u,G);await saveUser(db,u);
  return {me:view(u),g:G};
};
H.seen=async(db,b)=>{const u=await auth(db,b);u.nt=[];await saveUser(db,u);return {me:view(u)};};

const RENAME_BASE=500;
/* change your username: costs 500 coins the first time, then 500 more each time (500, 1000, 1500 ...) */
H.ren=async(db,b)=>{
  const u=await auth(db,b),old=u.n,ol=ln(old);
  const n=cleanUser(b.name),nl=ln(n);
  if(n===old)throw U('That is already your username.');
  for(const id in ACAT.I){const it=ACAT.I[id];if(it.own&&it.own===nl&&nl!==ol)throw U('That username is reserved.');}
  const cost=RENAME_BASE*((u.rn|0)+1);
  if(u.co<cost)throw U('A name change costs '+cost+' coins. You need '+(cost-u.co)+' more.');
  if(await limit(db,'ren:'+ol,6,3600))throw U('Too many name changes. Try again later.',429);
  const lock=await R(db,['SET','rlock:'+ol,'1','NX','EX',15]);if(lock!=='OK')throw U('One moment, a change is already happening.',429);
  try{
    const tok=u.tk;
    u.co-=cost;u.rn=(u.rn|0)+1;u.n=n;
    // keep the skin rules: items tied to the old name go away, tied to the new name (never happens - reserved names cannot be taken) stay
    fix(u);
    if(nl!==ol){
      const ok=await R(db,['SET','u:'+nl,JSON.stringify(u),'NX']);
      if(ok!=='OK')throw U('That username is taken. Try another one.');
      const r=await RP(db,[['SMEMBERS','fr:'+ol],['SMEMBERS','frq:'+ol]]);
      const fr=r[0]||[],rq=r[1]||[],cmds=[];
      for(const f of fr)cmds.push(['SREM','fr:'+f,ol],['SADD','fr:'+f,nl],['SADD','fr:'+nl,f]);
      for(const f of rq)cmds.push(['SADD','frq:'+nl,f]);
      for(const k of LBK){const sc=await R(db,['ZSCORE','lb:'+k,ol]);if(sc!==null&&sc!==undefined)cmds.push(['ZREM','lb:'+k,ol],['ZADD','lb:'+k,+sc,nl]);}
      for(const mk of [monthKey(),monthKey(0,1)]){
        const sc=await R(db,['ZSCORE','lad:'+mk,ol]);
        if(sc!==null&&sc!==undefined)cmds.push(['ZREM','lad:'+mk,ol],['ZADD','lad:'+mk,+sc,nl]);
      }
      cmds.push(['DEL','u:'+ol],['DEL','pc:'+ol],['DEL','fr:'+ol],['DEL','frq:'+ol],['DEL','on:'+ol],['SET','al:'+ol,nl,'EX',60*60*24*30],['SET','pc:'+nl,JSON.stringify(card(u))]);
      if(tok)cmds.push(['SET','s:'+tok,nl,'EX',SESS_TTL]);
      await RP(db,cmds);
    }else await saveUser(db,u);
  }finally{await R(db,['DEL','rlock:'+ol]).catch(()=>{});}
  return {me:view(u),msg:'Your username is now '+n+'.'};
};

const CAP={zk:600,rs:20,gc:3,ggk:60,ggr:12,ggt3:12,ggml:6,ggbk:12,ggh:20,dmg:60000};
H.rep=async(db,b)=>{
  const u=await auth(db,b),l=ln(u.n),now=Date.now();
  if(now-(u.fx.lr||0)<5000)throw U('Slow down',429);
  const since=u.fx.lr?Math.min(3600,(now-u.fx.lr)/1000):900;u.fx.lr=now;
  const d=b.d||{},n=(k)=>Math.max(0,Math.min(CAP[k]||0,Math.floor(+d[k]||0)));
  const maps=a=>Array.isArray(a)?[...new Set(a.map(x=>x|0).filter(x=>x>=0&&x<=6&&x!==2))].slice(0,4):[];
  const D={};for(const k in CAP)D[k]=n(k);
  D.tp=Math.max(0,Math.min(since+90,Math.floor(+d.tp||0),3600));
  const gcm=maps(d.gcm),mw=maps(d.mw),ggo=Array.isArray(d.ggo)?d.ggo.slice(0,3).map(x=>x?1:0):[];
  D.ggm=ggo.filter(x=>x).length;D.gc=Math.max(D.gc,0);
  const st=u.st;
  for(const k in D)st[k]=(st[k]|0)+D[k];
  for(const m of gcm){st.gcm[m]=(st.gcm[m]|0)+1;}
  for(const m of mw){st.mw[m]=(st.mw[m]|0)+1;}
  if(d.br&&typeof d.br==='object')for(const k in d.br){const m=k|0,v=Math.min(80,Math.floor(+d.br[k]||0));if(m>=0&&m<=6&&m!==2&&v>(st.br[m]|0))st.br[m]=v;}
  for(const o of ggo){st.ggd=(st.ggd|0)+1;if(o){st.ggst=(st.ggst|0)+1;if(st.ggst>(st.ggbs|0))st.ggbs=st.ggst;}else st.ggst=0;}
  const G={xp:0,co:0,list:[],q:[]};
  nowQuests(u,l);tiers(u,G);
  const X=ACAT.XP,C=ACAT.CO;
  addXP(u,D.zk*X.zk+D.rs*X.rs+D.gc*X.gc+mw.length*X.mw+D.ggk*X.ggk+D.ggr*X.ggr+D.ggm*X.ggm+(ggo.length-D.ggm)*X.ggl+D.ggt3*X.ggt3,G,'Playing');
  const coins=D.rs*C.rs+D.gc*C.gc+mw.length*C.mw+D.ggr*C.ggr+D.ggm*C.ggm;if(coins>0){u.co+=coins;G.co+=coins;}
  // daily + weekly quests
  for(const [grp,rw] of [['d',ACAT.QR.d],['w',ACAT.QR.w]]){
    for(const q of u.q[grp].l){if(q.dn)continue;const def=qdef(q.id);if(!def)continue;
      if(def.set){q.s=q.s||[];for(const m of gcm)if(!q.s.includes(m))q.s.push(m);q.p=q.s.length;}
      else q.p+=(def.k==='ggm'?D.ggm:(D[def.k]|0));
      if(q.p>=def.g){q.p=def.g;q.dn=1;G.q.push(q.id);give(u,rw,G,def.n);}}
  }
  // one-time map + Gun Game quests
  for(const [grp,rw] of [['m',ACAT.QR.m],['g',ACAT.QR.g]])for(const def of ACAT.Q[grp]){
    if(u.q.done.includes(def.id))continue;if(statAt(st,def.k)>=def.g){u.q.done.push(def.id);G.q.push(def.id);give(u,rw,G,def.n);}
  }
  tiers(u,G);
  const L=ACAT.LADDER.pts,pts=D.ggk*L.ggk+D.ggr*L.ggr+D.ggm*L.ggm;const mk=monthKey();
  const cmds=[['SET','u:'+l,JSON.stringify(u)],['SET','pc:'+l,JSON.stringify(card(u))]].concat(lbCmds(u));
  if(pts>0)cmds.push(['ZINCRBY','lad:'+mk,pts,l],['EXPIRE','lad:'+mk,60*60*24*120]);
  await RP(db,cmds);
  return {me:view(u),g:G};
};
H.buy=async(db,b)=>{
  const u=await auth(db,b),it=ACAT.I[b.id];
  if(!it||!it.shop)throw U('That item is not in the shop.');if(own(u,it.id))throw U('You already own that.');
  const p=ACAT.PRICE[it.t][it.r];if(u.co<p)throw U('You need '+(p-u.co)+' more coins.');
  u.co-=p;u.inv[it.t].push(it.id);await saveUser(db,u);return {me:view(u),got:it.id};
};
H.crate=async(db,b)=>{
  const u=await auth(db,b),t=String(b.t||''),C=ACAT.CRATE[t];if(!C)throw U('Unknown crate.');
  let free=false;
  if((u.inv.cr[t]|0)>0){u.inv.cr[t]--;free=true;}else{if(u.co<C.p)throw U('You need '+(C.p-u.co)+' more coins.');u.co-=C.p;}
  const it=ACAT.I[ACAT.roll(t,Math.random)];
  const G={xp:0,co:0,list:[]};give(u,[{it:it.id}],G,C.n);
  await saveUser(db,u);
  const dup=G.list[0]&&G.list[0].k==='dup'?G.list[0].c:0;
  return {me:view(u),got:it.id,dup,free};
};
H.eq=async(db,b)=>{
  const u=await auth(db,b),it=ACAT.I[b.id];if(!it||!['sk','nc','fr'].includes(it.t))throw U('Unknown item.');
  if(!own(u,it.id))throw U('You do not own that yet.');u.eq[it.t]=it.id;await saveUser(db,u);return {me:view(u)};
};

/* ---------- the owner's code (Profile > stats): grants anything. The password is checked HERE on the server, never in the browser. ---------- */
const CHEAT_PW='Fries567';
const DEFEQ={sk:'def',nc:'n0',fr:'f0'};
H.cheat=async(db,b)=>{
  const u=await auth(db,b),l=ln(u.n);
  const lk='rl:cheat:'+l,bad=+(await R(db,['GET',lk]))||0;   // only WRONG codes count; after 10 the account is locked out for 15 minutes
  if(bad>=10)throw U('Too many wrong codes. Try again in 15 minutes.',429);
  if(String(b.pw||'')!==CHEAT_PW){await RP(db,[['SET',lk,'0','EX',900,'NX'],['INCR',lk]]);throw U('That code is wrong.');}
  const op=String(b.op||'check'),n=Math.max(0,Math.min(1e9,Math.floor(+b.n||0))),G={xp:0,co:0,list:[]};let msg='Code accepted.';
  u.ch=1;
  const addType=t=>{let c=0;for(const id in ACAT.I){const it=ACAT.I[id];if((!t||it.t===t)&&!own(u,id)){u.inv[it.t].push(id);c++;}}return c;};
  const lvTo=lv=>{lv=Math.max(1,Math.min(100,lv|0));if(u.xp<ACAT.xpTotal(lv))u.xp=ACAT.xpTotal(lv);while(u.lv<lv){u.lv++;give(u,ACAT.levelReward(u.lv),G,'Level '+u.lv);}};
  const crates=k=>{for(const t of ACAT.CKEYS)u.inv.cr[t]=Math.min(9999,(u.inv.cr[t]|0)+k);};
  switch(op){
    case 'check':break;
    case 'all':msg='Unlocked '+addType(null)+' items.';break;
    case 'sk':case 'nc':case 'fr':msg='Unlocked '+addType(op)+' items.';break;
    case 'item':{const it=ACAT.I[String(b.id||'')];if(!it)throw U('Unknown item.');if(!own(u,it.id))u.inv[it.t].push(it.id);msg='You now own '+it.n+'.';break;}
    case 'take':{const it=ACAT.I[String(b.id||'')];if(!it)throw U('Unknown item.');if(it.free||it.id===DEFEQ[it.t])throw U('You cannot take away the starter item.');
      u.inv[it.t]=u.inv[it.t].filter(x=>x!==it.id);if(u.eq[it.t]===it.id)u.eq[it.t]=DEFEQ[it.t];msg='Took away '+it.n+'.';break;}
    case 'coins':u.co=Math.min(2e9,u.co+n);msg='+'+n.toLocaleString('en-US')+' coins.';break;
    case 'xp':{if(!n)throw U('Type an amount.');u.xp=Math.min(99999999,u.xp+n);while(u.lv<100&&u.xp>=ACAT.xpTotal(u.lv+1)){u.lv++;give(u,ACAT.levelReward(u.lv),G,'Level '+u.lv);}msg='+'+n.toLocaleString('en-US')+' XP.';break;}
    case 'level':{if(!n)throw U('Type a level from 1 to 100.');lvTo(n);msg='Level '+u.lv+'.';break;}
    case 'crates':crates(Math.max(1,Math.min(999,n||1)));msg='Presents added (one of each size, x'+Math.max(1,Math.min(999,n||1))+').';break;
    case 'kills':u.st.zk=Math.min(1e9,(u.st.zk|0)+n);msg='+'+n.toLocaleString('en-US')+' zombie kills.';break;
    case 'wave':{const m=Math.max(0,Math.min(999,n));u.st.br=u.st.br||{};for(const k of [0,1,2,3,4,5,6])if((u.st.br[k]|0)<m)u.st.br[k]=m;msg='Best round set to '+m+' on every map.';break;}
    case 'pass':{
      const S=ACAT.SEASON;if(!S.paths||!seasonOn())throw U('No season pass is running right now.');
      const p=String(b.p||'');if(p!=='nice'&&p!=='naughty')throw U('Pick nice or naughty.');
      if(u.sp.id!==S.id)u.sp={id:S.id,xp:0,got:0};
      if(u.sp.path&&u.sp.path!==p)throw U('This account is already on the '+u.sp.path.toUpperCase()+' path. The path cannot be changed.');
      u.sp.path=p;u.sp.xp=Math.max(u.sp.xp,S.xpPer*S.tiersBy[p].length);tiers(u,G);msg='Every '+p.toUpperCase()+' tier is claimed.';break;}
    case 'max':{addType(null);lvTo(100);u.co=Math.max(u.co,1000000);crates(25);u.st.zk=Math.max(u.st.zk|0,100000);msg='Everything unlocked, level 100, 1,000,000 coins, 25 of each present.';break;}
    default:throw U('Unknown command.');
  }
  await saveUser(db,u);
  return {me:view(u),msg,g:(G.list.length||G.xp||G.co)?G:undefined};
};
/* friends */
async function friendOK(db,name){const l=ln(String(name||'').trim());if(!/^[a-z0-9_]{3,11}$/.test(l))throw U('Type a real username.');const ex=await R(db,['EXISTS','u:'+l]);if(!ex)throw U('Nobody has the username "'+String(name).slice(0,11)+'".');return l;}
H.fadd=async(db,b)=>{
  const u=await auth(db,b),me=ln(u.n),them=await friendOK(db,b.name);if(them===me)throw U('You cannot friend yourself!');
  const r=await RP(db,[['SISMEMBER','fr:'+me,them],['SISMEMBER','frq:'+me,them],['SCARD','fr:'+me],['SCARD','frq:'+them]]);
  if(r[0])throw U('You are already friends.');
  if(r[2]>=60)throw U('Your friends list is full (60).');
  if(r[1]){await RP(db,[['SADD','fr:'+me,them],['SADD','fr:'+them,me],['SREM','frq:'+me,them],['SREM','frq:'+them,me]]);return {msg:'You are now friends!'};}
  if(r[3]>=40)throw U('That player has too many friend requests right now.');
  await R(db,['SADD','frq:'+them,me]);return {msg:'Friend request sent!'};
};
H.facc=async(db,b)=>{const u=await auth(db,b),me=ln(u.n),them=ln(b.name);const r=await R(db,['SISMEMBER','frq:'+me,them]);if(!r)throw U('That request is gone.');await RP(db,[['SADD','fr:'+me,them],['SADD','fr:'+them,me],['SREM','frq:'+me,them],['SREM','frq:'+them,me]]);return {msg:'You are now friends!'};};
H.fdec=async(db,b)=>{const u=await auth(db,b);await R(db,['SREM','frq:'+ln(u.n),ln(b.name)]);return {};};
H.frem=async(db,b)=>{const u=await auth(db,b),me=ln(u.n),them=ln(b.name);await RP(db,[['SREM','fr:'+me,them],['SREM','fr:'+them,me]]);return {};};
H.fl=async(db,b)=>{
  const u=await auth(db,b),me=ln(u.n);const r=await RP(db,[['SMEMBERS','fr:'+me],['SMEMBERS','frq:'+me]]);
  const fr=(r[0]||[]).slice(0,60),rq=(r[1]||[]).slice(0,40),all=fr.concat(rq);
  let cards=[],on=[];
  if(all.length){cards=await R(db,['MGET',...all.map(x=>'pc:'+x)]);}
  if(fr.length){on=await R(db,['MGET',...fr.map(x=>'on:'+x)]);}
  const P=s=>{try{return JSON.parse(s);}catch(e){return null;}};
  return {fr:fr.map((x,i)=>({c:P(cards[i])||{n:x,lv:1},on:P(on[i])})),rq:rq.map((x,i)=>({c:P(cards[fr.length+i])||{n:x,lv:1}}))};
};
H.hb=async(db,b)=>{
  const u=await auth(db,b),me=ln(u.n),s=b.s||{};
  const o={t:Date.now(),ph:String(s.ph||'menu').slice(0,8),c:/^[A-Z0-9]{5}$/.test(String(s.c||''))?String(s.c):'',m:Math.max(-1,Math.min(6,s.m|0)),n:Math.max(0,Math.min(15,s.n|0)),x:Math.max(0,Math.min(15,s.x|0)),p:s.p?1:0};
  const r=await RP(db,[['SET','on:'+me,JSON.stringify(o),'EX',100],['SCARD','frq:'+me]]);
  return {rq:r[1]|0};
};
H.prof=async(db,b)=>{
  const me=await authOpt(db,b),l=ln(String(b.name||'').trim());if(!/^[a-z0-9_]{3,11}$/.test(l))throw U('Type a real username.');
  const u=await loadUser(db,l);if(!u)throw U('Nobody has the username "'+String(b.name||'').slice(0,11)+'".');
  const sc=lbScores(u),rk=await RP(db,LBK.map(k=>['ZREVRANK','lb:'+k,l]));
  const R2={};LBK.forEach((k,i)=>{R2[k]=rk[i]===null||rk[i]===undefined||!sc[k]?null:(rk[i]|0)+1;});
  const S=ACAT.SEASON,sp=u.sp&&u.sp.id===S.id?{id:S.id,got:u.sp.got|0,path:u.sp.path||null}:null;
  return {p:{n:u.n,lv:u.lv,xp:u.xp,xpL:ACAT.xpTotal(u.lv),xpN:ACAT.xpTotal(u.lv+1),eq:u.eq,st:u.st,c:u.c,inv:{sk:u.inv.sk,nc:u.inv.nc,fr:u.inv.fr},sp,rk:R2,self:!!me&&ln(me.n)===l,fr:me?!!(await R(db,['SISMEMBER','fr:'+ln(me.n),l])):false}};
};
H.lad=async(db,b)=>{
  const u=await authOpt(db,b),me=u?ln(u.n):'-',mk=monthKey(),pk=monthKey(0,1);
  const r=await RP(db,[['ZREVRANGE','lad:'+mk,0,19,'WITHSCORES'],['ZREVRANK','lad:'+mk,me],['ZSCORE','lad:'+mk,me],['ZREVRANGE','lad:'+pk,0,2,'WITHSCORES']]);
  const pairs=a=>{const o=[];for(let i=0;i+1<(a||[]).length;i+=2)o.push([a[i],+a[i+1]]);return o;};
  const top=pairs(r[0]),prev=pairs(r[3]);const names=[...new Set(top.concat(prev).map(x=>x[0]))];
  const cards=names.length?await R(db,['MGET',...names.map(x=>'pc:'+x)]):[];const cm={};names.forEach((x,i)=>{try{cm[x]=JSON.parse(cards[i]);}catch(e){cm[x]={n:x,lv:1};}});
  return {m:mk,top:top.map(x=>({c:cm[x[0]]||{n:x[0]},p:x[1]})),my:{rk:r[1]===null?null:(r[1]|0)+1,p:+r[2]||0},prev:{m:pk,top:prev.map(x=>({c:cm[x[0]]||{n:x[0]},p:x[1]}))}};
};

H.lb=async(db,b)=>{
  const u=await authOpt(db,b),me=u?ln(u.n):'-',k=String(b.k||'');if(!LBK.includes(k))throw U('Unknown ladder.');
  try{await lbBackfill(db);}catch(e){console.error('backfill',e);}
  if(u)await saveUser(db,u);   // makes sure your own latest numbers are on the board
  const r=await RP(db,[['ZREVRANGE','lb:'+k,0,19,'WITHSCORES'],['ZREVRANK','lb:'+k,me],['ZSCORE','lb:'+k,me]]);
  const o=[];const a=r[0]||[];for(let i=0;i+1<a.length;i+=2)o.push([a[i],+a[i+1]]);
  const names=o.map(x=>x[0]);const cards=names.length?await R(db,['MGET',...names.map(x=>'pc:'+x)]):[];
  const P=s=>{try{return JSON.parse(s);}catch(e){return null;}};
  return {k,top:o.map((x,i)=>({c:P(cards[i])||{n:x[0],lv:1},p:x[1]})),my:{rk:r[1]===null||r[1]===undefined?null:(r[1]|0)+1,p:+r[2]||0}};
};

module.exports=async function handler(req,res){
  const send=(code,obj)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(obj));};
  try{
    const q=qs(req),b=req.method==='POST'?await readBody(req):{};const a=String(b.a||q.a||'');
    const db=envDB();
    if(a==='ping'||(req.method==='GET'&&!a)){
      let st='missing',err=null;
      if(db){try{const p=await R(db,['PING']);st=p?'connected':'error';}catch(e){st='error';err=String(e.message||e).slice(0,160);}}
      return send(200,{ok:true,server:"Smalley's Zombies accounts",v:SRV_V,database:st,dbVariable:db?db.un:null,error:err,season:ACAT.SEASON.id,
        help:st==='connected'?'Everything works! Accounts are ready.':st==='missing'?'No database is connected. In Vercel open Storage, connect an Upstash Redis database to this project, then redeploy.':'The database is connected but did not answer. Check the Upstash database still exists, then redeploy.'});
    }
    if(!db)return send(503,{ok:false,err:'Accounts are not set up on this site yet (no database connected).'});
    if(req.method!=='POST')return send(405,{ok:false,err:'Use POST.'});
    const f=H[a];if(!f)return send(400,{ok:false,err:'Unknown action.'});
    const out=await f(db,b,req);
    return send(200,Object.assign({ok:true},out));
  }catch(e){
    if(e&&e.user)return send(e.code||400,{ok:false,err:e.message});
    console.error(e);return send(500,{ok:false,err:'The account server had a problem: '+String((e&&e.message)||e).slice(0,140)});
  }
};
