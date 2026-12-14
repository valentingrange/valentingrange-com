/*
 * Command Block Studio — logique de l'application
 * Tout le code est dans une fonction auto-exécutée pour ne pas polluer l'espace global.
 * Les textures intégrées viennent de js/textures.js (window.EMBEDDED_TEXTURES).
 */
(function () {

  // ==========================================================================
  // 1. DONNÉES DE BASE — types de blocs et listes de valeurs pour les suggestions
  // ==========================================================================
  var TYPES = {
    impulse: { n: "Impulsion", c: "--imp" },
    chain: { n: "Chaîne", c: "--cha" },
    repeat: { n: "Répétition", c: "--rep" },
  };
  function ws(s) {
    return s.split(" ");
  }
  function uniq(a) {
    return a.filter(function (x, i) {
      return a.indexOf(x) === i;
    });
  }
  var L = {
    sel: ws("@a @e @p @s @r @initiator"),
    pos: ws("~ ~1 ~-1 ^ ^1"),
    gm: ws("survival creative adventure spectator default"),
    blk: ws(
      "stone dirt grass_block cobblestone oak_planks oak_log sand gravel glass white_wool red_wool blue_wool obsidian bedrock barrier air water lava netherrack end_stone quartz_block sea_lantern glowstone redstone_block redstone_lamp tnt stone_button oak_button stone_pressure_plate oak_door iron_door oak_fence ladder chest barrel lever torch redstone_torch repeater comparator observer piston sticky_piston hopper dispenser dropper command_block repeating_command_block chain_command_block structure_block white_concrete red_concrete blue_concrete green_concrete yellow_concrete black_concrete iron_block gold_block diamond_block emerald_block slime_block honey_block",
    ),
    eff: ws(
      "speed slowness haste mining_fatigue strength instant_health instant_damage jump_boost nausea regeneration resistance fire_resistance water_breathing invisibility blindness night_vision hunger weakness poison wither health_boost absorption saturation levitation fatal_poison slow_falling conduit_power bad_omen village_hero darkness",
    ),
    ent: ws(
      "zombie skeleton creeper spider enderman blaze ghast slime witch pig cow sheep chicken horse wolf cat villager iron_golem snow_golem bat bee fox panda parrot rabbit turtle dolphin squid armor_stand item area_effect_cloud lightning_bolt tnt falling_block arrow fireball ender_dragon wither phantom pillager vindicator ravager husk drowned stray piglin hoglin strider player npc minecart boat xp_orb ender_crystal",
    ),
    ench: ws(
      "protection fire_protection feather_falling blast_protection projectile_protection thorns respiration aqua_affinity sharpness smite bane_of_arthropods knockback fire_aspect looting efficiency silk_touch unbreaking fortune power punch flame infinity luck_of_the_sea lure mending",
    ),
    snd: ws(
      "random.levelup random.orb random.explode random.click random.toast random.anvil_land note.pling mob.enderdragon.growl mob.wither.spawn ambient.weather.thunder",
    ),
    part: ws(
      "minecraft:villager_happy minecraft:heart_particle minecraft:explosion_particle minecraft:basic_flame_particle minecraft:totem_particle minecraft:basic_smoke_particle",
    ),
    rule: ws(
      "commandblockoutput commandblocksenabled dodaylightcycle doentitydrops dofiretick doimmediaterespawn doinsomnia domobloot domobspawning dotiledrops doweathercycle drowningdamage falldamage firedamage keepinventory mobgriefing naturalregeneration pvp randomtickspeed sendcommandfeedback showcoordinates tntexplodes spawnradius",
    ),
    struct: ws(
      "village mineshaft stronghold fortress bastionremnant endcity monument mansion ruins shipwreck pillageroutpost buriedtreasure ruinedportal ancientcity",
    ),
  };
  L.item = uniq(
    ws(
      "diamond diamond_sword diamond_pickaxe diamond_axe diamond_shovel diamond_helmet diamond_chestplate diamond_leggings diamond_boots iron_ingot iron_sword iron_pickaxe iron_axe iron_helmet iron_chestplate iron_leggings iron_boots netherite_ingot netherite_sword golden_apple enchanted_golden_apple apple bread cooked_beef cooked_porkchop golden_carrot bow arrow crossbow shield trident elytra firework_rocket ender_pearl ender_eye experience_bottle splash_potion potion totem_of_undying stick stone_sword stone_pickaxe wooden_sword bucket water_bucket lava_bucket flint_and_steel compass clock map name_tag lead saddle snowball egg fishing_rod shears emerald gold_ingot redstone coal lapis_lazuli light_block",
    ).concat(L.blk),
  );
  var TM = ws("day night noon midnight sunrise sunset");
  var SP = ws(
    "x= y= z= r= rm= dx= dy= dz= scores={ tag= name= type= family= l= lm= m= c= rx= rxm= ry= rym= hasitem={",
  );
  var YN = ["true", "false"];
  L.json = [
    '{"rawtext":[{"text":"¦"}]}',
    '{"rawtext":[{"selector":"@s"}]}',
    '{"rawtext":[{"score":{"name":"@s","objective":"¦"}}]}',
    '{"rawtext":[{"translate":"¦"}]}',
  ];

  // ==========================================================================
  // 2. SUGGESTIONS DE COMMANDES (Bedrock) — grammaire et auto-complétion
  // ==========================================================================
  function allCmds() {
    return blocks.map(function (b) {
      return b.command || "";
    });
  }
  function obj() {
    var o = [];
    allCmds().forEach(function (c) {
      var m = c.match(/scoreboard\s+objectives\s+add\s+(\S+)/);
      if (m && o.indexOf(m[1]) < 0) o.push(m[1]);
    });
    return o;
  }
  function tags() {
    var t = [];
    allCmds().forEach(function (c) {
      var re = /\btag\s+\S+\s+add\s+(\S+)/g,
        m;
      while ((m = re.exec(c))) if (t.indexOf(m[1]) < 0) t.push(m[1]);
    });
    return t;
  }
  function posSpec(n) {
    var a = [];
    for (var k = 0; k < n; k++) a.push("pos");
    return a;
  }
  var SLOTS = ws(
    "slot.weapon.mainhand slot.weapon.offhand slot.armor.head slot.armor.chest slot.armor.legs slot.armor.feet slot.hotbar slot.inventory slot.enderchest",
  );
  var G = {
    say: [],
    me: [],
    tell: ["sel"],
    msg: ["sel"],
    w: ["sel"],
    tellraw: ["sel", "json"],
    titleraw: ["sel", ws("title subtitle actionbar clear reset"), "json"],
    give: ["sel", "item", ws("1 16 64"), ["0"]],
    clear: ["sel", "item", ["0"], ["1"]],
    kill: ["sel"],
    damage: ["sel", ws("1 5 10")],
    tp: ["selpos", "selpos", "pos", "pos", ws("facing ~ 0 90"), "selpos", "pos", "pos"],
    effect: ["sel", "effclr", ws("30 60 1000000"), ws("0 1 2 3"), YN],
    gamemode: ["gm", "sel"],
    tag: ["sel", ws("add remove list")],
    summon: ["ent", "pos", "pos", "pos"],
    playsound: ["snd", "sel", "pos", "pos", "pos", ["1"], ["1"], ["0"]],
    particle: ["part", "pos", "pos", "pos"],
    difficulty: [ws("peaceful easy normal hard")],
    weather: [ws("clear rain thunder query"), ws("600 6000")],
    time: [ws("set add query")],
    gamerule: ["rule"],
    setworldspawn: ["pos", "pos", "pos"],
    spawnpoint: ["sel", "pos", "pos", "pos"],
    structure: [ws("save load delete")],
    event: [["entity"], "sel"],
    function: [],
    enchant: ["sel", "ench", ws("1 2 3 5")],
    xp: [ws("1L 5L 10L 100"), "sel"],
    testfor: ["sel"],
    testforblock: ["pos", "pos", "pos", "blk"],
    ability: ["sel", ws("mayfly mute worldbuilder"), YN],
    locate: [ws("structure biome"), "struct"],
    scriptevent: [],
    kick: ["sel"],
    op: ["sel"],
    deop: ["sel"],
    list: [],
    reload: [],
    dialogue: [ws("open change")],
    music: [ws("play queue stop volume")],
    fog: ["sel", ws("push pop remove")],
    hud: ["sel", ws("hide reset")],
    loot: [ws("spawn give insert replace")],
    tickingarea: [ws("add remove list")],
    mobevent: [],
  };
  G.teleport = G.tp;
  G.setblock = function (p, i) {
    var m = ws("replace destroy keep");
    if (i <= 3) return L.pos;
    if (i === 4) return L.blk;
    if (i === 5) return m.concat(["0", "[]"]);
    return i === 6 ? m : [];
  };
  G.fill = function (p, i) {
    var m = ws("replace destroy keep hollow outline");
    if (i <= 6) return L.pos;
    if (i === 7) return L.blk;
    var r = p.indexOf("replace");
    if (r > 0) {
      return i === r + 1 ? L.blk : i === r + 2 ? ["0"] : [];
    }
    return i === 8 ? m.concat(["0"]) : i === 9 ? m : [];
  };
  G.clone = function (p, i) {
    if (i <= 9) return L.pos;
    if (i === 10) return ws("replace masked filtered");
    if (i === 11) return ws("normal force move");
    if (p[10] === "filtered") return i === 12 ? L.blk : i === 13 ? ["0"] : [];
    return [];
  };
  G.title = function (p, i) {
    if (i === 1) return L.sel;
    if (i === 2) return ws("title subtitle actionbar clear reset times");
    return p[2] === "times" && i <= 5 ? ws("10 20 70") : [];
  };
  G.camerashake = function (p, i) {
    return i === 1
      ? ws("add stop")
      : i === 2
        ? L.sel
        : i === 3
          ? ws("0.5 1")
          : i === 4
            ? ws("1 5")
            : i === 5
              ? ws("positional rotational")
              : [];
  };
  G.inputpermission = function (p, i) {
    return i === 1
      ? ws("query set")
      : i === 2
        ? L.sel
        : i === 3
          ? ws("camera movement")
          : i === 4 && p[1] === "set"
            ? ws("enabled disabled")
            : [];
  };
  G.ride = function (p, i) {
    return i === 1
      ? L.sel
      : i === 2
        ? ws("start_riding stop_riding evict_riders summon_rider summon_ride")
        : i === 3 && p[2] === "start_riding"
          ? L.sel
          : i === 4
            ? ws("teleport_ride teleport_rider")
            : i === 5
              ? ws("if_group_fits until_full")
              : [];
  };
  G.replaceitem = function (p, i) {
    if (i === 1) return ws("block entity");
    if (p[1] === "block") {
      return i <= 4
        ? L.pos
        : i === 5
          ? ["slot.container"]
          : i === 6
            ? ["0", "1", "2"]
            : i === 7
              ? L.item
              : i === 8
                ? ws("1 16 64")
                : [];
    }
    if (i === 2) return L.sel;
    if (i === 3) return SLOTS;
    var h = /hotbar|inventory|enderchest/.test(p[3] || "");
    return h ? (i === 4 ? ["0", "1", "2"] : i === 5 ? L.item : []) : i === 4 ? L.item : [];
  };
  G.scoreboard = function (p) {
    return sb(p.slice(1));
  };
  G.execute = function (p) {
    return exec(p.slice(1));
  };
  function sb(r) {
    var i = r.length;
    if (!i) return ["objectives", "players"];
    if (r[0] === "objectives") {
      if (i === 1) return ws("add remove list setdisplay");
      var s = r[1];
      if (s === "add") return i === 3 ? ["dummy"] : [];
      if (s === "remove") return i === 2 ? obj() : [];
      if (s === "setdisplay") return i === 2 ? ws("list sidebar belowname") : i === 3 ? obj() : [];
      return [];
    }
    if (r[0] === "players") {
      if (i === 1) return ws("add remove set reset list operation random test");
      var s2 = r[1];
      if (i === 2) return L.sel;
      if (s2 === "list") return [];
      if (i === 3) return obj();
      if (s2 === "reset") return [];
      if (s2 === "operation")
        return i === 4 ? ws("+= -= *= /= %= < > = ><") : i === 5 ? L.sel : i === 6 ? obj() : [];
      return i === 4
        ? ws("1 0 -1")
        : i === 5 && (s2 === "random" || s2 === "test")
          ? ws("10 *")
          : [];
    }
    return [];
  }
  var XS = ws("as at positioned rotated facing align anchored in if unless run");
  var XA = {
    as: ["sel"],
    at: ["sel"],
    positioned: posSpec(3),
    rotated: posSpec(2),
    facing: posSpec(3),
    align: [ws("x y z xy xz yz xyz")],
    anchored: [ws("eyes feet")],
    in: [ws("overworld nether the_end")],
  };
  var XAL = {
    positioned: ["as", "sel"],
    rotated: ["as", "sel"],
    facing: ["entity", "sel", ws("eyes feet")],
  };
  function expand(a) {
    if (!a) return [];
    if (typeof a !== "string") return a;
    if (a === "selpos") return L.sel.concat(L.pos);
    if (a === "effclr") return L.eff.concat(["clear"]);
    if (a === "obj") return obj();
    return L[a] || [];
  }
  function exec(q) {
    var n = q.length;
    if (n && XS.indexOf(q[0]) < 0) {
      if (n < 4) return L.pos;
      if (n === 4) return ["detect"].concat(Object.keys(G));
      if (q[4] === "detect") {
        if (n < 8) return L.pos;
        if (n === 8) return L.blk;
        if (n === 9) return ["0", "-1"];
        return opts(q.slice(10));
      }
      return opts(q.slice(4));
    }
    var i = 0;
    while (true) {
      if (i >= n) return n ? XS : XS.concat(L.sel);
      var t = q[i],
        r = n - i - 1;
      if (t === "run") return opts(q.slice(i + 1));
      if (t === "if" || t === "unless") {
        if (r === 0) return ws("entity block score blocks");
        var k = q[i + 1],
          sp;
        if (k === "score") {
          sp =
            q[i + 4] === "matches"
              ? ["sel", "obj", ws("= < > <= >= matches"), []]
              : ["sel", "obj", ws("= < > <= >= matches"), "sel", "obj"];
        } else
          sp = {
            entity: ["sel"],
            block: ["pos", "pos", "pos", "blk"],
            blocks: posSpec(9).concat([ws("all masked")]),
          }[k];
        if (!sp) return [];
        if (r - 1 < sp.length) return expand(sp[r - 1]);
        i += 2 + sp.length;
        continue;
      }
      var a = XA[t],
        al = XAL[t];
      if (!a) return [];
      if (al && q[i + 1] === al[0]) a = al;
      if (r < a.length) {
        var e = expand(a[r]);
        return r === 0 && al ? e.concat([al[0]]) : e;
      }
      i += 1 + a.length;
    }
  }
  function opts(p) {
    var i = p.length;
    if (!i) return Object.keys(G);
    var c = p[0];
    if (c === "time" && i > 1)
      return i === 2 && p[1] === "set"
        ? TM
        : i === 2 && p[1] === "query"
          ? ws("daytime gametime day")
          : [];
    if (c === "gamerule" && i === 2) return YN;
    var s = G[c];
    if (typeof s === "function") return s(p, i);
    return s ? expand(s[i - 1]) : [];
  }
  function tok(t) {
    var out = [],
      cur = "",
      d = 0,
      q = false;
    for (var i = 0; i < t.length; i++) {
      var ch = t.charAt(i);
      if (q) {
        cur += ch;
        if (ch === "\\" && i + 1 < t.length) {
          cur += t.charAt(++i);
        } else if (ch === '"') q = false;
        continue;
      }
      if (ch === '"') {
        q = true;
        cur += ch;
        continue;
      }
      if (ch === "[" || ch === "{") d++;
      else if ((ch === "]" || ch === "}") && d > 0) d--;
      if (/\s/.test(ch) && d === 0) {
        if (cur !== "") {
          out.push(cur);
          cur = "";
        }
        continue;
      }
      cur += ch;
    }
    return { done: out, cur: cur };
  }
  function selSug(cur) {
    var s = cur.slice(cur.indexOf("[") + 1),
      d = 0,
      last = 0,
      inq = false;
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '"') inq = !inq;
      if (inq) continue;
      if (ch === "{") d++;
      else if (ch === "}") d--;
      else if (ch === "," && d === 0) last = i + 1;
    }
    var seg = s.slice(last).replace(/^\s+/, ""),
      eq = seg.indexOf("=");
    if (eq < 0) return { list: ED === "java" ? SPJ : SP, piece: seg };
    var k = seg.slice(0, eq),
      v = seg.slice(eq + 1);
    if (v.charAt(0) === "{") {
      var inner = v.slice(1),
        li = inner.lastIndexOf(","),
        is = inner.slice(li + 1).replace(/^\s+/, ""),
        ie = is.indexOf("=");
      if (k === "scores") {
        if (ie < 0)
          return {
            list: obj().map(function (o) {
              return o + "=";
            }),
            piece: is,
          };
        return { list: ws("1 1.. ..5"), piece: is.slice(ie + 1) };
      }
      if (k === "hasitem") {
        if (ie < 0) return { list: ws("item= quantity= location= slot="), piece: is };
        var ik = is.slice(0, ie);
        return {
          list: ik === "item" ? L.item : ik === "location" ? SLOTS : [],
          piece: is.slice(ie + 1),
        };
      }
      return { list: [], piece: is };
    }
    if (v.charAt(0) === "!") v = v.slice(1);
    var vals =
      ED === "java"
        ? k === "type"
          ? L.ent
          : k === "gamemode"
            ? GMJ
            : k === "sort"
              ? ws("nearest furthest random arbitrary")
              : k === "tag"
                ? tags()
                : []
        : k === "type"
          ? L.ent
          : k === "m"
            ? L.gm
            : k === "tag"
              ? tags()
              : k === "family"
                ? ws("zombie skeleton monster undead arthropod illager mob")
                : [];
    return { list: vals, piece: v };
  }
  function sugg(txt) {
    var m = txt.match(/^(\s*\/?)([\s\S]*)$/),
      t = tok(m[2]),
      cur = t.cur,
      list,
      piece = cur;
    if (/^@[a-z]+\[/.test(cur) && cur.slice(-1) !== "]") {
      var r = selSug(cur);
      list = r.list;
      piece = r.piece;
    } else list = ED === "java" ? optsJ(t.done) : opts(t.done);
    var n = function (s) {
        return s.replace(/^minecraft:/, "").replace("¦", "");
      },
      c = n(piece),
      pre = [],
      inc = [];
    list.forEach(function (o) {
      var x = n(o);
      if (x.indexOf(c) === 0) pre.push(o);
      else if (c && x.indexOf(c) > 0) inc.push(o);
    });
    return { list: pre.concat(inc).slice(0, 30), start: txt.length - piece.length, cur: piece };
  }
  ws(
    "alwaysday daylock immutableworld permission ban allowlist whitelist connect transfer wsserver save stop changesetting clearspawnpoint setmaxplayers testforblocks volume worldbuilder gametest stopsound camera help toggledownfall",
  ).forEach(function (k) {
    if (!G[k]) G[k] = [];
  });

  // ==========================================================================
  // 3. VALIDATION DES COMMANDES (Bedrock) — motifs, tests, messages d'erreur
  // ==========================================================================
  var TY = ws(
    "sel pos int num rv bool word text json blk item ent eff ench bdata rule range cmd nbt",
  );
  var AL = { gm: "survival|creative|adventure|spectator|default|s|c|a|d|0|1|2|5" };
  var TL = {
    sel: "un joueur ou sélecteur (@a, @p…)",
    pos: "des coordonnées (x y z)",
    int: "un nombre entier",
    num: "un nombre",
    rv: "une rotation",
    bool: "true ou false",
    word: "une valeur",
    text: "un texte",
    json: 'un JSON {"rawtext":[…]}',
    blk: "un bloc",
    item: "un item",
    ent: "une entité",
    eff: "un effet",
    ench: "un enchantement",
    bdata: "une data ou des états de bloc",
    rule: "une règle de jeu",
    range: "une plage (ex: 1..5)",
    cmd: "une commande",
  };
  var JAVA = ws(
    "data attribute bossbar team forceload advancement datapack item recipe trigger spreadplayers publish debug fillbiome place return random worldborder setidletimeout locatebiome loot defaultgamemode",
  );
  var JXS = ws("store on summon");
  var JIF = ws("data predicate biome dimension function loaded");
  var RULES = L.rule.concat(
    ws(
      "dolimitedcrafting freezedamage playerssleepingpercentage recipesunlock respawnblocksexplode showbordereffect showdeathmessages tntexplosiondropdecay projectilescanbreakblocks allowdestructiveobjects allowmobs",
    ),
  );
  var EFFS = L.eff.concat(ws("trial_omen wind_charged weaving oozing infested raid_omen"));
  var BK = ws(
    "x y z r rm dx dy dz scores tag name type family l lm m c rx rxm ry rym hasitem haspermission",
  );
  var JK = {
    limit: "c=",
    sort: "c= (valeur négative pour les plus éloignés)",
    gamemode: "m=",
    level: "l= / lm=",
    distance: "r= / rm=",
    x_rotation: "rx= / rxm=",
    y_rotation: "ry= / rym=",
    team: "tag=",
    nbt: "",
    advancements: "",
    predicate: "",
  };
  var V = {
    say: "text",
    me: "text",
    tell: "sel text",
    msg: "sel text",
    w: "sel text",
    tellraw: "sel json",
    titleraw: ["sel clear|reset", "sel title|subtitle|actionbar json", "sel times int int int"],
    title: ["sel clear|reset", "sel title|subtitle|actionbar text", "sel times int int int"],
    give: "sel item int? bdata?",
    clear: "sel? item? bdata? int?",
    kill: "sel?",
    damage: "sel int word? word?",
    tp: [
      "sel",
      "sel sel",
      "pos rv? rv?",
      "pos facing pos",
      "pos facing sel",
      "sel pos rv? rv?",
      "sel pos facing pos",
      "sel pos facing sel",
    ],
    effect: ["sel clear", "sel eff int? int? bool?"],
    gamemode: "gm sel?",
    tag: ["sel list", "sel add|remove word"],
    summon: "ent pos? rv? rv? word? word?",
    playsound: "word sel? pos? num? num? num?",
    particle: "word pos?",
    difficulty: "peaceful|easy|normal|hard|p|e|n|h|0|1|2|3",
    weather: "clear|rain|thunder|query int?",
    time: [
      "set day|night|noon|midnight|sunrise|sunset|midday|int",
      "add int",
      "query daytime|gametime|day",
    ],
    gamerule: "rule bool|int?",
    setworldspawn: "pos?",
    spawnpoint: "sel? pos?",
    structure: [
      "save word pos pos bool? word? bool? bool?",
      "load word pos word? word? bool? bool? bool? bool?",
      "delete word",
    ],
    event: "entity sel word",
    enchant: "sel word int?",
    xp: "word sel?",
    testfor: "sel",
    testforblock: "pos blk bdata?",
    ability: "sel word bool?",
    locate: ["structure word", "biome word"],
    scriptevent: "word text?",
    function: "word",
    kick: "sel text?",
    op: "sel",
    deop: "sel",
    list: "",
    reload: "",
    setblock: "pos blk bdata? replace|destroy|keep?",
    fill: [
      "pos pos blk bdata? replace blk bdata?",
      "pos pos blk bdata? destroy|keep|hollow|outline?",
    ],
    clone: [
      "pos pos pos replace|masked? normal|force|move?",
      "pos pos pos filtered normal|force|move blk bdata?",
    ],
    camerashake: ["add sel num? num? word?", "stop sel?"],
    inputpermission: ["query sel word", "set sel word enabled|disabled"],
    ride: [
      "sel start_riding sel word? word?",
      "sel stop_riding",
      "sel evict_riders",
      "sel summon_rider word word? word?",
      "sel summon_ride word word? word?",
    ],
    fog: ["sel push word word", "sel pop word", "sel remove word"],
    hud: "sel hide|reset word?",
    scoreboard: [
      "objectives add word dummy text?",
      "objectives remove word",
      "objectives list",
      "objectives setdisplay list|sidebar|belowname word? ascending|descending?",
      "players add|remove|set sel word int",
      "players reset sel word?",
      "players list sel?",
      "players operation sel word +=|-=|*=|/=|%=|<|>|=|>< sel word",
      "players random sel word int int",
      "players test sel word int|* int|*",
    ],
    execute: "",
  };
  var IFS = [
    "entity sel",
    "block pos blk bdata?",
    "blocks pos pos pos all|masked",
    "score sel word <|<=|=|>=|> sel word",
    "score sel word matches range",
  ];
  var XV = {
    as: ["sel"],
    at: ["sel"],
    positioned: ["as sel", "pos"],
    rotated: ["as sel", "rv rv"],
    facing: ["entity sel eyes|feet?", "pos"],
    align: ["word"],
    anchored: ["eyes|feet"],
    in: ["overworld|nether|the_end"],
    if: IFS,
    unless: IFS,
  };
  var PC = {},
    WARNS = [];
  function pat(s) {
    return (
      PC[s] ||
      (PC[s] = s
        .split(" ")
        .filter(Boolean)
        .map(function (e) {
          var o = e.length > 1 && e.slice(-1) === "?";
          if (o) e = e.slice(0, -1);
          return { t: AL[e] || e, o: o };
        }))
    );
  }
  function lab(t) {
    return t
      .split("|")
      .map(function (a) {
        return TL[a] || a;
      })
      .slice(0, 8)
      .join(" / ");
  }
  function E(m, i, j, w) {
    return { lvl: w ? "warn" : "err", msg: m, i: i, j: j };
  }
  function Wn(m, i, j) {
    if (!WARNS.length) WARNS.push(E(m, i, j, 1));
  }
  function lev(a, b) {
    var m = [],
      i,
      j;
    for (i = 0; i <= a.length; i++) m[i] = [i];
    for (j = 1; j <= b.length; j++) m[0][j] = j;
    for (i = 1; i <= a.length; i++)
      for (j = 1; j <= b.length; j++)
        m[i][j] = Math.min(
          m[i - 1][j] + 1,
          m[i][j - 1] + 1,
          m[i - 1][j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1),
        );
    return m[a.length][b.length];
  }
  function near(x, l) {
    var b = null,
      d = x.length <= 4 ? 2 : 3;
    l.forEach(function (o) {
      var q = lev(x, o);
      if (q < d) {
        d = q;
        b = o;
      }
    });
    return b;
  }
  function tk2(str, base) {
    var out = [],
      cur = "",
      st = 0,
      d = 0,
      q = false;
    for (var i = 0; i < str.length; i++) {
      var ch = str.charAt(i);
      if (q) {
        cur += ch;
        if (ch === "\\" && i + 1 < str.length) cur += str.charAt(++i);
        else if (ch === '"') q = false;
        continue;
      }
      if (/\s/.test(ch) && d === 0) {
        if (cur !== "") {
          out.push({ s: cur, i: base + st, j: base + i });
          cur = "";
        }
        continue;
      }
      if (cur === "") st = i;
      if (ch === '"') {
        q = true;
        cur += ch;
        continue;
      }
      if (ch === "[" || ch === "{") d++;
      else if ((ch === "]" || ch === "}") && d > 0) d--;
      cur += ch;
    }
    if (cur !== "") {
      var o = { s: cur, i: base + st, j: base + str.length };
      if (q || d > 0) {
        o.u = 1;
        o.uq = q;
      }
      out.push(o);
    }
    return out;
  }
  function splitTop(s) {
    var a = [],
      d = 0,
      q = false,
      c = "";
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i);
      if (ch === '"') q = !q;
      if (!q) {
        if (ch === "{" || ch === "[") d++;
        else if (ch === "}" || ch === "]") d--;
        else if (ch === "," && d === 0) {
          a.push(c);
          c = "";
          continue;
        }
      }
      c += ch;
    }
    a.push(c);
    return a;
  }
  var NUM = /^-?(\d+\.?\d*|\.\d+)$/,
    INT = /^-?\d+$/;
  function selTest(s) {
    if (s.charAt(0) === '"')
      return s.length > 1 && s.slice(-1) === '"' ? null : "Nom de joueur : guillemet non fermé";
    if (s.charAt(0) !== "@")
      return /^[A-Za-z0-9_\-. ]+$/.test(s)
        ? null
        : "Nom de joueur invalide '" + s + "' (utilise un nom ou un sélecteur @a, @e, @p, @r, @s)";
    var m = s.match(/^@([a-zA-Z_]*)(?:\[([\s\S]*)\])?$/);
    if (!m)
      return s.indexOf("[") > 0
        ? "Sélecteur mal formé : crochet ] manquant ou texte après le ]"
        : "Sélecteur invalide '" + s + "'";
    if (ws("a e p r s initiator").indexOf(m[1]) < 0)
      return "Sélecteur '@" + m[1] + "' inconnu (@a @e @p @r @s @initiator)";
    if (m[2] === undefined) return null;
    var ps = splitTop(m[2]);
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i].trim();
      if (p === "") return "Paramètre vide dans le sélecteur (virgule en trop ?)";
      var eq = p.indexOf("=");
      if (eq < 0) return "Paramètre '" + p + "' sans valeur (attendu clé=valeur)";
      var k = p.slice(0, eq).trim(),
        v = p.slice(eq + 1).trim();
      if (JK.hasOwnProperty(k))
        return "'" + k + "=' n'existe qu'en Java" + (JK[k] ? " — en Bedrock utilise " + JK[k] : "");
      if (BK.indexOf(k) < 0)
        return (
          "Paramètre de sélecteur inconnu '" +
          k +
          "' (Bedrock : " +
          BK.slice(0, 12).join(", ") +
          "…)"
        );
      if (v === "") return "Valeur manquante pour '" + k + "='";
      if ((k === "x" || k === "y" || k === "z") && !/^~?-?(\d+\.?\d*|\.\d+)?$/.test(v))
        return "'" + k + "=' attend un nombre ou ~ (reçu '" + v + "')";
      if (/^(r|rm|dx|dy|dz|rx|rxm|ry|rym)$/.test(k) && !NUM.test(v))
        return "'" + k + "=' attend un nombre (reçu '" + v + "')";
      if (/^(l|lm|c)$/.test(k) && !INT.test(v))
        return "'" + k + "=' attend un entier (reçu '" + v + "')";
      if (k === "m" && !/^!?(survival|creative|adventure|spectator|default|s|c|a|d|\d)$/i.test(v))
        return "'m=' invalide '" + v + "' (survival, creative, adventure, s, c, a…)";
      if (k === "type" && !/^!?[a-z0-9_.:]+$/i.test(v)) return "'type=' invalide '" + v + "'";
      if (k === "scores") {
        if (v.charAt(0) !== "{" || v.slice(-1) !== "}")
          return "'scores=' attend {objectif=valeur,…}";
        var sc = splitTop(v.slice(1, -1));
        for (var x = 0; x < sc.length; x++) {
          if (
            !/^\s*[^=\s]+\s*=\s*!?(-?\d+)?(\.\.)?(-?\d+)?\s*$/.test(sc[x]) ||
            /=\s*!?(\.\.)?\s*$/.test(sc[x])
          )
            return "Score invalide '" + sc[x].trim() + "' (ex: kills=1, kills=1.., kills=..5)";
        }
      }
    }
    return null;
  }
  function jsonTest(s) {
    var o;
    try {
      o = JSON.parse(s);
    } catch (e) {
      return "JSON invalide : " + e.message;
    }
    if (!o || typeof o !== "object" || Array.isArray(o))
      return 'Le JSON doit être un objet {"rawtext":[…]}';
    if (!("rawtext" in o))
      return o.text !== undefined || o.translate !== undefined
        ? 'Java : en Bedrock le JSON est {"rawtext":[{"text":"…"}]}, pas {"text":"…"}'
        : 'Il manque la clé "rawtext"';
    if (!Array.isArray(o.rawtext)) return '"rawtext" doit être une liste [ ]';
    for (var i = 0; i < o.rawtext.length; i++) {
      var it = o.rawtext[i];
      if (!it || typeof it !== "object") return "rawtext[" + i + "] doit être un objet";
      for (var k in it) {
        if (!/^(text|translate|with|score|selector)$/.test(k))
          return (
            "'" +
            k +
            "' n'existe pas dans rawtext" +
            (/^(color|bold|italic|underlined|extra|clickEvent|hoverEvent)$/.test(k)
              ? " Bedrock (Java uniquement) — utilise les codes § dans le texte"
              : "")
          );
      }
      if (
        it.score &&
        (typeof it.score !== "object" ||
          it.score.name === undefined ||
          it.score.objective === undefined)
      )
        return '"score" a besoin de "name" et "objective"';
    }
    return null;
  }
  function bdataTest(s) {
    if (INT.test(s)) return null;
    if (s.charAt(0) !== "[" || s.slice(-1) !== "]")
      return 'attendu une data (nombre) ou des états de bloc ["clé"=valeur]';
    var ps = splitTop(s.slice(1, -1));
    for (var i = 0; i < ps.length; i++) {
      if (ps[i].trim() === "" && ps.length === 1) return null;
      if (!/^\s*"[a-z0-9_:]+"\s*=\s*("[^"]*"|-?\d+|true|false)\s*$/.test(ps[i]))
        return (
          "état de bloc invalide '" +
          ps[i].trim() +
          '\' — Bedrock : ["clé"=valeur] (clé entre guillemets)'
        );
    }
    return null;
  }
  function identTest(t, s, o) {
    if (ED === "java") {
      var cj = s.replace(/^#/, "").replace(/[\[{][\s\S]*$/, "");
      if (!/^[a-z0-9_]+(:[a-z0-9_.\/]+)?$/i.test(cj)) return "Identifiant invalide '" + cj + "'";
      s = cj;
    }
    var b = s.replace(/^minecraft:/, "");
    if (s.indexOf("{") > 0 && (s.indexOf("[") < 0 || s.indexOf("{") < s.indexOf("[")))
      return "Les données NBT {…} n'existent qu'en Java Edition";
    if (s.indexOf("[") > 0)
      return (
        "Java : états de bloc collés (" +
        s.slice(s.indexOf("[")) +
        '). En Bedrock, écris le nom puis un espace et ["clé"=valeur] ou un numéro de data'
      );
    if (s.indexOf("{") >= 0) return "Les données NBT {…} n'existent qu'en Java Edition";
    if (!/^[a-z0-9_]+(:[a-z0-9_.]+)?$/i.test(s)) return "Identifiant invalide '" + s + "'";
    var l =
        t === "blk"
          ? L.blk.concat(L.item)
          : t === "item"
            ? L.item
            : t === "ent"
              ? L.ent
              : t === "eff"
                ? EFFS
                : L.ench,
      lc = b.toLowerCase();
    if (l.indexOf(lc) < 0 && !/^\d+$/.test(lc)) {
      var n = near(lc, l);
      if (n)
        Wn(
          { blk: "Bloc", item: "Item", ent: "Entité", eff: "Effet", ench: "Enchantement" }[t] +
            " '" +
            b +
            "' inconnu — vouliez-vous dire '" +
            n +
            "' ?",
          o.i,
          o.j,
        );
      else if (t === "eff") Wn("Effet '" + b + "' inconnu en Bedrock", o.i, o.j);
    }
    return null;
  }
  function test(t, tk, k, raw, base) {
    var o = tk[k],
      s = o.s,
      m;
    if (o.u && t !== "text")
      return E((o.uq ? "Guillemet" : "Crochet ou accolade") + " non fermé", o.i, o.j);
    if (t.indexOf("|") >= 0 || TY.indexOf(t) < 0) {
      var al = t.split("|");
      for (var q = 0; q < al.length; q++) {
        var a = al[q];
        if (TY.indexOf(a) >= 0) {
          if (!test(a, tk, k, raw, base)) return null;
        } else if (a.toLowerCase() === s.toLowerCase()) return null;
      }
      var li = al.filter(function (a) {
        return TY.indexOf(a) < 0;
      });
      return E(
        "'" +
          s +
          "' invalide" +
          (li.length
            ? " — attendu : " + li.slice(0, 8).join(", ") + (li.length > 8 ? "…" : "")
            : ""),
        o.i,
        o.j,
      );
    }
    if (t === "pos") {
      var ok = false,
        fam = null;
      for (var x = 0; x < 3; x++) {
        var c = tk[k + x];
        if (!c) {
          var e0 = E("Il manque des coordonnées (x y z)", base + raw.length, base + raw.length);
          e0.hard = x > 0;
          return e0;
        }
        if (!/^([~^](-?(\d+\.?\d*|\.\d+))?|-?(\d+\.?\d*|\.\d+))$/.test(c.s)) {
          var e1 = E("Coordonnée invalide '" + c.s + "' (nombre, ~ ou ^)", c.i, c.j);
          e1.hard = x > 0;
          return e1;
        }
        if (c.s.charAt(0) === "^") fam = fam === null || fam === "^" ? "^" : "x";
        else if (fam === "^") fam = "x";
      }
      if (fam === "x") {
        var em = E(
          "Impossible de mélanger ^ (local) avec des coordonnées ~ ou absolues",
          tk[k].i,
          tk[k + 2].j,
        );
        em.hard = 1;
        return em;
      }
      return null;
    }
    if (t === "sel") {
      m = ED === "java" ? selTestJ(s) : selTest(s);
      return m ? E(m, o.i, o.j) : null;
    }
    if (t === "nbt") return s.charAt(0) === "{" ? null : E("NBT attendu : {…}", o.i, o.j);
    if (t === "int")
      return INT.test(s) ? null : E("Nombre entier attendu, reçu '" + s + "'", o.i, o.j);
    if (t === "num") return NUM.test(s) ? null : E("Nombre attendu, reçu '" + s + "'", o.i, o.j);
    if (t === "rv")
      return /^~?-?(\d+\.?\d*|\.\d+)?$/.test(s)
        ? null
        : E("Rotation invalide '" + s + "' (nombre ou ~)", o.i, o.j);
    if (t === "bool")
      return s === "true" || s === "false"
        ? null
        : E("true ou false attendu, reçu '" + s + "'", o.i, o.j);
    if (t === "range")
      return /^!?(-?\d+)?(\.\.)?(-?\d+)?$/.test(s) && s.replace("!", "") !== ""
        ? null
        : E("Plage invalide '" + s + "' (ex: 1, 1.., ..5, 1..5)", o.i, o.j);
    if (t === "json") {
      m = ED === "java" ? jsonTestJ(s) : jsonTest(s);
      return m ? E(m, o.i, o.j) : null;
    }
    if (t === "bdata") {
      m = bdataTest(s);
      return m ? E(m, o.i, o.j) : null;
    }
    if (t === "rule") {
      if (ED === "java") {
        if (RULESJ.indexOf(s) < 0) {
          var nj = near(s, RULESJ);
          Wn(
            "Règle '" + s + "' inconnue" + (nj ? " — vouliez-vous dire '" + nj + "' ?" : ""),
            o.i,
            o.j,
          );
        }
        return null;
      }
      var rl = s.toLowerCase();
      if (RULES.indexOf(rl) < 0) {
        var nr = near(rl, RULES);
        Wn(
          "Règle '" + s + "' inconnue" + (nr ? " — vouliez-vous dire '" + nr + "' ?" : ""),
          o.i,
          o.j,
        );
      }
      return null;
    }
    if (t === "word") {
      return ED !== "java" && s.charAt(0) === "{"
        ? E("Les données NBT {…} n'existent qu'en Java Edition", o.i, o.j)
        : null;
    }
    m = identTest(t, s, o);
    return m ? E(m, o.i, o.j) : null;
  }
  function run(P, tk, k, raw, base, part) {
    for (var x = 0; x < P.length; x++) {
      var e = P[x];
      if (k >= tk.length) {
        if (e.o) continue;
        return {
          k: k,
          err: E("Argument manquant : " + lab(e.t), base + raw.length, base + raw.length),
        };
      }
      if (e.t === "text") {
        k = tk.length;
        continue;
      }
      if (e.t === "cmd") {
        return { k: tk.length, err: vcmd(raw.slice(tk[k].i - base), tk[k].i) };
      }
      var r = test(e.t, tk, k, raw, base);
      if (!r) {
        k += e.t === "pos" ? 3 : 1;
        continue;
      }
      if (e.o && !r.hard && !(e.t === "sel" && tk[k].s.charAt(0) === "@")) continue;
      return { k: k, err: r };
    }
    if (!part && k < tk.length) {
      var te = E("Trop d'arguments : '" + tk[k].s + "' en trop", tk[k].i, tk[tk.length - 1].j);
      te.many = 1;
      return { k: k, err: te };
    }
    return { k: k, err: null };
  }
  function alt(l, tk, k, raw, base, part) {
    var best = null;
    for (var x = 0; x < l.length; x++) {
      WARNS.length = 0;
      var r = run(pat(l[x]), tk, k, raw, base, part);
      if (!r.err) return r;
      r.sc = r.k + (r.err.many ? 0 : 0.5) + (r.err.hard ? 0.25 : 0);
      if (!best || r.sc > best.sc) best = r;
    }
    return best;
  }
  function vexec(tk, str, base) {
    var n = tk.length,
      end = base + str.length;
    if (n < 2) return E("Argument manquant : sous-commande (as, at, if, run…)", end, end);
    if (XS.indexOf(tk[1].s) < 0) {
      if (JXS.indexOf(tk[1].s) >= 0)
        return E("'execute " + tk[1].s + "' n'existe qu'en Java Edition", tk[1].i, tk[1].j);
      return alt(["sel pos cmd", "sel pos detect pos blk int cmd"], tk, 1, str, base, false).err;
    }
    var k = 1;
    while (true) {
      if (k >= n) return E("Argument manquant : sous-commande ou run", end, end);
      var s = tk[k].s;
      if (s === "run") return run(pat("cmd"), tk, k + 1, str, base, false).err;
      if (JXS.indexOf(s) >= 0)
        return E("'execute " + s + "' n'existe qu'en Java Edition", tk[k].i, tk[k].j);
      var sp = XV[s];
      if (!sp) {
        var nr = near(s, XS);
        return E(
          "Sous-commande execute inconnue '" +
            s +
            "'" +
            (nr
              ? " — vouliez-vous dire '" + nr + "' ?"
              : " (as, at, positioned, rotated, facing, align, anchored, in, if, unless, run)"),
          tk[k].i,
          tk[k].j,
        );
      }
      if ((s === "if" || s === "unless") && tk[k + 1] && JIF.indexOf(tk[k + 1].s) >= 0)
        return E(
          "'execute " + s + " " + tk[k + 1].s + "' n'existe qu'en Java Edition",
          tk[k + 1].i,
          tk[k + 1].j,
        );
      var r = alt(sp, tk, k + 1, str, base, true);
      if (r.err) return r.err;
      k = r.k;
    }
  }
  function vcmd(str, base) {
    var tk = tk2(str, base);
    if (!tk.length) return E("Argument manquant : une commande", base, base);
    var c = tk[0].s,
      lc = c.toLowerCase();
    if (ED === "java") return vcmdJ(tk, str, base);
    if (!(lc in V) && !(lc in G)) {
      if (JAVA.indexOf(lc) >= 0)
        return E(
          "'/" + c + "' n'existe pas en Bedrock (commande Java uniquement)",
          tk[0].i,
          tk[0].j,
        );
      var n = near(lc, Object.keys(V).concat(Object.keys(G)));
      return E(
        "Commande inconnue '" + c + "'" + (n ? " — vouliez-vous dire '" + n + "' ?" : ""),
        tk[0].i,
        tk[0].j,
      );
    }
    if (!(lc in V)) return null;
    if (JAVA.indexOf(lc) >= 0) return E("'/" + c + "' n'existe pas en Bedrock", tk[0].i, tk[0].j);
    if (lc === "effect" && tk[1] && tk[1].s === "give")
      return E(
        "Java : en Bedrock, /effect <joueur> <effet> [secondes] [niveau] [particules] — sans « give »",
        tk[1].i,
        tk[1].j,
      );
    if (
      lc === "playsound" &&
      tk[2] &&
      /^(master|music|record|weather|block|hostile|neutral|player|ambient|voice)$/.test(tk[2].s)
    )
      return E(
        "Java : pas de catégorie de son en Bedrock — /playsound <son> [joueur] [pos] [volume] [pitch]",
        tk[2].i,
        tk[2].j,
      );
    if (lc === "title" && tk[3] && tk[3].s.charAt(0) === "{")
      return E(
        "Bedrock : /title prend du texte brut. Utilise /titleraw pour du JSON rawtext",
        tk[3].i,
        tk[3].j,
      );
    if (lc === "execute") return vexec(tk, str, base);
    var sp = V[lc],
      r = alt(Array.isArray(sp) ? sp : [sp], tk, 1, str, base, false);
    return r.err;
  }
  function vres(raw) {
    if (!raw || !raw.trim()) return null;
    WARNS.length = 0;
    var lead = raw.match(/^\s*\/?\s*/)[0].length,
      er;
    try {
      er = vcmd(raw.slice(lead), lead);
    } catch (x) {
      return null;
    }
    return er || WARNS[0] || null;
  }
  function vshow(el, raw) {
    el.textContent = "";
    if (!raw || !raw.trim()) {
      el.className = "vmsg";
      return;
    }
    var r = vres(raw);
    if (!r) {
      el.className = "vmsg ok";
      el.textContent = "✓ Commande " + (ED === "java" ? "Java" : "Bedrock") + " valide";
      return;
    }
    el.className = "vmsg " + (r.lvl === "err" ? "er" : "wr");
    var h = document.createElement("div");
    h.textContent = (r.lvl === "err" ? "✗ " : "⚠ ") + r.msg;
    el.appendChild(h);
    var c = document.createElement("code"),
      i = Math.min(r.i, raw.length),
      j = Math.max(i, Math.min(r.j, raw.length));
    c.appendChild(document.createTextNode((i > 25 ? "…" : "") + raw.slice(Math.max(0, i - 25), i)));
    var bb = document.createElement("b");
    bb.textContent = raw.slice(i, j) || " ⟵ ici";
    c.appendChild(bb);
    c.appendChild(document.createTextNode(raw.slice(j, j + 15) + (j + 15 < raw.length ? "…" : "")));
    el.appendChild(c);
  }

  // ==========================================================================
  // 4. SUPPORT JAVA EDITION — suggestions et validation spécifiques à Java
  // ==========================================================================
  var ED = "bedrock";
  try {
    var se = localStorage.getItem("cbs-ed");
    if (se === "java" || se === "bedrock") ED = se;
  } catch (e) {}
  var JBED = ws(
    "camerashake inputpermission ability event hud mobevent tickingarea dialogue scriptevent testfor testforblock testforblocks alwaysday daylock immutableworld worldbuilder gametest permission setmaxplayers allowlist wsserver connect transfer volume fog music changesetting clearspawnpoint toggledownfall",
  );
  var RULESJ = ws(
    "announceAdvancements commandBlockOutput disableElytraMovementCheck doDaylightCycle doEntityDrops doFireTick doImmediateRespawn doInsomnia doLimitedCrafting doMobLoot doMobSpawning doPatrolSpawning doTileDrops doTraderSpawning doWeatherCycle drowningDamage fallDamage fireDamage forgiveDeadPlayers freezeDamage keepInventory logAdminCommands maxCommandChainLength maxEntityCramming mobGriefing naturalRegeneration playersSleepingPercentage randomTickSpeed reducedDebugInfo sendCommandFeedback showDeathMessages spawnRadius spectatorsGenerateChunks universalAnger",
  );
  var SPJ = ws(
    "x= y= z= distance= dx= dy= dz= x_rotation= y_rotation= scores={ tag= team= name= type= predicate= nbt= level= gamemode= advancements={ limit= sort=",
  );
  var GMJ = ws("survival creative adventure spectator");
  L.jsonJ = [
    '{"text":"¦"}',
    '{"text":"¦","color":"red"}',
    '{"selector":"@s"}',
    '{"score":{"name":"@s","objective":"¦"}}',
    '["",{"text":"¦"}]',
  ];
  var IFJ = [
    "entity sel",
    "block pos blk",
    "blocks pos pos pos all|masked",
    "score sel word <|<=|=|>=|> sel word",
    "score sel word matches range",
    "data entity sel word",
    "data block pos word",
    "data storage word word",
    "predicate word",
    "biome pos word",
    "dimension word",
    "function word",
    "loaded pos",
  ];
  var XVJ = {
    as: ["sel"],
    at: ["sel"],
    positioned: ["as sel", "over word", "pos"],
    rotated: ["as sel", "rv rv"],
    facing: ["entity sel eyes|feet", "pos"],
    align: ["word"],
    anchored: ["eyes|feet"],
    in: ["word"],
    on: ["word"],
    summon: ["ent"],
    store: [
      "result|success score sel word",
      "result|success bossbar word value|max",
      "result|success entity sel word word word? num?",
      "result|success storage word word word? num?",
      "result|success block pos word word word? num?",
    ],
    if: IFJ,
    unless: IFJ,
  };
  var VJ = {
    say: "text",
    me: "text",
    tell: "sel text",
    msg: "sel text",
    w: "sel text",
    tellraw: "sel json",
    title: ["sel clear|reset", "sel title|subtitle|actionbar json", "sel times int int int"],
    give: "sel item int?",
    clear: "sel? item? int?",
    kill: "sel?",
    damage: "sel num word? text?",
    tp: [
      "sel",
      "pos",
      "sel sel",
      "sel pos",
      "pos rv rv",
      "sel pos rv rv",
      "sel pos facing pos",
      "sel pos facing entity sel eyes|feet?",
      "pos facing pos",
    ],
    effect: ["give sel eff int|infinite? int? bool?", "clear sel? eff?"],
    gamemode: "survival|creative|adventure|spectator sel?",
    tag: ["sel list", "sel add|remove word"],
    summon: "ent pos? nbt?",
    playsound:
      "word master|music|record|weather|block|hostile|neutral|player|ambient|voice sel? pos? num? num? num?",
    particle: "word pos? pos? num? int? force|normal? sel?",
    difficulty: "peaceful|easy|normal|hard",
    weather: "clear|rain|thunder int?",
    time: ["set day|night|noon|midnight|int", "add int", "query daytime|gametime|day"],
    gamerule: "rule bool|int?",
    setworldspawn: "pos? rv?",
    spawnpoint: "sel? pos? rv?",
    setblock: "pos blk destroy|keep|replace?",
    fill: ["pos pos blk replace blk?", "pos pos blk destroy|keep|hollow|outline?"],
    clone: [
      "pos pos pos replace|masked? normal|force|move?",
      "pos pos pos filtered blk normal|force|move?",
    ],
    enchant: "sel word int?",
    xp: ["add|set sel int points|levels?", "query sel points|levels"],
    function: "word",
    kick: "sel text?",
    op: "sel",
    deop: "sel",
    list: "word?",
    reload: "",
    seed: "",
    locate: "structure|biome|poi word",
    stopsound: "sel word? word?",
    defaultgamemode: "survival|creative|adventure|spectator",
    stop: "",
    scoreboard: [
      "objectives add word word text?",
      "objectives remove word",
      "objectives list",
      "objectives setdisplay word word?",
      "players add|remove|set sel word int",
      "players reset sel word?",
      "players list sel?",
      "players enable sel word",
      "players get sel word",
      "players operation sel word +=|-=|*=|/=|%=|<|>|=|>< sel word",
    ],
    team: [
      "add word text?",
      "remove word",
      "empty word",
      "join word sel?",
      "leave sel",
      "list word?",
      "modify word word text?",
    ],
    bossbar: ["add word json", "remove word", "list", "set word word text?", "get word word"],
    data: [
      "get entity|block|storage word word? num?",
      "merge entity|block|storage word nbt",
      "modify text",
      "remove entity|block|storage word word",
    ],
    attribute: "sel word get|base|modifier text?",
    advancement: "grant|revoke sel text",
    item: "replace|modify text",
    forceload: "add|remove|query text?",
    worldborder: "text",
    datapack: "text",
    recipe: "give|take sel text",
    trigger: "word text?",
    spreadplayers: "num num num num bool sel",
    whitelist: "add|remove|list|on|off|reload sel?",
    ban: "sel text?",
    pardon: "sel",
    place: "text",
    random: "text",
    return: "text",
    fillbiome: "pos pos word",
    execute: "",
  };
  VJ.teleport = VJ.tp;
  var JKB = {
    c: "limit=",
    m: "gamemode=",
    r: "distance=..N",
    rm: "distance=N..",
    l: "level=N..",
    lm: "level=..N",
    rx: "x_rotation=",
    rxm: "x_rotation=",
    ry: "y_rotation=",
    rym: "y_rotation=",
    family: "type= ou tag=",
    hasitem: "nbt= ou predicate=",
    haspermission: "predicate=",
  };
  var BKJ = ws(
    "x y z distance dx dy dz x_rotation y_rotation scores tag team name type predicate nbt level gamemode advancements limit sort",
  );
  function selTestJ(s) {
    if (s.charAt(0) === '"')
      return s.length > 1 && s.slice(-1) === '"' ? null : "Nom de joueur : guillemet non fermé";
    if (s.charAt(0) !== "@")
      return /^[A-Za-z0-9_\-. ]+$/.test(s)
        ? null
        : "Nom de joueur invalide '" +
            s +
            "' (utilise un nom ou un sélecteur @a, @e, @p, @r, @s, @n)";
    var m = s.match(/^@([a-zA-Z_]*)(?:\[([\s\S]*)\])?$/);
    if (!m)
      return s.indexOf("[") > 0
        ? "Sélecteur mal formé : crochet ] manquant ou texte après le ]"
        : "Sélecteur invalide '" + s + "'";
    if (ws("a e p r s n").indexOf(m[1]) < 0)
      return "Sélecteur '@" + m[1] + "' inconnu (@a @e @p @r @s @n)";
    if (m[2] === undefined) return null;
    var ps = splitTop(m[2]),
      RG = /^!?(-?\d+(\.\d+)?)?(\.\.)?(-?\d+(\.\d+)?)?$/;
    for (var i = 0; i < ps.length; i++) {
      var p = ps[i].trim();
      if (p === "") return "Paramètre vide dans le sélecteur (virgule en trop ?)";
      var eq = p.indexOf("=");
      if (eq < 0) return "Paramètre '" + p + "' sans valeur (attendu clé=valeur)";
      var k = p.slice(0, eq).trim(),
        v = p.slice(eq + 1).trim();
      if (JKB.hasOwnProperty(k))
        return "'" + k + "=' n'existe qu'en Bedrock — en Java utilise " + JKB[k];
      if (BKJ.indexOf(k) < 0)
        return (
          "Paramètre de sélecteur inconnu '" + k + "' (Java : " + BKJ.slice(0, 12).join(", ") + "…)"
        );
      if (v === "") return "Valeur manquante pour '" + k + "='";
      if ((k === "x" || k === "y" || k === "z") && !/^~?-?(\d+\.?\d*|\.\d+)?$/.test(v))
        return "'" + k + "=' attend un nombre ou ~ (reçu '" + v + "')";
      if (/^(dx|dy|dz)$/.test(k) && !NUM.test(v))
        return "'" + k + "=' attend un nombre (reçu '" + v + "')";
      if (
        /^(distance|level|x_rotation|y_rotation)$/.test(k) &&
        (!RG.test(v) || v.replace("!", "") === "")
      )
        return "'" + k + "=' attend un nombre ou une plage (ex: 5, ..5, 1..5), reçu '" + v + "'";
      if (k === "limit" && !/^[1-9]\d*$/.test(v))
        return "'limit=' attend un entier ≥ 1 (reçu '" + v + "')";
      if (k === "sort" && !/^(nearest|furthest|random|arbitrary)$/.test(v))
        return "'sort=' : nearest, furthest, random ou arbitrary (reçu '" + v + "')";
      if (k === "gamemode" && !/^!?(survival|creative|adventure|spectator)$/.test(v))
        return "'gamemode=' : survival, creative, adventure ou spectator (reçu '" + v + "')";
      if (k === "type" && !/^!?#?[a-z0-9_.:\/]+$/i.test(v)) return "'type=' invalide '" + v + "'";
      if ((k === "nbt" || k === "advancements") && v.replace("!", "").charAt(0) !== "{")
        return "'" + k + "=' attend {…}";
      if (k === "scores") {
        if (v.charAt(0) !== "{" || v.slice(-1) !== "}")
          return "'scores=' attend {objectif=valeur,…}";
        var sc = splitTop(v.slice(1, -1));
        for (var x = 0; x < sc.length; x++) {
          if (
            !/^\s*[^=\s]+\s*=\s*!?(-?\d+)?(\.\.)?(-?\d+)?\s*$/.test(sc[x]) ||
            /=\s*!?(\.\.)?\s*$/.test(sc[x])
          )
            return "Score invalide '" + sc[x].trim() + "' (ex: kills=1, kills=1.., kills=..5)";
        }
      }
    }
    return null;
  }
  function jsonTestJ(s) {
    var o;
    try {
      o = JSON.parse(s);
    } catch (e) {
      return "JSON invalide : " + e.message;
    }
    if (o && typeof o === "object" && !Array.isArray(o)) {
      if ("rawtext" in o)
        return 'Bedrock : {"rawtext":[…]} n\'existe pas en Java — utilise {"text":"…"}';
      if (!/^(text|translate|score|selector|keybind|nbt|extra|with)$/.test(Object.keys(o)[0] || ""))
        return 'Texte JSON : il faut au moins "text", "translate", "score" ou "selector"';
    }
    return null;
  }
  function vexecJ(tk, str, base) {
    var n = tk.length,
      end = base + str.length;
    if (n < 2) return E("Argument manquant : sous-commande (as, at, if, store, run…)", end, end);
    var k = 1;
    while (true) {
      if (k >= n) return E("Argument manquant : sous-commande ou run", end, end);
      var s = tk[k].s;
      if (s === "run") return run(pat("cmd"), tk, k + 1, str, base, false).err;
      var sp = XVJ[s];
      if (!sp) {
        var nr = near(s, Object.keys(XVJ).concat(["run"]));
        return E(
          "Sous-commande execute inconnue '" +
            s +
            "'" +
            (nr ? " — vouliez-vous dire '" + nr + "' ?" : ""),
          tk[k].i,
          tk[k].j,
        );
      }
      var r = alt(sp, tk, k + 1, str, base, true);
      if (r.err) return r.err;
      k = r.k;
    }
  }
  function vcmdJ(tk, str, base) {
    var c = tk[0].s,
      lc = c.toLowerCase();
    if (!(lc in VJ)) {
      if (JBED.indexOf(lc) >= 0)
        return E("'/" + c + "' n'existe qu'en Bedrock Edition", tk[0].i, tk[0].j);
      var n = near(lc, Object.keys(VJ));
      return E(
        "Commande inconnue '" + c + "'" + (n ? " — vouliez-vous dire '" + n + "' ?" : ""),
        tk[0].i,
        tk[0].j,
      );
    }
    if (lc === "effect" && tk[1] && tk[1].s !== "give" && tk[1].s !== "clear")
      return E(
        "Java : /effect give <joueur> <effet> [secondes] [niveau] [particules] — ou /effect clear",
        tk[1].i,
        tk[1].j,
      );
    if (lc === "execute") return vexecJ(tk, str, base);
    var sp = VJ[lc],
      r = alt(Array.isArray(sp) ? sp : [sp], tk, 1, str, base, false);
    return r.err;
  }
  function cand(t) {
    var out = [];
    t.split("|").forEach(function (a) {
      if (TY.indexOf(a) < 0) {
        out.push(a);
        return;
      }
      out = out.concat(
        a === "sel"
          ? L.sel.concat(["@n"])
          : a === "pos"
            ? L.pos
            : a === "blk"
              ? L.blk
              : a === "item"
                ? L.item
                : a === "ent"
                  ? L.ent
                  : a === "eff"
                    ? L.eff
                    : a === "bool"
                      ? YN
                      : a === "rule"
                        ? RULESJ
                        : a === "json"
                          ? L.jsonJ
                          : a === "int"
                            ? ws("1 5 10")
                            : a === "nbt"
                              ? ["{¦}"]
                              : [],
      );
    });
    return out;
  }
  function sugPat(pats, toks) {
    var out = [];
    pats.forEach(function (ps) {
      var P = pat(ps),
        tk = toks.map(function (s) {
          return { s: s, i: 0, j: 0 };
        }),
        k = 0;
      WARNS.length = 0;
      for (var x = 0; x < P.length; x++) {
        var e = P[x];
        if (k >= tk.length) {
          out = out.concat(cand(e.t));
          if (!e.o) break;
          continue;
        }
        if (e.t === "text") break;
        if (e.t === "cmd") {
          out = out.concat(optsJ(toks.slice(k)));
          break;
        }
        if (e.t === "pos" && tk.length - k < 3) {
          var okp = true;
          for (var q = k; q < tk.length; q++)
            if (!/^([~^](-?(\d+\.?\d*|\.\d+))?|-?(\d+\.?\d*|\.\d+))$/.test(tk[q].s)) okp = false;
          if (okp) out = out.concat(L.pos);
          break;
        }
        var r = test(e.t, tk, k, "", 0);
        if (!r) {
          k += e.t === "pos" ? 3 : 1;
          continue;
        }
        if (e.o && !r.hard) continue;
        break;
      }
    });
    WARNS.length = 0;
    return uniq(out);
  }
  function subCons(pats, rest) {
    var tk = rest.map(function (s) {
      return { s: s, i: 0, j: 0 };
    });
    WARNS.length = 0;
    for (var x = 0; x < pats.length; x++) {
      var r = run(pat(pats[x]), tk, 0, "", 0, true);
      if (!r.err) {
        WARNS.length = 0;
        return { used: r.k };
      }
    }
    WARNS.length = 0;
    return { cands: sugPat(pats, rest) };
  }
  function execJS(q) {
    var n = q.length,
      i = 0;
    while (true) {
      if (i >= n)
        return ws(
          "as at positioned rotated facing align anchored in on summon if unless store run",
        );
      var t = q[i];
      if (t === "run") return optsJ(q.slice(i + 1));
      var sp = XVJ[t];
      if (!sp) return [];
      var res = subCons(sp, q.slice(i + 1));
      if (res.cands) return res.cands;
      i += 1 + res.used;
    }
  }
  function optsJ(p) {
    var i = p.length;
    if (!i) return Object.keys(VJ);
    var c = p[0].toLowerCase();
    if (c === "execute") return execJS(p.slice(1));
    var sp = VJ[c];
    if (sp === undefined) return [];
    return sugPat(Array.isArray(sp) ? sp : [sp], p.slice(1));
  }

  // ==========================================================================
  // 5. MENU DE SUGGESTIONS — liste déroulante sous le champ de commande
  // ==========================================================================
  function attachSuggest(ta, wr) {
    var box = document.createElement("div");
    box.className = "sug";
    box.style.display = "none";
    wr.appendChild(box);
    var res = null,
      idx = 0;
    function hide() {
      box.style.display = "none";
      res = null;
    }
    function draw() {
      box.textContent = "";
      box.style.display = "block";
      res.list.forEach(function (o, i) {
        var d = document.createElement("div");
        d.textContent = o.replace("¦", "");
        if (i === idx) d.className = "on";
        d.onmousedown = function (e) {
          e.preventDefault();
          idx = i;
          accept();
        };
        box.appendChild(d);
      });
      var on = box.querySelector(".on");
      if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" });
    }
    function show() {
      res = sugg(ta.value.slice(0, ta.selectionStart));
      if (!res.list.length || (res.list.length === 1 && res.list[0].replace("¦", "") === res.cur)) {
        hide();
        return;
      }
      idx = 0;
      draw();
    }
    function accept() {
      if (!res) return;
      var pos = ta.selectionStart,
        o0 = res.list[idx],
        st = res.start,
        mk = o0.indexOf("¦"),
        o = o0.replace("¦", "");
      ta.value = ta.value.slice(0, st) + o + ta.value.slice(pos);
      var np = st + (mk >= 0 ? mk : o.length);
      ta.setSelectionRange(np, np);
      ta.dispatchEvent(new Event("input"));
    }
    ta.addEventListener("input", show);
    ta.addEventListener("keydown", function (e) {
      if (!res) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        idx = (idx + 1) % res.list.length;
        draw();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        idx = (idx - 1 + res.list.length) % res.list.length;
        draw();
      } else if (e.key === "Tab" || e.key === "Enter") {
        e.preventDefault();
        accept();
      } else if (e.key === "Escape") {
        hide();
      }
    });
    ta.addEventListener("blur", function () {
      setTimeout(hide, 120);
    });
    ta.addEventListener("click", hide);
  }

  // ==========================================================================
  // 6. ÉTAT DE LA SCÈNE — blocs, groupes, sauvegarde dans le navigateur
  // ==========================================================================
  var DIRS = ["haut", "bas", "nord", "sud", "est", "ouest"];
  var blocks = [],
    groups = [],
    gsel = [],
    sel = null,
    sels = [],
    selLink = null,
    docRef = null,
    timer = null,
    dragging = false,
    dirty = false,
    seq = 0,
    lastSent = 0;
  var world = document.getElementById("world"),
    svg = document.getElementById("links"),
    insp = document.getElementById("insp"),
    statusEl = document.getElementById("status");
  function uid() {
    return "b" + Math.random().toString(36).slice(2, 8);
  }
  function get(id) {
    return blocks.find(function (b) {
      return b.id === id;
    });
  }
  function setStatus(t) {
    statusEl.textContent = t;
  }

  function save() {
    clearTimeout(ht);
    ht = setTimeout(hCommit, 500);
    if (!docRef) return;
    clearTimeout(timer);
    dirty = true;
    seq++;
    timer = setTimeout(function () {
      setStatus("Enregistrement…");
      var my = seq,
        tt = Math.max(Date.now(), lastSent + 1);
      lastSent = tt;
      docRef
        .set({ blocks: blocks, groups: groups, edition: ED, updated: tt })
        .then(function () {
          if (my === seq) dirty = false;
          setStatus("Enregistré");
        })
        .catch(function () {
          setStatus("Erreur de sauvegarde");
        });
    }, 600);
  }
  function add(type, x, y, src) {
    var b = src
      ? JSON.parse(JSON.stringify(src))
      : {
          type: type,
          name: "",
          command: "",
          condition: false,
          always: type !== "impulse" ? false : false,
          delay: 0,
          facing: "est",
          next: "",
          note: "",
          pos: "",
        };
    b.id = uid();
    b.type = src ? src.type : type;
    var sp = freeSpot(
      Math.round((x != null ? x : 80) / 40) * 40,
      Math.round((y != null ? y : 80) / 40) * 40,
    );
    b.x = sp[0];
    b.y = sp[1];
    if (src) {
      b.name = (b.name || "Bloc") + " (copie)";
      b.next = "";
    }
    blocks.push(b);
    sel = b.id;
    sels = [b.id];
    render();
    renderInsp();
    save();
  }

  // ==========================================================================
  // 7. TEXTURES — images du dossier images/ et textures intégrées
  // ==========================================================================
  var OKP = {},
    OQ = {},
    IMG = {},
    KEEP = {},
    rtm = null;
  function cands(b) {
    var ty = { impulse: "impulsion", chain: "chaine", repeat: "repetition" }[b.type],
      c = b.condition ? "conditionnel" : "inconditionnel",
      p = b.always ? "always" : "redstone",
      f = b.facing || "est",
      n = ty + "_" + c;
    return [n + "_" + p + "_" + f, n + "_" + f, n + "_" + p, n, ty, "default"].map(function (x) {
      return "images/" + x + ".png";
    });
  }
  function probe(path, cb) {
    if (path in OKP) {
      if (OKP[path] === "?") OQ[path].push(cb);
      else cb(OKP[path]);
      return;
    }
    OKP[path] = "?";
    OQ[path] = [cb];
    var im = new Image();
    KEEP[path] = im;
    im.onload = function () {
      OKP[path] = true;
      fl(path);
    };
    im.onerror = function () {
      OKP[path] = false;
      fl(path);
    };
    im.src = path;
  }
  function fl(path) {
    var q = OQ[path] || [];
    OQ[path] = [];
    q.forEach(function (f) {
      f(OKP[path]);
    });
  }
  function userTex(b) {
    var c = cands(b),
      k = c[0];
    if (typeof EMBF === "function" && EMBF(b)) c = c.slice(0, 2);
    if (k in IMG) {
      var v = IMG[k];
      return v === "wait" ? undefined : v;
    }
    IMG[k] = "wait";
    var i = 0;
    (function step() {
      if (i >= c.length) {
        IMG[k] = false;
        clearTimeout(rtm);
        rtm = setTimeout(render, 40);
        return;
      }
      probe(c[i], function (ok) {
        if (ok) {
          IMG[k] = c[i];
          clearTimeout(rtm);
          rtm = setTimeout(render, 40);
        } else {
          i++;
          step();
        }
      });
    })();
    return null;
  }
  var SCHEMA =
    "mon-dossier/\n├─ command-blocks.html\n└─ images/\n   ├─ impulsion_inconditionnel_est.png          (type + condition + orientation)\n   ├─ chaine_conditionnel_nord.png\n   ├─ …\n   ├─ impulsion_inconditionnel_always_est.png   (optionnel : + redstone)\n   ├─ impulsion_conditionnel.png                (optionnel : sans orientation)\n   ├─ impulsion.png / chaine.png / repetition.png   (optionnel : par type)\n   └─ default.png                               (optionnel : tous les blocs)\n\nNom = <type>_<condition>[_<redstone>]_<orientation>.png   (les morceaux entre [ ] sont facultatifs)\n  type         : impulsion | chaine | repetition\n  condition    : conditionnel | inconditionnel\n  redstone     : always (Always active) | redstone (Needs redstone)\n  orientation  : haut | bas | nord | sud | est | ouest\n\nLe bloc cherche du plus précis au plus général :\n  type_cond_redstone_orientation → type_cond_orientation → type_cond_redstone → type_cond → type → default\nSi aucune image n'existe, la texture pixel-art intégrée est utilisée.\nImages affichées uniquement quand le bloc est replié (2×2).";
  function showImgs() {
    var o = document.getElementById("imgp");
    if (o) {
      o.remove();
      return;
    }
    o = document.createElement("div");
    o.id = "imgp";
    o.style.cssText =
      "position:fixed;z-index:50;right:12px;top:48px;width:460px;max-height:80%;overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:12px;box-shadow:0 4px 18px rgba(0,0,0,.3);font-size:12px";
    var h = document.createElement("div");
    h.style.cssText =
      "display:flex;justify-content:space-between;font-weight:600;margin-bottom:6px";
    h.textContent = "Images des blocs repliés";
    var x = document.createElement("span");
    x.textContent = "✕";
    x.style.cursor = "pointer";
    x.onclick = function () {
      o.remove();
    };
    h.appendChild(x);
    o.appendChild(h);
    var pre = document.createElement("pre");
    pre.style.cssText =
      "margin:0 0 8px;font:11px/1.45 ui-monospace,Menlo,monospace;white-space:pre-wrap";
    pre.textContent = SCHEMA;
    o.appendChild(pre);
    var t = document.createElement("div");
    t.style.cssText = "font-weight:600;margin:6px 0 3px";
    t.textContent = "État des fichiers (orientations trouvées) :";
    o.appendChild(t);
    var FA = ["haut", "bas", "nord", "sud", "est", "ouest"];
    ["impulsion", "chaine", "repetition"].forEach(function (ty) {
      ["inconditionnel", "conditionnel"].forEach(function (c) {
        var r = document.createElement("div");
        r.style.cssText = "font:11px ui-monospace,Menlo,monospace;margin-bottom:3px";
        r.appendChild(document.createTextNode(ty + "_" + c + "_ "));
        FA.forEach(function (f) {
          var sp = document.createElement("span");
          sp.style.cssText = "margin-right:5px;color:var(--mut)";
          sp.textContent = "–" + f;
          r.appendChild(sp);
          probe("images/" + ty + "_" + c + "_" + f + ".png", function (ok) {
            sp.textContent = (ok ? "✓" : "–") + f;
            sp.style.color = ok ? "#2e9e5b" : "var(--mut)";
          });
        });
        o.appendChild(r);
      });
    });
    document.body.appendChild(o);
  }
  function primeTex() {
    ["impulse", "chain", "repeat"].forEach(function (t) {
      [false, true].forEach(function (c) {
        ["haut", "bas", "nord", "sud", "est", "ouest"].forEach(function (f) {
          [false, true].forEach(function (a) {
            userTex({ type: t, condition: c, facing: f, always: a });
          });
        });
      });
    });
  }
  var EMB = window.EMBEDDED_TEXTURES;
  function EMBF(b) {
    return EMB[
      { impulse: "impulsion", chain: "chaine", repeat: "repetition" }[b.type] +
        "_" +
        (b.condition ? "conditionnel" : "inconditionnel") +
        "_" +
        (b.facing || "est")
    ];
  }
  function freeSpot(x0, y0) {
    for (var r = 0; r < 80; r++)
      for (var c = 0; c < 6; c++) {
        var x = x0 + c * 200,
          y = y0 + r * 120;
        if (
          !blocks.some(function (o) {
            return x < o.x + bw(o) && x + 160 > o.x && y < o.y + 80 && y + 80 > o.y;
          })
        )
          return [x, y];
      }
    return [x0, y0];
  }

  // ==========================================================================
  // 8. HISTORIQUE — annuler / rétablir
  // ==========================================================================
  var hist = [],
    hi = 0,
    ht = null,
    hLoaded = false;
  function snap() {
    return JSON.stringify({ blocks: blocks, groups: groups });
  }
  function hCommit() {
    var j = snap();
    if (j !== hist[hi]) {
      hist = hist.slice(0, hi + 1);
      hist.push(j);
      if (hist.length > 100) hist.shift();
      hi = hist.length - 1;
    }
  }
  function hRestore(j) {
    var d = JSON.parse(j);
    blocks = d.blocks;
    groups = d.groups || [];
    sels = sels.filter(function (i) {
      return get(i);
    });
    sel = sels.length ? sels[sels.length - 1] : null;
    selLink = null;
    gsel = [];
    render();
    renderInsp();
    save();
  }
  function undo() {
    clearTimeout(ht);
    hCommit();
    if (hi > 0) {
      hi--;
      hRestore(hist[hi]);
    }
  }
  function redo() {
    clearTimeout(ht);
    hCommit();
    if (hi < hist.length - 1) {
      hi++;
      hRestore(hist[hi]);
    }
  }

  // ==========================================================================
  // 9. RENDU DES BLOCS — affichage dans la scène
  // ==========================================================================
  function ov(a, o) {
    return a.x < o.x + bw(o) && a.x + bw(a) > o.x && a.y < o.y + 80 && a.y + 80 > o.y;
  }
  function setCollapsed(b, c) {
    var old = bw(b);
    b.c = c;
    var d = bw(b) - old;
    if (d > 0) {
      var q = [b],
        seen = {};
      seen[b.id] = 1;
      while (q.length) {
        var A = q.shift();
        blocks.forEach(function (O) {
          if (seen[O.id] || O === A) return;
          if (O.x >= A.x && ov(A, O)) {
            O.x = A.x + bw(A);
            seen[O.id] = 1;
            q.push(O);
          }
        });
      }
    } else if (d < 0) {
      var q2 = [{ b: b, r: b.x + old }],
        mv = {};
      while (q2.length) {
        var it = q2.shift();
        blocks.forEach(function (O) {
          if (mv[O.id] || O === b) return;
          if (O.x === it.r && O.y < it.b.y + 80 && O.y + 80 > it.b.y) {
            mv[O.id] = O;
            q2.push({ b: O, r: O.x + bw(O) });
          }
        });
      }
      for (var k in mv) mv[k].x += d;
    }
    render();
    save();
  }
  function bw(b) {
    return b.c ? 80 : 160;
  }
  var TX = {};
  function tex(b) {
    var f = b.facing || "est",
      k = b.type + (b.condition ? 1 : 0) + f + (b.always ? 1 : 0);
    if (TX[k]) return TX[k];
    var P = {
        impulse: ["#7d4a1f", "#c4803f", "#e6a867"],
        chain: ["#3b6a5a", "#5f9f89", "#8fceb6"],
        repeat: ["#4f3873", "#7c5ca3", "#a98ece"],
      }[b.type] || ["#444", "#888", "#bbb"],
      g = [],
      x,
      y,
      i;
    var sd = b.type === "chain" ? 7 : b.type === "repeat" ? 13 : 3;
    for (y = 0; y < 16; y++) {
      g[y] = [];
      for (x = 0; x < 16; x++) {
        var c;
        if (x === 0 || y === 0 || x === 15 || y === 15 || x === 14 || y === 14) c = P[0];
        else if (x === 1 || y === 1) c = P[2];
        else if (x >= 4 && x <= 11 && y >= 4 && y <= 11) c = P[1];
        else {
          var h = (((x * 73856093) ^ (y * 19349663) ^ (sd * 83492791)) >>> 0) % 100;
          c = h < 62 ? P[1] : h < 82 ? P[2] : P[0];
        }
        g[y][x] = c;
      }
    }
    function rot(x, y) {
      return f === "sud"
        ? [15 - y, x]
        : f === "ouest"
          ? [15 - x, 15 - y]
          : f === "nord"
            ? [y, 15 - x]
            : [x, y];
    }
    function dot(x, y, c) {
      var r = rot(x, y);
      g[r[1]][r[0]] = c;
    }
    if (f === "haut" || f === "bas") {
      for (i = 5; i <= 10; i++) {
        g[5][i] = g[10][i] = g[i][5] = g[i][10] = P[0];
      }
      g[7][7] = g[7][8] = g[8][7] = g[8][8] = f === "haut" ? P[2] : P[0];
    } else if (b.condition) {
      for (x = 3; x <= 8; x++) {
        dot(x, 7, P[0]);
        dot(x, 8, P[0]);
      }
      for (y = 5; y <= 10; y++) dot(9, y, P[0]);
      for (y = 6; y <= 9; y++) dot(10, y, P[0]);
      dot(11, 7, P[0]);
      dot(11, 8, P[0]);
    } else {
      for (i = 0; i < 5; i++) {
        dot(6 + i, 4 + i, P[0]);
        dot(7 + i, 4 + i, P[0]);
        dot(6 + i, 11 - i, P[0]);
        dot(7 + i, 11 - i, P[0]);
      }
    }
    var ic = b.always ? "#7fff4a" : "#e04a3a";
    g[2][12] = g[2][13] = g[3][13] = ic;
    var o =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">';
    for (y = 0; y < 16; y++) {
      x = 0;
      while (x < 16) {
        var cc = g[y][x],
          w = 1;
        while (x + w < 16 && g[y][x + w] === cc) w++;
        o += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="1" fill="' + cc + '"/>';
        x += w;
      }
    }
    return (TX[k] = "data:image/svg+xml;utf8," + encodeURIComponent(o + "</svg>"));
  }
  function render() {
    var old = {};
    Array.prototype.slice.call(world.querySelectorAll(".blk")).forEach(function (n) {
      old[n.dataset.id] = n;
    });
    var keep = {};
    blocks.forEach(function (b) {
      keep[b.id] = 1;
      var d = old[b.id];
      if (!d) {
        d = document.createElement("div");
        d.dataset.id = b.id;
        world.appendChild(d);
      }
      d.className = "blk" + (b.c ? " cp" : "") + (sels.indexOf(b.id) >= 0 ? " sel" : "");
      d.style.cssText =
        "left:" +
        b.x +
        "px;top:" +
        b.y +
        "px;width:" +
        bw(b) +
        "px;height:80px;--c:var(" +
        TYPES[b.type].c +
        ")" +
        (isHid(b) ? ";display:none" : "");
      var vr = vres(b.command);
      if (b.c) {
        if (d._m !== "c") {
          d.textContent = "";
          d._m = "c";
          d._bd = null;
          d._ic = document.createElement("div");
          d._ic.className = "tx";
          d._lb = document.createElement("span");
          d._lb.className = "lb";
          d._cv = document.createElement("span");
          d._cv.className = "cv";
          d.appendChild(d._ic);
          d.appendChild(d._lb);
          d.appendChild(d._cv);
        }
        var u = typeof userTex === "function" ? userTex(b) : null,
          src = u || (typeof EMBF === "function" && EMBF(b)) || tex(b);
        if (d._ic._s !== src) {
          d._ic._s = src;
          d._ic.style.backgroundImage = src === "none" ? "none" : 'url("' + src + '")';
        }
        d._lb.textContent = lbl(b);
        d.title =
          lbl(b) +
          (b.command ? " — " + b.command : "") +
          (posOk(b.pos) ? " — 📍 " + b.pos.trim() : "");
        d._cv.textContent = "▸";
        d._cv.title = "Déplier";
        if (vr) {
          if (!d._bd) {
            d._bd = document.createElement("span");
            d.appendChild(d._bd);
          }
          d._bd.className = "bd " + (vr.lvl === "err" ? "er" : "wr");
          d._bd.textContent = "!";
          d._bd.title = vr.msg;
        } else if (d._bd) {
          d._bd.remove();
          d._bd = null;
        }
      } else {
        d.textContent = "";
        d._m = "e";
        d._bd = null;
        d.removeAttribute("title");
        var top = document.createElement("div");
        top.className = "top";
        var tw = document.createElement("div");
        tw.className = "txt";
        var t = document.createElement("b");
        t.textContent = b.name || TYPES[b.type].n;
        var sm = document.createElement("small");
        sm.textContent = b.command || "(aucune commande)";
        tw.appendChild(t);
        tw.appendChild(sm);
        top.appendChild(tw);
        d.appendChild(top);
        var g = document.createElement("div");
        g.className = "tags";
        [
          TYPES[b.type].n,
          b.always ? "Always active" : "Redstone",
          b.condition ? "Conditionnel" : null,
          b.delay > 0 ? b.delay + " ticks" : null,
          posOk(b.pos) ? "📍 " + b.pos.trim() : null,
        ].forEach(function (x) {
          if (x) {
            var e = document.createElement("span");
            e.className = "tag";
            e.textContent = x;
            g.appendChild(e);
          }
        });
        if (vr) {
          var ve = document.createElement("span");
          ve.className = "tag " + (vr.lvl === "err" ? "er" : "wr");
          ve.textContent = vr.lvl === "err" ? "✗ erreur" : "⚠ attention";
          ve.title = vr.msg;
          g.insertBefore(ve, g.firstChild);
        }
        d.appendChild(g);
        var cv = document.createElement("span");
        cv.className = "cv";
        cv.textContent = "◂";
        cv.title = "Replier";
        d.appendChild(cv);
      }
    });
    for (var id in old) if (!keep[id]) old[id].remove();
    links();
    frames();
    renderTree();
    updAddBtns();
  }
  function updAddBtns() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-add] .ti"), function (e) {
      e.style.backgroundImage =
        'url("' +
        texSrc({ type: e.parentNode.dataset.add, condition: false, facing: "est", always: false }) +
        '")';
    });
  }

  // ==========================================================================
  // 10. GROUPES — création, imbrication, déplacement, cadres
  // ==========================================================================
  var PAL = [
    "#e0556b",
    "#e58a2d",
    "#d4b21f",
    "#4caf63",
    "#2ba3c7",
    "#4a78e0",
    "#8e5fd1",
    "#c85fb0",
  ];
  function note(m) {
    var pv = statusEl.textContent;
    setStatus(m);
    setTimeout(function () {
      if (statusEl.textContent === m) setStatus(pv);
    }, 2600);
  }
  function gget(id) {
    return groups.filter(function (g) {
      return g.id === id;
    })[0];
  }
  function gcol(g) {
    return g.color || PAL[Math.max(0, groups.indexOf(g)) % PAL.length];
  }
  function kids(gid) {
    return groups.filter(function (g) {
      return gid === "" ? !(g.p && gget(g.p)) : g.p === gid;
    });
  }
  function depthOf(g) {
    var d = 1,
      s = 0;
    while (g.p && gget(g.p) && s++ < 8) {
      g = gget(g.p);
      d++;
    }
    return d;
  }
  function heightOf(g, n) {
    n = n || 0;
    if (n > 7) return 0;
    var h = 0;
    kids(g.id).forEach(function (k) {
      h = Math.max(h, heightOf(k, n + 1));
    });
    return h + 1;
  }
  function isIn(g, anc) {
    var s = 0;
    while (g && s++ < 8) {
      if (g.id === anc) return true;
      g = g.p && gget(g.p);
    }
    return false;
  }
  function gblocks(gid, n) {
    n = n || 0;
    var r = blocks.filter(function (b) {
      return b.group === gid;
    });
    if (n < 8)
      kids(gid).forEach(function (k) {
        r = r.concat(gblocks(k.id, n + 1));
      });
    return r;
  }
  function members(gid) {
    return gblocks(gid).map(function (b) {
      return b.id;
    });
  }
  function gpath(g) {
    var n = [g.name],
      s = 0;
    while (g.p && gget(g.p) && s++ < 6) {
      g = gget(g.p);
      n.unshift(g.name);
    }
    return n.join(" › ");
  }
  function texSrc(b) {
    var u = typeof userTex === "function" ? userTex(b) : null;
    return u || (typeof EMBF === "function" && EMBF(b)) || tex(b);
  }
  function frames() {
    Array.prototype.slice.call(world.querySelectorAll(".grp")).forEach(function (n) {
      n.remove();
    });
    if (!VIEW.frames) return;
    groups
      .slice()
      .sort(function (a, b) {
        return heightOf(b) - heightOf(a);
      })
      .forEach(function (g) {
        var m = gblocks(g.id).filter(function (b) {
          return !isHid(b);
        });
        if (!m.length) return;
        var pad = 14 + 22 * (heightOf(g) - 1);
        var x0 = Math.min.apply(
            0,
            m.map(function (b) {
              return b.x;
            }),
          ),
          y0 = Math.min.apply(
            0,
            m.map(function (b) {
              return b.y;
            }),
          ),
          x1 = Math.max.apply(
            0,
            m.map(function (b) {
              return b.x + bw(b);
            }),
          ),
          y1 = Math.max.apply(
            0,
            m.map(function (b) {
              return b.y + 80;
            }),
          ),
          lx = Math.max(0, x0 - pad),
          ly = Math.max(0, y0 - pad);
        var f = document.createElement("div");
        f.className = "grp";
        f.style.cssText =
          "left:" +
          lx +
          "px;top:" +
          ly +
          "px;width:" +
          (x1 + pad - lx) +
          "px;height:" +
          (y1 + pad - ly) +
          "px;--gc:" +
          gcol(g);
        var l = document.createElement("span");
        l.className = "gl";
        l.dataset.g = g.id;
        l.textContent = g.name;
        f.appendChild(l);
        world.appendChild(f);
      });
  }
  function selGroup(id, add) {
    var ids = members(id);
    if (add) {
      var i = gsel.indexOf(id);
      if (i >= 0) {
        gsel.splice(i, 1);
        sels = sels.filter(function (x) {
          return ids.indexOf(x) < 0;
        });
      } else {
        gsel.push(id);
        ids.forEach(function (x) {
          if (sels.indexOf(x) < 0) sels.push(x);
        });
      }
      sel = sels.length ? sels[sels.length - 1] : null;
      selLink = null;
      render();
      renderInsp();
    } else {
      pick(ids);
      gsel = [id];
      renderTree();
      renderInsp();
    }
  }
  function newGroup() {
    return {
      id: uid(),
      name: "Groupe " + (groups.length + 1),
      open: true,
      color: PAL[groups.length % PAL.length],
      p: "",
    };
  }
  function makeGroup() {
    var g = newGroup(),
      gs = gsel.filter(gget);
    if (gs.length) {
      var hs = Math.max.apply(
          0,
          gs.map(function (i) {
            return heightOf(gget(i));
          }),
        ),
        ps = gs.map(function (i) {
          return gget(i).p || "";
        }),
        par = ps.every(function (x) {
          return x === ps[0];
        })
          ? ps[0]
          : "";
      var d0 = par && gget(par) ? depthOf(gget(par)) : 0;
      if (d0 + 1 + hs > 5) {
        note("Imbrication limitée à 5 niveaux de groupes");
        return;
      }
      g.p = par;
      var inside = {};
      gs.forEach(function (i) {
        gblocks(i).forEach(function (b) {
          inside[b.id] = 1;
        });
      });
      gs.forEach(function (i) {
        gget(i).p = g.id;
      });
      sels.forEach(function (i) {
        var b = get(i);
        if (b && !inside[i]) b.group = g.id;
      });
    } else {
      if (!sels.length) return;
      var gp = get(sels[0]).group,
        same =
          gp &&
          sels.every(function (i) {
            return get(i).group === gp;
          });
      if (same && gget(gp)) {
        if (depthOf(gget(gp)) + 1 > 5) {
          note("Imbrication limitée à 5 niveaux de groupes");
          return;
        }
        g.p = gp;
      }
      sels.forEach(function (i) {
        var b = get(i);
        if (b) b.group = g.id;
      });
    }
    groups.push(g);
    render();
    renderInsp();
    save();
  }
  function ungroup() {
    var aff = {};
    if (gsel.length) {
      gsel.slice().forEach(function (i) {
        var g = gget(i);
        if (!g) return;
        kids(g.id).forEach(function (k) {
          k.p = g.p || "";
        });
        blocks.forEach(function (b) {
          if (b.group === g.id) b.group = g.p || "";
        });
        groups = groups.filter(function (x) {
          return x.id !== g.id;
        });
      });
      gsel = [];
    } else
      sels.forEach(function (i) {
        var b = get(i);
        if (b && b.group) {
          var G = gget(b.group);
          aff[b.group] = 1;
          b.group = G && G.p ? G.p : "";
        }
      });
    groups = groups.filter(function (g) {
      return (
        !aff[g.id] ||
        blocks.some(function (b) {
          return b.group === g.id;
        }) ||
        kids(g.id).length
      );
    });
    render();
    renderInsp();
    save();
  }
  function delGroup(id) {
    var g = gget(id);
    if (!g) return;
    kids(id).forEach(function (k) {
      k.p = g.p || "";
    });
    blocks.forEach(function (b) {
      if (b.group === id) b.group = g.p || "";
    });
    groups = groups.filter(function (x) {
      return x.id !== id;
    });
    gsel = gsel.filter(function (x) {
      return x !== id;
    });
    render();
    renderInsp();
    save();
  }
  function moveTo(gid, id) {
    var ids = sels.indexOf(id) >= 0 ? sels.slice() : [id];
    ids.forEach(function (i) {
      var b = get(i);
      if (b) b.group = gid;
    });
    var G = gget(gid);
    if (G) G.open = true;
    render();
    save();
  }
  function moveGroup(id, pid) {
    var g = gget(id);
    if (!g) return;
    if (pid) {
      var P = gget(pid);
      if (!P || isIn(P, id)) {
        note("Un groupe ne peut pas entrer dans lui-même");
        return;
      }
      if (depthOf(P) + heightOf(g) > 5) {
        note("Imbrication limitée à 5 niveaux de groupes");
        return;
      }
      P.open = true;
    }
    g.p = pid || "";
    render();
    save();
  }
  function reveal(b) {
    var sc = document.getElementById("scene");
    if (
      b.x * Z < sc.scrollLeft ||
      (b.x + bw(b)) * Z > sc.scrollLeft + sc.clientWidth ||
      b.y * Z < sc.scrollTop ||
      (b.y + 80) * Z > sc.scrollTop + sc.clientHeight
    ) {
      sc.scrollLeft = Math.max(0, (b.x - 80) * Z);
      sc.scrollTop = Math.max(0, (b.y - 80) * Z);
    }
  }
  function inGrp(b) {
    return !!b.group && !!gget(b.group);
  }

  // ==========================================================================
  // 11. HIÉRARCHIE — arbre à gauche, visibilité (œil)
  // ==========================================================================
  function renderTree() {
    var t = document.getElementById("tree");
    if (!t) return;
    t.textContent = "";
    var h = document.createElement("h2");
    h.textContent = "Hiérarchie";
    t.appendChild(h);
    var bt = document.createElement("div");
    bt.className = "tbtns";
    [
      ["Grouper ⌘G", makeGroup],
      ["Dégrouper ⇧⌘G", ungroup],
    ]
      .concat(
        blocks.some(function (b) {
          return b.hid;
        }) ||
          groups.some(function (g) {
            return g.hid;
          })
          ? [["Tout afficher", showAll]]
          : [],
      )
      .forEach(function (x) {
        var b = document.createElement("button");
        b.textContent = x[0];
        b.onclick = x[1];
        bt.appendChild(b);
      });
    t.appendChild(bt);
    function dz(el, gid) {
      el.ondragover = function (e) {
        e.preventDefault();
        e.stopPropagation();
        el.classList.add("over");
      };
      el.ondragleave = function () {
        el.classList.remove("over");
      };
      el.ondrop = function (e) {
        e.preventDefault();
        e.stopPropagation();
        el.classList.remove("over");
        var id = e.dataTransfer.getData("text/plain");
        if (id.indexOf("g:") === 0) moveGroup(id.slice(2), gid);
        else if (get(id)) moveTo(gid, id);
      };
    }
    function row(b, d) {
      var r = document.createElement("div");
      r.className = "tr" + (sels.indexOf(b.id) >= 0 ? " on" : "") + (isHid(b) ? " hid" : "");
      r.draggable = true;
      r.style.marginLeft = d * 14 + "px";
      var q = document.createElement("span");
      q.className = "ti";
      q.style.backgroundImage = 'url("' + texSrc(b) + '")';
      var n = document.createElement("span");
      n.className = "nm";
      n.textContent = lbl(b);
      var s = document.createElement("small");
      s.textContent = b.command || "";
      r.appendChild(q);
      r.appendChild(n);
      r.appendChild(s);
      r.appendChild(
        eyeEl(isHid(b), function () {
          b.hid = !b.hid;
          render();
          save();
        }),
      );
      r.onclick = function (e) {
        if (e.shiftKey || e.metaKey || e.ctrlKey) {
          var i = sels.indexOf(b.id);
          if (i >= 0) sels.splice(i, 1);
          else sels.push(b.id);
          sel = sels.length ? sels[sels.length - 1] : null;
          render();
          renderInsp();
        } else {
          pick([b.id]);
          reveal(b);
        }
      };
      r.ondblclick = function () {
        var sc = document.getElementById("scene");
        sc.scrollLeft = Math.max(0, (b.x - 80) * Z);
        sc.scrollTop = Math.max(0, (b.y - 80) * Z);
      };
      r.ondragstart = function (e) {
        e.dataTransfer.setData("text/plain", b.id);
        e.dataTransfer.effectAllowed = "move";
        if (sels.indexOf(b.id) < 0) {
          sels = [b.id];
          sel = b.id;
        }
      };
      return r;
    }
    function grow(g, d) {
      var m = gblocks(g.id);
      var r = document.createElement("div");
      r.className =
        "tr grow" + (gsel.indexOf(g.id) >= 0 ? " on" : "") + (groupHid(g.id) ? " hid" : "");
      r.style.marginLeft = d * 14 + "px";
      r.draggable = true;
      var ar = document.createElement("span");
      ar.textContent = g.open ? "▾" : "▸";
      ar.style.width = "10px";
      ar.onclick = function (e) {
        e.stopPropagation();
        g.open = !g.open;
        renderTree();
        save();
      };
      var ci = document.createElement("input");
      ci.type = "color";
      ci.className = "gc";
      ci.value = gcol(g);
      ci.title = "Couleur du groupe";
      ci.onclick = function (e) {
        e.stopPropagation();
      };
      ci.oninput = function () {
        g.color = ci.value;
        frames();
        save();
      };
      var n = document.createElement("span");
      n.className = "nm";
      n.textContent = g.name;
      var c = document.createElement("small");
      c.textContent = m.length;
      var x = document.createElement("span");
      x.textContent = "✕";
      x.title = "Supprimer le groupe (les blocs sont conservés)";
      x.style.cssText = "opacity:.5;padding:0 3px";
      x.onclick = function (e) {
        e.stopPropagation();
        delGroup(g.id);
      };
      r.appendChild(ar);
      r.appendChild(ci);
      r.appendChild(n);
      r.appendChild(c);
      r.appendChild(x);
      r.appendChild(
        eyeEl(groupHid(g.id), function () {
          g.hid = !g.hid;
          render();
          save();
        }),
      );
      r.onclick = function (e) {
        selGroup(g.id, e.shiftKey || e.metaKey || e.ctrlKey);
      };
      r.ondragstart = function (e) {
        e.dataTransfer.setData("text/plain", "g:" + g.id);
        e.dataTransfer.effectAllowed = "move";
      };
      n.ondblclick = function (e) {
        e.stopPropagation();
        var i = document.createElement("input");
        i.value = g.name;
        i.style.cssText = "flex:1;min-width:0;padding:1px 4px";
        n.replaceWith(i);
        i.focus();
        i.select();
        var done = false;
        function ok() {
          if (done) return;
          done = true;
          g.name = i.value.trim() || g.name;
          render();
          save();
        }
        i.onblur = ok;
        i.onkeydown = function (ev) {
          ev.stopPropagation();
          if (ev.key === "Enter") ok();
        };
        i.onclick = function (ev) {
          ev.stopPropagation();
        };
      };
      dz(r, g.id);
      return r;
    }
    function add(g, d) {
      t.appendChild(grow(g, d));
      if (g.open) {
        kids(g.id).forEach(function (k) {
          add(k, d + 1);
        });
        blocks
          .filter(function (b) {
            return b.group === g.id;
          })
          .forEach(function (b) {
            t.appendChild(row(b, d + 1));
          });
      }
    }
    kids("").forEach(function (g) {
      add(g, 0);
    });
    var free = blocks.filter(function (b) {
      return !inGrp(b);
    });
    if (groups.length && free.length) {
      var hd = document.createElement("div");
      hd.className = "tr";
      hd.style.cssText += ";color:var(--mut);font-size:11px;cursor:default";
      hd.textContent = "Sans groupe";
      dz(hd, "");
      t.appendChild(hd);
    }
    free.forEach(function (b) {
      t.appendChild(row(b, 0));
    });
    if (!blocks.length) {
      var em = document.createElement("p");
      em.className = "empty";
      em.textContent = "Aucun bloc. Ajoute-en avec les boutons du haut.";
      t.appendChild(em);
    }
    dz(t, "");
  }
  function lbl(b) {
    return b.name || (b.command || "").replace(/^\s*\//, "").split(/\s+/)[0] || TYPES[b.type].n;
  }
  function autoLink(ids) {
    function lk(a, c, f) {
      if (!a.next && a.id !== c.id) {
        a.next = c.id;
        a.facing = f;
      }
    }
    ids.forEach(function (id) {
      var b = get(id);
      if (!b) return;
      blocks.forEach(function (o) {
        if (o === b || ids.indexOf(o.id) >= 0) return;
        var bwid = bw(b),
          ow = bw(o);
        if (o.y === b.y) {
          if (o.x + ow === b.x) lk(o, b, "est");
          else if (b.x + bwid === o.x) lk(b, o, "est");
        } else if (o.x < b.x + bwid && o.x + ow > b.x) {
          if (o.y + 80 === b.y) lk(o, b, "sud");
          else if (b.y + 80 === o.y) lk(b, o, "sud");
        }
      });
    });
  }
  function groupHid(gid) {
    var n = 0;
    while (gid && n++ < 8) {
      var g = gget(gid);
      if (!g) return false;
      if (g.hid) return true;
      gid = g.p;
    }
    return false;
  }
  function isHid(b) {
    return !!b.hid || groupHid(b.group);
  }
  function showAll() {
    blocks.forEach(function (b) {
      b.hid = false;
    });
    groups.forEach(function (g) {
      g.hid = false;
    });
    render();
    save();
  }
  function eyeEl(hidden, fn) {
    var e = document.createElement("span");
    e.className = "eye";
    e.title = hidden ? "Afficher" : "Masquer";
    e.innerHTML = hidden
      ? '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M1 8s2.6-5 7-5 7 5 7 5-2.6 5-7 5-7-5-7-5z" opacity=".45"/><circle cx="8" cy="8" r="2" opacity=".45"/><path d="M2.5 14L13.5 2"/></svg>'
      : '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M1 8s2.6-5 7-5 7 5 7 5-2.6 5-7 5-7-5-7-5z"/><circle cx="8" cy="8" r="2"/></svg>';
    e.onclick = function (ev) {
      ev.stopPropagation();
      fn();
    };
    return e;
  }
  function nm(b) {
    var t = b.name || (b.command || "").replace(/^\s*\//, "").split(/\s+/)[0] || TYPES[b.type].n;
    return t.length > 12 ? t.slice(0, 11) + "…" : t;
  }

  // ==========================================================================
  // 12. LIENS — flèches entre blocs
  // ==========================================================================
  function links() {
    svg.classList.toggle("nonames", !VIEW.names);
    Array.prototype.slice.call(svg.querySelectorAll("[data-lk]")).forEach(function (n) {
      n.remove();
    });
    var NS = "http://www.w3.org/2000/svg";
    function mk(t, a, g) {
      var e = document.createElementNS(NS, t);
      for (var k in a) e.setAttribute(k, a[k]);
      g.appendChild(e);
      return e;
    }
    function tri(g, tx, ty, ux, uy, c) {
      var px = -uy,
        py = ux;
      mk(
        "polygon",
        {
          points:
            tx +
            "," +
            ty +
            " " +
            (tx - ux * 12 + px * 6) +
            "," +
            (ty - uy * 12 + py * 6) +
            " " +
            (tx - ux * 12 - px * 6) +
            "," +
            (ty - uy * 12 - py * 6),
          fill: c,
        },
        g,
      );
    }
    blocks.forEach(function (b) {
      var n = b.next && get(b.next);
      if (!n || isHid(b) || isHid(n)) return;
      var hor = Math.abs(n.x - b.x) >= Math.abs(n.y - b.y),
        ax,
        ay,
        bx,
        by,
        ux = 0,
        uy = 0;
      if (hor) {
        ay = b.y + 40;
        by = n.y + 40;
        ux = n.x >= b.x ? 1 : -1;
        if (ux > 0) {
          ax = b.x + bw(b);
          bx = n.x;
        } else {
          ax = b.x;
          bx = n.x + bw(n);
        }
      } else {
        ax = b.x + bw(b) / 2;
        bx = n.x + bw(n) / 2;
        uy = n.y >= b.y ? 1 : -1;
        if (uy > 0) {
          ay = b.y + 80;
          by = n.y;
        } else {
          ay = b.y;
          by = n.y + 80;
        }
      }
      var c = selLink === b.id ? "#2b6fd9" : "#888",
        g = mk("g", { "data-lk": b.id }, svg);
      g.style.cursor = "pointer";
      var len = (bx - ax) * ux + (by - ay) * uy;
      if (len >= 14) {
        mk(
          "line",
          {
            x1: ax,
            y1: ay,
            x2: bx - ux * 10,
            y2: by - uy * 10,
            stroke: c,
            "stroke-width": selLink === b.id ? 3 : 2,
          },
          g,
        );
        tri(g, bx, by, ux, uy, c);
        mk(
          "line",
          {
            x1: ax,
            y1: ay,
            x2: bx,
            y2: by,
            stroke: "transparent",
            "stroke-width": 16,
            "pointer-events": "stroke",
          },
          g,
        );
      } else {
        var mx = (ax + bx) / 2,
          my = (ay + by) / 2;
        tri(g, mx + ux * 6, my + uy * 6, ux, uy, c);
        mk("circle", { cx: mx, cy: my, r: 12, fill: "transparent", "pointer-events": "all" }, g);
      }
      var an = nm(b) + " → " + nm(n),
        w = an.length * 5.8 + 10,
        lx,
        ly,
        mid = len >= 14 || hor;
      if (len >= 14) {
        lx = (ax + bx) / 2;
        ly = (ay + by) / 2;
      } else if (hor) {
        lx = (ax + bx) / 2;
        ly = Math.max(10, Math.min(b.y, n.y) - 10);
      } else {
        lx = Math.max(b.x + bw(b), n.x + bw(n)) + 8;
        ly = (ay + by) / 2;
      }
      if (mid) lx = Math.max(w / 2, lx);
      var rx = mid ? lx - w / 2 : lx - 3,
        rc = mk(
          "rect",
          { x: rx, y: ly - 8, width: w, height: 16, rx: 8, "pointer-events": "all" },
          g,
        );
      rc.style.fill = "var(--panel)";
      rc.style.stroke = selLink === b.id ? "#2b6fd9" : "var(--line)";
      var tx = mk(
        "text",
        {
          x: rx + w / 2,
          y: ly + 3.5,
          "text-anchor": "middle",
          "font-size": 10,
          "pointer-events": "none",
        },
        g,
      );
      tx.style.fill = "var(--ink)";
      tx.textContent = an;
    });
  }

  // ==========================================================================
  // 13. INSPECTEUR — panneau de droite (édition du bloc / groupe)
  // ==========================================================================
  function field(lbl, el) {
    var w = document.createElement("div");
    var l = document.createElement("label");
    l.textContent = lbl;
    w.appendChild(l);
    w.appendChild(el);
    return w;
  }
  function inp(v, fn, type) {
    var i = document.createElement("input");
    i.type = type || "text";
    i.value = v;
    i.oninput = function () {
      fn(type === "number" ? +i.value : i.value);
    };
    return i;
  }
  function selEl(opts, v, fn) {
    var s = document.createElement("select");
    opts.forEach(function (o) {
      var e = document.createElement("option");
      e.value = o[0];
      e.textContent = o[1];
      s.appendChild(e);
    });
    s.value = v;
    s.onchange = function () {
      fn(s.value);
    };
    return s;
  }
  function renderInsp() {
    insp.textContent = "";
    var h = document.createElement("h2");
    h.textContent = "Inspector";
    insp.appendChild(h);
    if (selLink) {
      var lp = document.createElement("p");
      lp.className = "empty";
      var sb = get(selLink),
        sn = sb && get(sb.next);
      lp.textContent = "Lien sélectionné : " + (sb ? nm(sb) : "?") + " → " + (sn ? nm(sn) : "?");
      insp.appendChild(lp);
      var lbt = document.createElement("button");
      lbt.textContent = "Supprimer le lien";
      lbt.onclick = delSel;
      insp.appendChild(lbt);
      return;
    }
    var b = sels.length === 1 && get(sel);
    if (sels.length > 1) {
      var q = document.createElement("p");
      q.className = "empty";
      q.textContent =
        sels.length + " blocs sélectionnés. Suppr, ⌘C, ⌘X, ⌘V, ⌘D et ⌘A fonctionnent.";
      insp.appendChild(q);
      var g0 = get(sels[0]).group,
        gg = gsel.length === 1 ? gget(gsel[0]) : g0 && gget(g0);
      if (
        gg &&
        (gsel.length === 1 ||
          sels.every(function (i) {
            return get(i).group === g0;
          }))
      ) {
        insp.appendChild(
          field(
            "Groupe",
            inp(gg.name, function (v) {
              gg.name = v;
              frames();
              renderTree();
              save();
            }),
          ),
        );
        var ci = document.createElement("input");
        ci.type = "color";
        ci.value = gcol(gg);
        ci.oninput = function () {
          gg.color = ci.value;
          frames();
          renderTree();
          save();
        };
        insp.appendChild(field("Couleur du groupe", ci));
      }
      return;
    }
    if (!b) {
      var p = document.createElement("p");
      p.className = "empty";
      p.textContent =
        "Sélectionne un bloc dans la scène, ou ajoute-en un avec les boutons du haut.";
      insp.appendChild(p);
      return;
    }
    var hdIc = null,
      hdTx = null;
    function upd(k, v, full) {
      b[k] = v;
      render();
      save();
      if (hdIc) {
        hdIc.style.backgroundImage = 'url("' + texSrc(b) + '")';
        hdTx.textContent = lbl(b) + " — " + TYPES[b.type].n;
      }
      if (full) renderInsp();
    }
    var ihd = document.createElement("div");
    ihd.className = "ihd";
    hdIc = document.createElement("span");
    hdIc.className = "ti";
    hdIc.style.backgroundImage = 'url("' + texSrc(b) + '")';
    hdTx = document.createElement("div");
    hdTx.textContent = lbl(b) + " — " + TYPES[b.type].n;
    hdTx.style.fontWeight = "600";
    ihd.appendChild(hdIc);
    ihd.appendChild(hdTx);
    insp.appendChild(ihd);
    insp.appendChild(
      field(
        "Nom",
        inp(b.name, function (v) {
          upd("name", v);
        }),
      ),
    );
    insp.appendChild(
      field(
        "Type",
        selEl(
          Object.keys(TYPES).map(function (k) {
            return [k, TYPES[k].n];
          }),
          b.type,
          function (v) {
            upd("type", v);
          },
        ),
      ),
    );
    insp.appendChild(
      field(
        "Affichage",
        selEl(
          [
            ["false", "Déplié (4×2 cases)"],
            ["true", "Replié (2×2 cases)"],
          ],
          String(!!b.c),
          function (v) {
            setCollapsed(b, v === "true");
          },
        ),
      ),
    );
    var ta = document.createElement("textarea");
    ta.value = b.command;
    ta.oninput = function () {
      upd("command", ta.value);
    };
    var wr = document.createElement("div");
    wr.style.position = "relative";
    wr.appendChild(ta);
    insp.appendChild(field("Commande", wr));
    attachSuggest(ta, wr);
    var vs = document.createElement("div");
    wr.parentNode.appendChild(vs);
    function sv() {
      vshow(vs, ta.value);
    }
    sv();
    ta.addEventListener("input", sv);
    insp.appendChild(
      field(
        "Redstone",
        selEl(
          [
            ["false", "Needs redstone"],
            ["true", "Always active"],
          ],
          String(b.always),
          function (v) {
            upd("always", v === "true");
          },
        ),
      ),
    );
    insp.appendChild(
      field(
        "Condition",
        selEl(
          [
            ["false", "Unconditional"],
            ["true", "Conditional"],
          ],
          String(b.condition),
          function (v) {
            upd("condition", v === "true");
          },
        ),
      ),
    );
    insp.appendChild(
      field(
        "Délai (ticks)",
        inp(
          b.delay,
          function (v) {
            upd("delay", v || 0);
          },
          "number",
        ),
      ),
    );
    insp.appendChild(
      field(
        "Orientation",
        selEl(
          DIRS.map(function (d) {
            return [d, d];
          }),
          b.facing,
          function (v) {
            upd("facing", v);
          },
        ),
      ),
    );
    var nx = [["", "— aucun —"]].concat(
      blocks
        .filter(function (o) {
          return o.id !== b.id;
        })
        .map(function (o) {
          return [o.id, o.name || o.command.slice(0, 20) || TYPES[o.type].n];
        }),
    );
    insp.appendChild(
      field(
        "Bloc suivant",
        selEl(nx, b.next, function (v) {
          upd("next", v);
        }),
      ),
    );
    var gs = [["", "— aucun —"]].concat(
      groups.map(function (g) {
        return [g.id, gpath(g)];
      }),
    );
    insp.appendChild(
      field(
        "Groupe",
        selEl(gs, b.group || "", function (v) {
          upd("group", v);
        }),
      ),
    );
    var pr = blocks.filter(function (o) {
        return o.next === b.id;
      }),
      nxt = b.next && get(b.next),
      ch = document.createElement("div");
    ch.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;align-items:center";
    function chip(o, pf) {
      var c = document.createElement("button");
      c.textContent = pf + nm(o);
      c.style.fontSize = "11px";
      c.onclick = function () {
        pick([o.id]);
      };
      ch.appendChild(c);
    }
    pr.forEach(function (o) {
      chip(o, "← ");
    });
    if (nxt) chip(nxt, "→ ");
    if (!pr.length && !nxt) ch.textContent = "—";
    insp.appendChild(field("Relié à", ch));
    var pw = document.createElement("div");
    pw.className = "row";
    var pi = [],
      pv = (b.pos || "").trim().split(/\s+/);
    function pchk() {
      var vals = pi.map(function (i) {
        return i.value.trim();
      });
      pi.forEach(function (i, k) {
        var v = vals[k];
        i.style.borderColor = v === "" || /^(~|~?-?\d+(\.\d+)?)$/.test(v) ? "" : "#d64545";
      });
      upd("pos", vals.join(" ").trim());
    }
    ["X", "Y", "Z"].forEach(function (l, k) {
      var i = document.createElement("input");
      i.value = pv[k] || "";
      i.placeholder = l;
      i.title = "Coordonnée " + l + " (nombre ou ~)";
      i.oninput = pchk;
      pi.push(i);
      pw.appendChild(i);
    });
    var pf = field("Position dans le monde (x y z)", pw);
    insp.appendChild(pf);
    pi.forEach(function (i) {
      var v = i.value.trim();
      if (v !== "" && !/^(~|~?-?\d+(\.\d+)?)$/.test(v)) i.style.borderColor = "#d64545";
    });
    var no = document.createElement("textarea");
    no.style.minHeight = "50px";
    no.style.fontFamily = "inherit";
    no.value = b.note;
    no.oninput = function () {
      upd("note", no.value);
    };
    insp.appendChild(field("Notes", no));
  }
  // events
  Array.prototype.slice.call(document.querySelectorAll("[data-add]")).forEach(function (bt) {
    bt.onclick = function () {
      var sc = document.getElementById("scene");
      add(bt.dataset.add, sc.scrollLeft / Z + 80, sc.scrollTop / Z + 80);
    };
  });
  world.addEventListener("contextmenu", function (e) {
    e.preventDefault();
  });

  // ==========================================================================
  // 14. VUE — zoom, noms des flèches, cadres, aimant
  // ==========================================================================
  var Z = 1;
  function setZ(nz, px, py) {
    var sc = document.getElementById("scene"),
      oz = Z;
    nz = Math.max(0.3, Math.min(2.5, nz));
    if (px == null) {
      px = sc.clientWidth / 2;
      py = sc.clientHeight / 2;
    }
    var wx = (sc.scrollLeft + px) / oz,
      wy = (sc.scrollTop + py) / oz;
    Z = nz;
    var sz = document.getElementById("sizer");
    sz.style.width = 3000 * Z + "px";
    sz.style.height = 2000 * Z + "px";
    world.style.transform = "scale(" + Z + ")";
    sc.scrollLeft = wx * Z - px;
    sc.scrollTop = wy * Z - py;
    document.getElementById("zv").textContent = Math.round(Z * 100) + "%";
  }
  document.getElementById("scene").addEventListener(
    "wheel",
    function (e) {
      if (!(e.metaKey || e.ctrlKey)) return;
      e.preventDefault();
      var r = this.getBoundingClientRect();
      setZ(Z * Math.exp(-e.deltaY * 0.0025), e.clientX - r.left, e.clientY - r.top);
    },
    { passive: false },
  );
  document.getElementById("zo").onclick = function () {
    setZ(Z / 1.2);
  };
  document.getElementById("zi").onclick = function () {
    setZ(Z * 1.2);
  };
  document.getElementById("zv").onclick = function () {
    setZ(1);
  };
  var VIEW = { names: true, frames: true };
  try {
    var vv = JSON.parse(localStorage.getItem("cbs-view") || "{}");
    if (vv.names === false) VIEW.names = false;
    if (vv.frames === false) VIEW.frames = false;
  } catch (e) {}
  function syncVB() {
    document.getElementById("vn").className = VIEW.names ? "" : "off";
    document.getElementById("vf").className = VIEW.frames ? "" : "off";
    svg.classList.toggle("nonames", !VIEW.names);
  }
  function saveView() {
    try {
      localStorage.setItem("cbs-view", JSON.stringify(VIEW));
    } catch (e) {}
  }
  document.getElementById("vn").onclick = function () {
    VIEW.names = !VIEW.names;
    saveView();
    syncVB();
  };
  document.getElementById("vf").onclick = function () {
    VIEW.frames = !VIEW.frames;
    saveView();
    syncVB();
    frames();
  };
  function posOk(s) {
    var t = (s || "").trim().split(/\s+/);
    return (
      t.length === 3 &&
      t.every(function (x) {
        return /^(~|~?-?\d+(\.\d+)?)$/.test(x);
      })
    );
  }
  var edSel = document.getElementById("ed");
  edSel.value = ED;
  edSel.onchange = function () {
    ED = this.value;
    try {
      localStorage.setItem("cbs-ed", ED);
    } catch (e) {}
    render();
    renderInsp();
    save();
  };
  var MAG = false;
  document.getElementById("mag").onclick = function () {
    MAG = !MAG;
    this.textContent = "Aimant : " + (MAG ? "on" : "off");
  };
  var W = 160,
    H = 80,
    clip = [],
    off = 0,
    mq = document.createElement("div");
  mq.style.cssText =
    "position:absolute;display:none;z-index:5;border:1px solid var(--sel);background:rgba(43,111,217,.15);pointer-events:none";
  world.appendChild(mq);

  // ==========================================================================
  // 15. ACTIONS — sélection, copier / coller, dupliquer, glisser-déposer, clavier
  // ==========================================================================
  function pick(ids) {
    selLink = null;
    gsel = [];
    sels = ids;
    sel = ids.length ? ids[ids.length - 1] : null;
    render();
    renderInsp();
  }
  function delSel() {
    if (selLink) {
      var lb = get(selLink);
      if (lb) lb.next = "";
      selLink = null;
      render();
      renderInsp();
      save();
      return;
    }
    if (!sels.length) return;
    var d = sels.slice();
    blocks = blocks.filter(function (b) {
      return d.indexOf(b.id) < 0;
    });
    blocks.forEach(function (b) {
      if (d.indexOf(b.next) >= 0) b.next = "";
    });
    pick([]);
    save();
  }
  function copySel() {
    clip = sels.map(function (i) {
      return JSON.parse(JSON.stringify(get(i)));
    });
  }
  function paste() {
    if (!clip.length) return;
    off += 40;
    var map = {},
      ids = [];
    clip.forEach(function (c) {
      map[c.id] = uid();
    });
    clip.forEach(function (c) {
      var b = JSON.parse(JSON.stringify(c));
      b.id = map[c.id];
      b.x = c.x + off;
      b.y = c.y + off;
      b.next = map[c.next] || "";
      blocks.push(b);
      ids.push(b.id);
    });
    pick(ids);
    save();
  }
  function dup() {
    if (!sels.length) return;
    var c = clip,
      o = off;
    copySel();
    off = 0;
    paste();
    clip = c;
    off = o;
  }
  document.getElementById("del").onclick = delSel;
  document.getElementById("dup").onclick = dup;
  world.addEventListener("pointerdown", function (e) {
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    if (e.button !== 0 || e.ctrlKey) return;
    try {
      world.setPointerCapture(e.pointerId);
    } catch (_) {}
    var cv = e.target.closest && e.target.closest(".cv");
    if (cv) {
      var cb = get(cv.parentNode.dataset.id);
      if (cb) setCollapsed(cb, !cb.c);
      return;
    }
    var gl = e.target.closest && e.target.closest(".gl");
    if (gl) {
      selGroup(gl.dataset.g, e.shiftKey || e.metaKey);
      return;
    }
    var lk = e.target.closest && e.target.closest("[data-lk]");
    if (lk) {
      selLink = lk.getAttribute("data-lk");
      sels = [];
      sel = null;
      render();
      renderInsp();
      return;
    }
    if (selLink) {
      selLink = null;
      links();
    }
    var n = e.target.closest(".blk"),
      sx = e.clientX,
      sy = e.clientY,
      addk = e.shiftKey || e.metaKey;
    if (!n) {
      var r = world.getBoundingClientRect(),
        x0 = (sx - r.left) / Z,
        y0 = (sy - r.top) / Z,
        base = addk ? sels.slice() : [];
      if (!addk && sels.length) pick([]);
      var mm = function (ev) {
        var x1 = (ev.clientX - r.left) / Z,
          y1 = (ev.clientY - r.top) / Z,
          l = Math.min(x0, x1),
          t = Math.min(y0, y1),
          w = Math.abs(x1 - x0),
          h = Math.abs(y1 - y0);
        mq.style.display = "block";
        mq.style.left = l + "px";
        mq.style.top = t + "px";
        mq.style.width = w + "px";
        mq.style.height = h + "px";
        var ids = base.slice();
        blocks.forEach(function (b) {
          if (
            !isHid(b) &&
            b.x < l + w &&
            b.x + bw(b) > l &&
            b.y < t + h &&
            b.y + 80 > t &&
            ids.indexOf(b.id) < 0
          )
            ids.push(b.id);
        });
        sels = ids;
        sel = ids.length ? ids[ids.length - 1] : null;
        render();
      };
      var mu = function () {
        document.removeEventListener("pointermove", mm);
        document.removeEventListener("pointerup", mu);
        document.removeEventListener("pointercancel", mu);
        mq.style.display = "none";
        renderInsp();
      };
      document.addEventListener("pointermove", mm);
      document.addEventListener("pointerup", mu);
      document.addEventListener("pointercancel", mu);
      return;
    }
    var b = get(n.dataset.id);
    if (addk) {
      var i = sels.indexOf(b.id);
      if (i >= 0) sels.splice(i, 1);
      else sels.push(b.id);
      sel = sels.length ? sels[sels.length - 1] : null;
      render();
      renderInsp();
      return;
    }
    if (sels.indexOf(b.id) < 0) pick([b.id]);
    else {
      sel = b.id;
      renderInsp();
    }
    var grp = sels.map(get),
      orig = grp.map(function (g) {
        return [g.x, g.y];
      }),
      pi = grp.indexOf(b),
      single = grp.length === 1,
      moved = false,
      snap = null;
    dragging = true;
    function mv(ev) {
      moved = true;
      var nx = orig[pi][0] + (ev.clientX - sx) / Z,
        ny = orig[pi][1] + (ev.clientY - sy) / Z;
      snap = null;
      if (single && MAG) {
        var best = 60;
        blocks.forEach(function (o) {
          if (o.id === b.id) return;
          [
            [bw(o), 0, "r"],
            [-bw(b), 0, "l"],
            [0, 80, "d"],
            [0, -80, "u"],
          ].forEach(function (q) {
            var d = Math.hypot(nx - (o.x + q[0]), ny - (o.y + q[1]));
            if (d < best && o.x + q[0] >= 0 && o.y + q[1] >= 0) {
              best = d;
              snap = { o: o, x: o.x + q[0], y: o.y + q[1], k: q[2] };
            }
          });
        });
      }
      if (snap) {
        nx = snap.x;
        ny = snap.y;
      } else {
        nx = Math.round(nx / 40) * 40;
        ny = Math.round(ny / 40) * 40;
      }
      var dx = nx - orig[pi][0],
        dy = ny - orig[pi][1];
      orig.forEach(function (o) {
        dx = Math.max(dx, -o[0]);
        dy = Math.max(dy, -o[1]);
      });
      grp.forEach(function (g, i) {
        g.x = orig[i][0] + dx;
        g.y = orig[i][1] + dy;
        var el = world.querySelector('[data-id="' + g.id + '"]');
        if (el) {
          el.style.left = g.x + "px";
          el.style.top = g.y + "px";
        }
      });
      links();
      frames();
    }
    function up() {
      document.removeEventListener("pointermove", mv);
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
      dragging = false;
      if (snap) {
        var o = snap.o,
          k = snap.k,
          sx2 = k === "r" || k === "l" ? bw(b) : 0,
          sy2 = k === "d" || k === "u" ? 80 : 0,
          fwd = k === "r" || k === "d",
          a = fwd
            ? o
            : blocks.filter(function (p) {
                return p.next === o.id && p.id !== b.id;
              })[0],
          c = a && a.next && a.next !== b.id ? get(a.next) : null;
        if (c) {
          var seen = {},
            t = c;
          while (t && !seen[t.id] && t.id !== b.id) {
            seen[t.id] = 1;
            t.x += sx2;
            t.y += sy2;
            t = get(t.next);
          }
          if (!fwd) {
            b.x = c.x - sx2;
            b.y = c.y - sy2;
          }
          a.next = b.id;
          if (!b.next) b.next = c.id;
          a.facing = sx2 ? "est" : "sud";
          b.facing = a.facing;
        } else if (fwd) {
          if (!o.next) o.next = b.id;
          o.facing = k === "r" ? "est" : "sud";
        } else {
          if (!b.next) b.next = o.id;
          b.facing = k === "l" ? "est" : "sud";
        }
        render();
        renderInsp();
      }
      if (moved) {
        autoLink(
          grp.map(function (g) {
            return g.id;
          }),
        );
        render();
        save();
      }
    }
    document.addEventListener("pointermove", mv);
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
  });
  document.addEventListener("keydown", function (e) {
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
    var m = e.metaKey || e.ctrlKey,
      k = e.key.toLowerCase();
    if ((e.key === "Delete" || e.key === "Backspace") && (sels.length || selLink)) {
      e.preventDefault();
      delSel();
    } else if (m && k === "c" && sels.length) {
      e.preventDefault();
      copySel();
      off = 0;
    } else if (m && k === "x" && sels.length) {
      e.preventDefault();
      copySel();
      off = -40;
      delSel();
    } else if (m && k === "v") {
      e.preventDefault();
      paste();
    } else if (m && k === "d" && sels.length) {
      e.preventDefault();
      dup();
    } else if (m && k === "z") {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
    } else if (m && k === "y") {
      e.preventDefault();
      redo();
    } else if (m && k === "g") {
      e.preventDefault();
      if (e.shiftKey) ungroup();
      else if (sels.length) makeGroup();
    } else if (m && k === "a") {
      e.preventDefault();
      pick(
        blocks.map(function (b) {
          return b.id;
        }),
      );
    }
  });
  syncVB();
  render();
  renderInsp();
  // stockage local + import/export

  // ==========================================================================
  // 16. IMPORT / EXPORT — fichier JSON, sauvegarde, démarrage
  // ==========================================================================
  function applyData(d) {
    if (!d || !Array.isArray(d.blocks)) return false;
    if (d.edition === "java" || d.edition === "bedrock") {
      ED = d.edition;
      edSel.value = ED;
    }
    groups = Array.isArray(d.groups) ? d.groups : [];
    blocks = d.blocks.filter(Boolean).map(function (b) {
      b.id = b.id || uid();
      if (!TYPES[b.type]) b.type = "impulse";
      b.x = Math.round((+b.x || 0) / 40) * 40;
      b.y = Math.round((+b.y || 0) / 40) * 40;
      b.c = !!b.c;
      b.name = b.name || "";
      b.command = b.command || "";
      b.note = b.note || "";
      b.pos = b.pos || "";
      b.delay = +b.delay || 0;
      b.facing = b.facing || "est";
      b.next = b.next || "";
      return b;
    });
    sels = [];
    gsel = [];
    sel = null;
    selLink = null;
    render();
    renderInsp();
    return true;
  }
  var KEY = "command-blocks-studio";
  docRef = {
    set: function (d) {
      try {
        localStorage.setItem(KEY, JSON.stringify(d));
      } catch (e) {}
      return Promise.resolve();
    },
  };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) applyData(JSON.parse(raw));
  } catch (e) {}
  setStatus("Enregistré dans ce navigateur");
  primeTex();
  hist = [snap()];
  hi = 0;
  document.getElementById("exp").onclick = function () {
    var bl = new Blob([JSON.stringify({ blocks: blocks, groups: groups, edition: ED }, null, 2)], {
        type: "application/json",
      }),
      a = document.createElement("a");
    a.href = URL.createObjectURL(bl);
    a.download = "scene-command-blocks.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  document.getElementById("imp").onclick = function () {
    document.getElementById("fi").click();
  };
  document.getElementById("fi").onchange = function () {
    var f = this.files[0];
    if (!f) return;
    var r = new FileReader();
    r.onload = function () {
      try {
        if (applyData(JSON.parse(r.result))) save();
      } catch (e) {
        alert("Fichier invalide");
      }
    };
    r.readAsText(f);
    this.value = "";
  };
})();
