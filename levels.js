/* Map legend:
   #  wall            .  floor (room theme)   ,  tiled floor     :  rug
   C  charging dock   ~  cable (hazard)
   Solid furniture: S sofa  A armchair  K counter  F fridge  W wardrobe  H shelf
                    D desk  P plant  X toy box  O bathtub  U toilet  N sink  M washer  G car
   Drive-under:     T table  B bed
*/
window.LEVELS = [
  { name: { ru: 'Студия', en: 'Studio' }, time: 125, density: 0.2, socks: 0, puddles: 0, cats: 0, coins: 3,
    pal: { wall: '#7b6d8d', rug: '#ef7b6a', rug2: '#ffd2a6', sofa: '#3fa7a0' },
    map: `
################
#..............#
#..SSSS........#
#.......TTT....#
#.......TTT....#
#..............#
#..:::::::.....#
#..:::::::...P.#
#..............#
#C.............#
################` },
  { name: { ru: 'Кухня', en: 'Kitchen' }, time: 105, density: 0.22, socks: 0, puddles: 3, cats: 0, coins: 4, crumbs: 0.6, theme: 'tile',
    pal: { wall: '#5f8a8b', tileA: '#f6efe2', tileB: '#e9dcc6' },
    map: `
##################
#KKKKKKKK,,,,,,FF#
#,,,,,,,,,,,,,,FF#
#,,,,,,,,,,,,,,,,#
#,,,,TTTT,,,,,,,,#
#,,,,TTTT,,,,,,,,#
#,,,,,,,,,,,,,,,,#
#,,,,,,,,,,,,,,P,#
#,,,,,,,,,,,,,,,,#
#,,,,,,,,,,,,,,,,#
#C,,,,,,,,,,,,,,,#
##################` },
  { name: { ru: 'Гостиная', en: 'Living Room' }, time: 120, density: 0.24, socks: 0, puddles: 1, cats: 1, coins: 4,
    pal: { wall: '#8a6f5a', rug: '#5b7fd1', rug2: '#a9c3ff', sofa: '#e0805b' },
    map: `
####################
#SSSSSS.....#......#
#...........#..AA..#
#..:::::::..#..AA..#
#..::TTT::.........#
#..::TTT::.........#
#..:::::::..#......#
#...........#..HHH.#
#P..........#......#
######..#####......#
#...........#......#
#C..........#.....P#
####################` },
  { name: { ru: 'Спальня', en: 'Bedroom' }, time: 110, density: 0.25, socks: 5, puddles: 0, cats: 1, coins: 5,
    pal: { wall: '#6d7fb0', rug: '#c86fb1', rug2: '#f5c1e6', bed: '#7ec4cf', wood: 'dark' },
    map: `
###################
#WWW.......BBBB...#
#WWW.......BBBB...#
#..........BBBB..P#
#..........BBBB...#
#.......:::::::...#
#.......:::::::...#
#.................#
#..DDD........AA..#
#..DDD........AA..#
#.................#
#C................#
###################` },
  { name: { ru: 'Ванная', en: 'Bathroom' }, time: 110, density: 0.26, socks: 2, puddles: 6, cats: 1, coins: 5,
    pal: { wall: '#4f93b8', tileA: '#e8f4fb', tileB: '#cfe5f2' },
    map: `
##################
#OOOOO,,,,,#.....#
#OOOOO,,,,,#.....#
#,,,,,,,,,,#..H..#
#,,,,,,,,,,#.....#
#U,,,,,,,,,......#
#,,,,,,,,,,......#
#NN,,,,,,,,#.....#
######,,####.....#
#................#
#..............P.#
#C...............#
##################` },
  { name: { ru: 'Детская', en: "Kids' Room" }, time: 125, density: 0.27, socks: 4, puddles: 1, cats: 1, coins: 6,
    pal: { wall: '#e0a03c', rug: '#56b870', rug2: '#bff0c8', bed: '#f28fb0' },
    map: `
####################
#XX......BBB.....XX#
#XX......BBB.......#
#........BBB.......#
#..::::::::::::....#
#..:::X::::::::....#
#..::::::::X:::....#
#..::::::::::::....#
#.......X..........#
#..HHH.......DDD...#
#............DDD...#
#.P................#
#C...........X.....#
####################` },
  { name: { ru: 'Офис', en: 'Office' }, time: 130, density: 0.28, socks: 1, puddles: 2, cats: 1, coins: 6,
    pal: { wall: '#596579', rug: '#3c6e8f', rug2: '#9bc7e0', wood: 'dark' },
    map: `
#####################
#DDD..DDD..DDD..HHHH#
#DDD..DDD..DDD......#
#..~.....~.....~....#
#...................#
#.......######......#
#.......#P..P#......#
#...................#
#DDD..DDD.....AA..AA#
#DDD..DDD.....AA..AA#
#.~.....~...........#
#...................#
#C................P.#
#####################` },
  { name: { ru: 'Столовая', en: 'Dining Room' }, time: 140, density: 0.29, socks: 2, puddles: 4, cats: 1, coins: 7, crumbs: 0.5,
    pal: { wall: '#9a5b5b', rug: '#d9a441', rug2: '#fff0c2', sofa: '#6b8f4e', tileA: '#f3efe8', tileB: '#d9d2c5' },
    map: `
######################
#KKKKKKK,,,,#........#
#,,,,,,,,,,,#..SSSS..#
#,,,,,,,,,,,#........#
#,,,TTTT,,,,....::...#
#,,,TTTT,,,,....::...#
#,,,,,,,,,,,#........#
#,,,,,,,,,,,#.....AA.#
#FF,,,,,,,,,#.....AA.#
#####,,,#######..#####
#....................#
#P..................P#
#C...................#
######################` },
  { name: { ru: 'Прачечная', en: 'Laundry' }, time: 120, density: 0.28, socks: 10, puddles: 5, cats: 1, coins: 6, theme: 'tile',
    pal: { wall: '#6f9a7e', tileA: '#eef3ee', tileB: '#d7e4da', rug: '#8a7fd6', rug2: '#d4cdff' },
    map: `
##################
#MMMM,,,,,,,,MMMM#
#,,,,,,,,,,,,,,,,#
#,,,,,,,,,,,,,,,,#
#,,,,HHHH,,,,,,,,#
#,,,,,,,,,,,,,,,,#
#,,,,,,,,,,,,XX,,#
#,,,,,,,,,,,,XX,,#
#,,,,,,,,,,,,,,,,#
#,,,::::::,,,,,,,#
#,,,,,,,,,,,,,,,,#
#C,,,,,,,,,,,,,,P#
##################` },
  { name: { ru: 'Коридоры', en: 'Hallways' }, time: 150, density: 0.3, socks: 3, puddles: 2, cats: 1, coins: 8,
    pal: { wall: '#7d6b9e', sofa: '#c75c5c', bed: '#8fb3e8' },
    map: `
########################
#SSS.....#......#BBBB..#
#........#......#BBBB..#
#..TT....#..DD..#BBBB..#
#..TT.......DD.........#
#........#......#......#
####..########..####..##
#......................#
#...~..........~.......#
####..##########..######
#P.......#.........WWW.#
#C.......#.............#
########################` },
  { name: { ru: 'Дача', en: 'Country House' }, time: 160, density: 0.31, socks: 3, puddles: 3, cats: 2, coins: 8,
    pal: { wall: '#8c6a43', rug: '#b5523b', rug2: '#f0c08a', sofa: '#4f7a5a', bed: '#e6c36a', wood: 'dark' },
    map: `
######################
#HHHHH.........HHHHH.#
#....................#
#..SSSSSS.....AA.....#
#.............AA.....#
#..::::::::::::......#
#..::::TTTT::::....P.#
#..::::TTTT::::......#
#..::::::::::::......#
#....................#
#P.....####...####...#
#......#..........#..#
#......#..BBBBB...#..#
#C.....#..BBBBB...#..#
######################` },
  { name: { ru: 'Гараж', en: 'Garage' }, time: 150, density: 0.32, socks: 2, puddles: 6, cats: 1, coins: 8, theme: 'concrete',
    pal: { wall: '#5e6670' },
    map: `
######################
#HHHHHHH......HHHHHHH#
#....................#
#..~.................#
#.....XX.......XX....#
#.....XX.......XX....#
#....................#
#.......GGGGGGGG.....#
#.......GGGGGGGG.....#
#.......GGGGGGGG.....#
#.....~..............#
#..XX..........~...XX#
#C...................#
######################` },
  { name: { ru: 'Апартаменты', en: 'Big Apartment' }, time: 185, density: 0.33, socks: 4, puddles: 4, cats: 2, coins: 10, crumbs: 0.3,
    pal: { wall: '#6b7fa3', rug: '#e07a5f', rug2: '#f2cc8f', sofa: '#3d405b', bed: '#81b29a' },
    map: `
########################
#KKKKK,,,,#.....#WWW...#
#,,,,,,,,,#.....#......#
#,,TTT,,,,..SS..#..BBB.#
#,,TTT,,,,#.....#..BBB.#
#,,,,,,,,,#.....#..BBB.#
#FF,,,,,,,#.........P..#
#####,,####..::::..#####
#..........::::::......#
#..AA......::::::...DD.#
#..AA...............DD.#
###..######..######..###
#,,,,,,,,#.......#.....#
#OO,,,,,U#..XX...#..HH.#
#C,,,,,,,,.......#.....#
########################` },
  { name: { ru: 'Особняк', en: 'Mansion Hall' }, time: 190, density: 0.34, socks: 4, puddles: 5, cats: 2, coins: 12, theme: 'marble',
    pal: { wall: '#7a5c7e', rug: '#9b2f45', rug2: '#e8c07a', sofa: '#2f5d8a' },
    map: `
########################
#P..HHHH........HHHH..P#
#......................#
#...SSSS........SSSS...#
#......................#
#..::::::::::::::::::..#
#..::PP::::::::::PP::..#
#..::::::TTTTTT::::::..#
#..::::::TTTTTT::::::..#
#..::::::::::::::::::..#
#..::PP::::::::::PP::..#
#..::::::::::::::::::..#
#.....~..........~.....#
#...AA............AA...#
#C....................P#
########################` },
  { name: { ru: 'Пентхаус', en: 'Penthouse' }, time: 220, density: 0.35, socks: 6, puddles: 6, cats: 3, coins: 15, crumbs: 0.3,
    pal: { wall: '#3f4a63', rug: '#f2a541', rug2: '#fff1d0', sofa: '#d1495b', bed: '#66a6d9', tileA: '#f4f4f6', tileB: '#dcdde3' },
    map: `
##########################
#KKKKKK,,,,#......#BBBB..#
#,,,,,,,,,,#.SSSS.#BBBB..#
#,,,TTTT,,,#......#BBBB..#
#,,,TTTT,,,.......#......#
#,,,,,,,,,,#..::..#...WWW#
#FF,,,,,,,,#..::.........#
######,,####..::..########
#P.......................#
#....~.........~.......P.#
#####..####..#####..######
#,,,,,,,,,#.....#........#
#OOO,,,,,,#.DDD.#..XX....#
#,,,,,,,,,..DDD.#..XX..AA#
#N,,,,,,,,#.....#......AA#
#C,,,,,,,,#..~..........P#
##########################` }
];

/* Chapter 2 — "Night Shift": the same homes at night, mirrored, darker (the robot's headlight shows the way),
   more cats, more mess, less time. */
(function () {
  var base = window.LEVELS.slice();
  base.forEach(function (d, i) {
    var map = d.map.split('\n').map(function (r) { return r.split('').reverse().join(''); }).join('\n');
    window.LEVELS.push({
      name: { ru: '🌙 ' + d.name.ru, en: '🌙 ' + d.name.en },
      night: true, chapter: 2,
      time: Math.round(d.time * 0.95 / 5) * 5,
      density: Math.min(0.42, d.density + 0.05),
      socks: (d.socks || 0) + 2, puddles: (d.puddles || 0) + 2, cats: Math.min(3, (d.cats || 0) + 1),
      coins: (d.coins || 0) + 4, crumbs: d.crumbs, theme: d.theme, pal: d.pal, map: map
    });
  });
})();
