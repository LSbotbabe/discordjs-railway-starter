
// 🌈 LS UNO — BOT BABE EDITION

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  AttachmentBuilder
} = require("discord.js");

const { deflateSync } = require("node:zlib");

const COLORS = {
  red: {
    title: "Red",
    emoji: "🔴",
    rgb: [207, 48, 61]
  },
  blue: {
    title: "Blue",
    emoji: "🔵",
    rgb: [37, 98, 189]
  },
  green: {
    title: "Green",
    emoji: "🟢",
    rgb: [20, 128, 76]
  },
  yellow: {
    title: "Yellow",
    emoji: "🟡",
    rgb: [249, 201, 61]
  }
};

const ACTIONS = {
  draw: "Draw",
  swap: "Swap",
  skip: "Skip",
  double: "Double Play",
  wild: "Wild"
};

const TURN_MS = 60000;
const MAX_TURNS = 120;

function shuffle(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }

  return cards;
}

function makeDeck() {
  const deck = [];

  for (const color of Object.keys(COLORS)) {
    for (let number = 1; number <= 9; number++) {
      deck.push({ color, kind: "number", number });
      deck.push({ color, kind: "number", number });
    }

    for (const kind of ["draw", "swap", "skip", "double"]) {
      deck.push({ color, kind });
    }
  }

  for (let i = 0; i < 4; i++) {
    deck.push({ color: null, kind: "wild" });
  }

  return shuffle(deck);
}

function cardName(card) {
  if (card.kind === "wild") return "🌈 Wild";

  const color = COLORS[card.color];

  return color.emoji + " " + color.title + " " +
    (card.kind === "number"
      ? card.number
      : ACTIONS[card.kind]);
}

function cardKey(card) {
  return [
    card.color,
    card.kind,
    card.number || ""
  ].join(":");
}

function canPlay(card, top, activeColor) {
  if (card.kind === "wild") return true;

  if (card.color === activeColor) return true;

  if (
    top.kind === "wild" ||
    card.kind !== top.kind
  ) {
    return false;
  }

  return card.kind !== "number" ||
    card.number === top.number;
}

// 🎨 LS CARD IMAGE GENERATOR

const GLYPHS = {
  A:"01110/10001/10001/11111/10001/10001/10001",
  B:"11110/10001/10001/11110/10001/10001/11110",
  C:"01111/10000/10000/10000/10000/10000/01111",
  D:"11110/10001/10001/10001/10001/10001/11110",
  E:"11111/10000/10000/11110/10000/10000/11111",
  F:"11111/10000/10000/11110/10000/10000/10000",
  G:"01111/10000/10000/10111/10001/10001/01111",
  H:"10001/10001/10001/11111/10001/10001/10001",
  I:"111/010/010/010/010/010/111",
  J:"00111/00010/00010/00010/10010/10010/01100",
  K:"10001/10010/10100/11000/10100/10010/10001",
  L:"10000/10000/10000/10000/10000/10000/11111",
  M:"10001/11011/10101/10101/10001/10001/10001",
  N:"10001/11001/10101/10011/10001/10001/10001",
  O:"01110/10001/10001/10001/10001/10001/01110",
  P:"11110/10001/10001/11110/10000/10000/10000",
  Q:"01110/10001/10001/10001/10101/10010/01101",
  R:"11110/10001/10001/11110/10100/10010/10001",
  S:"01111/10000/10000/01110/00001/00001/11110",
  T:"11111/00100/00100/00100/00100/00100/00100",
  U:"10001/10001/10001/10001/10001/10001/01110",
  V:"10001/10001/10001/10001/10001/01010/00100",
  W:"10001/10001/10001/10101/10101/11011/10001",
  X:"10001/10001/01010/00100/01010/10001/10001",
  Y:"10001/10001/01010/00100/00100/00100/00100",
  Z:"11111/00001/00010/00100/01000/10000/11111",
  "0":"01110/10001/10011/10101/11001/10001/01110",
  "1":"00100/01100/00100/00100/00100/00100/01110",
  "2":"01110/10001/00001/00010/00100/01000/11111",
  "3":"11110/00001/00001/01110/00001/00001/11110",
  "4":"00010/00110/01010/10010/11111/00010/00010",
  "5":"11111/10000/10000/11110/00001/00001/11110",
  "6":"01110/10000/10000/11110/10001/10001/01110",
  "7":"11111/00001/00010/00100/01000/01000/01000",
  "8":"01110/10001/10001/01110/10001/10001/01110",
  "9":"01110/10001/10001/01111/00001/00001/01110",
  " ":"000/000/000/000/000/000/000"
};

const GLYPH_ROWS = Object.fromEntries(
  Object.entries(GLYPHS).map(([letter, pattern]) => [
    letter,
    pattern.split("/")
  ])
);

function crc32(bytes) {
  let crc = 0xffffffff;

  for (const byte of bytes) {
    crc ^= byte;

    for (let i = 0; i < 8; i++) {
      crc = (crc >>> 1) ^
        (crc & 1 ? 0xedb88320 : 0);
    }
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(name, data) {
  const type = Buffer.from(name);

  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);

  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(
    crc32(Buffer.concat([type, data]))
  );

  return Buffer.concat([len, type, data, crc]);
}


function renderCards(cards, playable = null, currentColor = null) {
  const W = 144;
  const H = 218;
  const GAP = 13;

  const columns = Math.min(
    4, Math.max(1, cards.length)
  );

  const rows = Math.max(
    1, Math.ceil(cards.length / columns)
  );

  const width = columns * W + (columns + 1) * GAP;
  const height = rows * H + (rows + 1) * GAP;

  const AA = cards.length <= 16 ? 2 : 1;

  const sw = width * AA;
  const sh = height * AA;

  const buffer = Buffer.alloc(sw * sh * 3);

  // 👑 LS LUXURY COLORS

  const gold = [218, 172, 86];
  const lightGold = [255, 232, 173];
  const ivory = [255, 247, 228];
  const whiteForGradient = [255, 244, 224];
  const ink = [19, 15, 26];
  const mint = [137, 236, 183];

  function mix(a, b, amount) {
    return a.map((v, i) =>
      Math.round(
        v * (1 - amount) + b[i] * amount
      )
    );
  }

  function paint(x, y, w, h, sampler) {
    const left = Math.max(0, Math.floor(x * AA));
    const top = Math.max(0, Math.floor(y * AA));

    const right = Math.min(
      sw, Math.ceil((x + w) * AA)
    );

    const bottom = Math.min(
      sh, Math.ceil((y + h) * AA)
    );

    for (let py = top; py < bottom; py++) {
      for (let px = left; px < right; px++) {
        const color = sampler(
          (px + 0.5) / AA,
          (py + 0.5) / AA
        );

        if (!color) continue;

        const i = (py * sw + px) * 3;

        buffer[i] = color[0];
        buffer[i + 1] = color[1];
        buffer[i + 2] = color[2];
      }
    }
  }

  function rounded(x, y, w, h, radius, color) {
    paint(x, y, w, h, (px, py) => {
      const dx = Math.max(
        x + radius - px,
        0,
        px - (x + w - radius)
      );

      const dy = Math.max(
        y + radius - py,
        0,
        py - (y + h - radius)
      );

      if (
        dx * dx + dy * dy > radius * radius
      ) {
        return null;
      }

      return typeof color === "function"
        ? color(px, py)
        : color;
    });
  }

  function ellipse(cx, cy, rx, ry, color) {
    paint(
      cx - rx,
      cy - ry,
      rx * 2,
      ry * 2,
      (x, y) =>
        ((x - cx) / rx) ** 2 +
        ((y - cy) / ry) ** 2 <= 1
          ? color
          : null
    );
  }

  function line(x1, y1, x2, y2, thickness, color) {
    const r = thickness / 2;

    const dx = x2 - x1;
    const dy = y2 - y1;

    const length = dx * dx + dy * dy || 1;

    paint(
      Math.min(x1, x2) - r,
      Math.min(y1, y2) - r,
      Math.abs(dx) + thickness,
      Math.abs(dy) + thickness,

      (x, y) => {
        const t = Math.max(
          0,
          Math.min(
            1,
            ((x - x1) * dx + (y - y1) * dy) /
            length
          )
        );

        return (
          (x - x1 - t * dx) ** 2 +
          (y - y1 - t * dy) ** 2 <= r * r
        ) ? color : null;
      }
    );
  }

  function polygon(points, color) {
    const xs = points.map(p => p[0]);
    const ys = points.map(p => p[1]);

    const x = Math.min(...xs);
    const y = Math.min(...ys);

    paint(
      x,
      y,
      Math.max(...xs) - x,
      Math.max(...ys) - y,

      (px, py) => {
        let inside = false;

        for (
          let i = 0, j = points.length - 1;
          i < points.length;
          j = i++
        ) {
          const [a, b] = points[i];
          const [c, d] = points[j];

          if (
            (b > py) !== (d > py) &&
            px < (c - a) * (py - b) / (d - b) + a
          ) {
            inside = !inside;
          }
        }

        return inside ? color : null;
      }
    );
  }

  function diamond(x, y, size, color) {
    polygon([
      [x, y - size],
      [x + size * 0.68, y],
      [x, y + size],
      [x - size * 0.68, y]
    ], color);
  }

  // ✨ CUSTOM SMOOTH LETTERING

  const letters = {
    A:"06 20 46|14 34",
    B:"06 00 30 41 42 33 03|33 44 45 36 06",
    C:"40 10 01 05 16 46",
    D:"00 20 41 45 26 06 00",
    E:"40 00 06 46|03 33",
    F:"06 00 40|03 33",
    G:"40 10 01 05 16 46 43 23",
    H:"00 06|40 46|03 43",
    I:"00 40|20 26|06 46",
    J:"40 45 36 16 05",
    K:"00 06|40 03 46",
    L:"00 06 46",
    M:"06 00 23 40 46",
    N:"06 00 46 40",
    O:"10 30 41 45 36 16 05 01 10",
    P:"06 00 30 41 42 33 03",
    Q:"10 30 41 45 36 16 05 01 10|33 46",
    R:"06 00 30 41 42 33 03|23 46",
    S:"40 10 01 02 13 33 44 45 36 06",
    T:"00 40|20 26",
    U:"00 05 16 36 45 40",
    V:"00 26 40",
    W:"00 16 23 36 40",
    X:"00 46|40 06",
    Y:"00 23 40|23 26",
    Z:"00 40 06 46",
    "0":"10 30 41 45 36 16 05 01 10",
    "1":"10 20 26|06 46",
    "2":"01 10 30 41 42 06 46",
    "3":"00 30 41 42 23 43 45 36 06",
    "4":"30 04 44|40 46",
    "5":"40 00 03 33 44 45 36 06",
    "6":"40 10 01 05 16 36 45 44 33 03",
    "7":"00 40 16",
    "8":"10 30 41 42 33 13 02 01 10|13 04 05 16 36 45 44 33",
    "9":"43 13 02 01 10 30 41 45 36 06",
    " ":""
  };

  function word(text, center, y, height, weight, color) {
    const chars = [...String(text).toUpperCase()];

    const step = height / 6;
    const gap = 1.7 * step;
    const charWidth = 4 * step;

    const total =
      chars.length * charWidth +
      Math.max(0, chars.length - 1) * gap;

    let x = center - total / 2;

    for (const ch of chars) {
      const glyph = letters[ch] || "";

      for (const path of glyph.split("|")) {
        const points = path.split(" ").filter(Boolean);

        for (let i = 1; i < points.length; i++) {
          const a = points[i - 1];
          const b = points[i];

          line(
            x + Number(a[0]) * step,
            y + Number(a[1]) * step,
            x + Number(b[0]) * step,
            y + Number(b[1]) * step,
            weight,
            color
          );
        }
      }

      x += charWidth + gap;
    }
  }

  // 👑 GOLD CROWN

  function crown(x, y) {
    polygon([
      [x - 12, y - 5],
      [x - 7, y + 1],
      [x, y - 7],
      [x + 7, y + 1],
      [x + 12, y - 5],
      [x + 9, y + 8],
      [x - 9, y + 8]
    ], lightGold);

    line(
      x - 9, y + 11,
      x + 9, y + 11,
      2, gold
    );

    ellipse(
      x, y + 3,
      1.8, 1.8,
      [216, 63, 115]
    );
  }

  // 💋 BOT BABE KISS

  function lips(x, y) {
    const pink = [235, 83, 132];

    polygon([
      [x - 8, y],
      [x - 4, y - 4],
      [x, y - 2],
      [x + 4, y - 4],
      [x + 8, y],
      [x + 4, y + 4],
      [x, y + 5],
      [x - 4, y + 4]
    ], pink);

    line(
      x - 5, y + 0.5,
      x, y + 1.5,
      0.8, ink
    );

    line(
      x, y + 1.5,
      x + 5, y + 0.5,
      0.8, ink
    );
  }

  const background = Buffer.from([15, 13, 22]);

  buffer.fill(background);

  // 🎴 DRAW LUXURY LS CARDS

  cards.forEach((card, i) => {
    const x = GAP + (i % columns) * (W + GAP);

    const y = GAP +
      Math.floor(i / columns) * (H + GAP);

    const center = x + W / 2;

    const active =
      playable instanceof Set && playable.has(i);

    const wild = card.kind === "wild";

    const base = wild
      ? [120, 55, 113]
      : COLORS[card.color].rgb;

    // Gold borders and rich colored backgrounds

    rounded(
      x, y + 2, W, H,
      15, [6, 5, 10]
    );

    rounded(
      x, y, W, H,
      14, active ? mint : gold
    );

    rounded(
      x + 2, y + 2,
      W - 4, H - 4,
      12, ink
    );

    const shades = Array.from(
      { length: H * AA + 1 },
      (_, n) => {
        const t = n / (H * AA);

        return mix(
          mix(
            base,
            whiteForGradient,
            0.10 * (1 - t)
          ),
          ink,
          0.08 + t * 0.48
        );
      }
    );

    rounded(
      x + 4, y + 4,
      W - 8, H - 8,
      10,
      (px, py) =>
        shades[Math.floor((py - y) * AA)]
    );

    // 👑 LS branding

    rounded(
      x + 12, y + 12,
      W - 24, 35,
      9, ink
    );

    crown(x + 28, y + 26);

    word(
      "LS",
      center + 4,
      y + 20,
      17, 2.6,
      lightGold
    );

    lips(x + W - 24, y + 28);

    // ✨ Central gold-bordered panel

    rounded(
      x + 15, y + 55,
      W - 30, 108,
      14, gold
    );

    rounded(
      x + 16.5, y + 56.5,
      W - 33, 105,
      12, mix(ink, base, 0.13)
    );

    // 🌈 Wild card rainbow details

    if (wild) {
      const colors = Object.values(COLORS);

      colors.forEach((entry, n) => {
        rounded(
          x + 28 + n * 22,
          y + 65,
          19, 6,
          2, entry.rgb
        );
      });
    }

    // 🃏 Large card numbers and actions

    if (card.kind === "number") {
      word(
        card.number,
        center + 1,
        y + 77,
        65, 8.5,
        [8, 6, 13]
      );

      word(
        card.number,
        center,
        y + 74,
        65, 8.5,
        ivory
      );

    } else if (card.kind === "double") {
      word(
        "DOUBLE",
        center, y + 86,
        19, 2.5, ivory
      );

      word(
        "PLAY",
        center, y + 117,
        21, 2.8, lightGold
      );

    } else {
      word(
        ACTIONS[card.kind],
        center, y + 96,
        24, 3.1, ivory
      );
    }

    diamond(
      x + 23, y + 153,
      3, lightGold
    );

    diamond(
      x + W - 23, y + 153,
      3, lightGold
    );

    // Color label

    word(
      wild ? "WILD" : COLORS[card.color].title,
      center,
      y + 170,
      12,
      1.8,
      ivory
    );

    // 💚 Highlight playable cards

    rounded(
      x + 12, y + 189,
      W - 24, 21,
      6, active ? mint : ink
    );

    const footer = active
  ? "PLAY"
  : wild && currentColor
    ? COLORS[currentColor].title
    : "LIT SESSIONS";

    word(
      footer,
      center,
      y + 195,
      9,
      1.4,
      active ? ink : lightGold
    );
  });

  // Save the finished card image

  const header = Buffer.alloc(13);

  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);

  header[8] = 8;
  header[9] = 2;

  const stride = width * 3;

  const scanlines = Buffer.alloc(
    (stride + 1) * height
  );

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      for (let c = 0; c < 3; c++) {
        let sum = 0;

        for (let ay = 0; ay < AA; ay++) {
          for (let ax = 0; ax < AA; ax++) {
            sum += buffer[
              ((y * AA + ay) * sw + x * AA + ax) * 3 + c
            ];
          }
        }

        scanlines[
          y * (stride + 1) + 1 + x * 3 + c
        ] = Math.round(sum / (AA * AA));
      }
    }
  }

  return Buffer.concat([
    Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10
    ]),
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(scanlines)),
    pngChunk("IEND", Buffer.alloc(0))
  ]);
}




// 🌈 LS UNO GAME ENGINE

let activeHandler = null;

async function handleInteraction(interaction) {
  if (
    !interaction.isButton() &&
    !interaction.isStringSelectMenu()
  ) {
    return false;
  }

  if (!interaction.customId.startsWith("lsuno_")) {
    return false;
  }

  try {
    const handler = activeHandler;

    await interaction.deferReply({ flags: 64 });

    if (!handler || handler !== activeHandler) {
      await interaction.editReply({
        content: "💋 That LS UNO game has ended!"
      });
    } else {
      await handler(interaction);
    }

  } catch (error) {
    console.error("LS UNO interaction error:", error);

    const content =
      "😭 Sorry babe, try the latest game button!";

    if (interaction.deferred || interaction.replied) {
      await interaction.editReply({
        content
      }).catch(() => {});

    } else {
      await interaction.reply({
        content,
        flags: 64
      }).catch(() => {});
    }
  }

  return true;
}

function buttonStyle(color) {
  if (color === "red") return ButtonStyle.Danger;
  if (color === "blue") return ButtonStyle.Primary;
  if (color === "green") return ButtonStyle.Success;

  return ButtonStyle.Secondary;
}

async function play(channel, game, isActive) {
  const players = [...new Set(game.players)];

  if (players.length < 2 || players.length > 10) {
    await channel.send(
      "💔 LS UNO needs 2–10 players, babes!"
    );

    return;
  }

  const deck = makeDeck();
  const discard = [];
  const hands = new Map();
  const missed = new Map();

  for (const player of players) {
    hands.set(player, deck.splice(0, 6));
    missed.set(player, 0);
  }

  const firstIndex = deck.findIndex(
    card => card.kind === "number"
  );

  const first = deck.splice(firstIndex, 1)[0];

  discard.push(first);

  let activeColor = first.color;
  let turnIndex = 0;
  let turnNo = 0;
  let currentTurn = null;
  let board = null;
  let lastAction = "Let's get LITTT! 🔥";

  const prefix = "lsuno_" + game.startedAt + "_";

  // ➕ DRAW FROM THE DECK

  function drawCard(id) {
    if (!deck.length && discard.length > 1) {
      const top = discard.pop();

      deck.push(...shuffle(discard.splice(0)));

      discard.push(top);
    }

    const card = deck.pop();

    if (card) {
      hands.get(id).push(card);
    }

    return card;
  }

  function rowsOf(buttons) {
    const rows = [];

    for (let i = 0; i < buttons.length; i += 5) {
      rows.push(
        new ActionRowBuilder().addComponents(
          ...buttons.slice(i, i + 5)
        )
      );
    }

    return rows;
  }

  // 🌈 WILD COLOR SELECTION

  function chooseColor(turn) {
    return {
      content: "🌈 **Choose the next color, babe!**",

      components: rowsOf(
        Object.entries(COLORS).map(([color, info]) =>
          new ButtonBuilder()
            .setCustomId(turn.base + "color_" + color)
            .setLabel(info.emoji + " " + info.title)
            .setStyle(buttonStyle(color))
        )
      )
    };
  }

  // 🔄 FULL HAND SWAP SELECTION

  function chooseSwap(turn) {
    const targets = players.filter(
      id => id !== turn.player
    );

    return {
      content:
        "🔄 **SWAP HANDS — WHO ARE YOU CHOOSING?** 😈\n\n" +
        "Trade your entire remaining hand with another player!\n\n" +
        targets.map(id =>
          "Player " + (players.indexOf(id) + 1) +
          ": <@" + id + "> — " +
          hands.get(id).length + " cards"
        ).join("\n"),

      components: rowsOf(
        targets.map(id => {
          const name =
            channel.guild?.members?.cache?.get(id)?.displayName ||
            "Player " + (players.indexOf(id) + 1);

          return new ButtonBuilder()
            .setCustomId(turn.base + "swap_" + id)
            .setLabel(
              name.slice(0, 50) +
              " • " +
              hands.get(id).length +
              " cards"
            )
            .setStyle(ButtonStyle.Primary);
        })
      ),

      allowedMentions: {
        parse: []
      }
    };
  }

  function pendingPrompt(turn) {
    return turn.pending.kind === "wild"
      ? chooseColor(turn)
      : chooseSwap(turn);
  }

  async function handleClick(interaction) {
    const reply = (content, extra = {}) =>
      interaction.editReply({
        content,
        ...extra
      });

    const turn = currentTurn;
    const id = interaction.user.id;
    const customId = interaction.customId;

    if (
      !isActive() ||
      !turn ||
      turn.done ||
      !customId.startsWith(turn.base)
    ) {
      return await reply(
        "💋 This turn has ended. Use the latest game message!"
      );
    }

    if (!players.includes(id)) {
      return await reply(
        "💔 You didn't join this game, babe!"
      );
    }

    const hand = hands.get(id);
    const top = discard[discard.length - 1];
    const myTurn = id === turn.player;

    // 🃏 PRIVATE CARD DISPLAY

    if (customId === turn.base + "view") {
      if (myTurn && turn.pending) {
        return await interaction.editReply(
          pendingPrompt(turn)
        );
      }

      const valid = new Set();
      const seen = new Set();
      const buttons = [];

      if (myTurn) {
        hand.forEach((card, index) => {
          if (!canPlay(card, top, activeColor)) return;

          valid.add(index);

          const key = cardKey(card);

          if (seen.has(key)) return;

          seen.add(key);

          buttons.push(
            new ButtonBuilder()
              .setCustomId(turn.base + "play_" + index)
              .setLabel(cardName(card))
              .setStyle(buttonStyle(card.color))
          );
        });
      }

      const instructions = !myTurn
        ? "Wait for your turn, babe!"
        : buttons.length
          ? "Tap a matching card button below to play it!"
          : "No matching cards. Tap Draw & Pass on the game board.";

      return await reply(
        "💋 **YOUR PRIVATE CARDS** — " +
        hand.length + " card(s)\n\n" +
        instructions,
        {
          files: [
            new AttachmentBuilder(
              renderCards(
                hand,
                myTurn ? valid : null
              ),
              { name: "your-cards.png" }
            )
          ],

          components: rowsOf(buttons)
        }
      );
    }

    if (!myTurn) {
      return await reply(
        "💋 It's not your turn yet!"
      );
    }

    if (!interaction.isButton()) {
      return await reply(
        "💋 Use the latest card buttons!"
      );
    }

    // 🌈 COMPLETE WILD OR SWAP SELECTION

    if (turn.pending) {
      const { kind, index } = turn.pending;

      if (
        kind === "wild" &&
        customId.startsWith(turn.base + "color_")
      ) {
        const color = customId.slice(
          (turn.base + "color_").length
        );

        if (
          hand[index]?.kind !== "wild" ||
          !Object.hasOwn(COLORS, color)
        ) {
          return await reply(
            "💔 That Wild selection expired!"
          );
        }

        turn.finish({
          type: "play",
          index,
          color
        });

        return await reply(
          "🌈 Wild played! " +
          COLORS[color].title +
          " is now active!"
        );
      }

      if (
        kind === "swap" &&
        customId.startsWith(turn.base + "swap_")
      ) {
        const target = customId.slice(
          (turn.base + "swap_").length
        );

        if (
          hand[index]?.kind !== "swap" ||
          target === id ||
          !players.includes(target)
        ) {
          return await reply(
            "💔 That player can't be selected!"
          );
        }

        turn.finish({
          type: "play",
          index,
          target
        });

        return await reply(
          "🔄 Swap locked in, babe!"
        );
      }

      return await interaction.editReply(
        pendingPrompt(turn)
      );
    }

    // ➕ DRAW & PASS

    if (customId === turn.base + "draw") {
      turn.finish({
        type: "draw"
      });

      return await reply(
        "🃏 Drawing a card and passing!"
      );
    }

    // 🎴 PLAY CARD

    if (customId.startsWith(turn.base + "play_")) {
      const index = Number(
        customId.slice(
          (turn.base + "play_").length
        )
      );

      const card = hand[index];

      if (
        !Number.isInteger(index) ||
        !card ||
        !canPlay(card, top, activeColor)
      ) {
        return await reply(
          "💔 That card doesn't match, babe!"
        );
      }

      if (
        card.kind === "wild" ||
        (card.kind === "swap" && hand.length > 1)
      ) {
        turn.pending = {
          kind: card.kind,
          index
        };

        return await interaction.editReply(
          pendingPrompt(turn)
        );
      }

      turn.finish({
        type: "play",
        index
      });

      return await reply(
        "💋 You played " + cardName(card) + "!"
      );
    }

    await reply(
      "💋 Use the latest game board!"
    );
  }

  activeHandler = handleClick;

  try {
    await channel.send(
      "🌈🃏 **WELCOME TO LS UNO — BOT BABE EDITION!** 💋\n\n" +
      "Match the color, number or action. Wild can be played anytime.\n\n" +
      "🌈 Wild — choose the next color.\n" +
      "➕ Draw — next player receives one extra card before their turn.\n" +
      "🔄 Swap — choose someone and exchange your entire remaining hand.\n" +
      "⏭️ Skip — the next player's turn is skipped.\n" +
      "⚡ Double Play — take another turn.\n\n" +
      "Tap **My Cards**, then tap the card you want to play.\n" +
      "First to empty their hand wins! 🏆"
    );

    while (
      players.length > 1 &&
      isActive() &&
      turnNo < MAX_TURNS
    ) {
      const player = players[turnIndex];

      const nextIndex =
        (turnIndex + 1) % players.length;

      const nextPlayer = players[nextIndex];

      const hand = hands.get(player);

      const top = discard[discard.length - 1];

      const base = prefix + (++turnNo) + "_";

      let resolveMove;

      const movePromise = new Promise(resolve => {
        resolveMove = resolve;
      });

      const turn = {
        base,
        player,
        pending: null,
        done: false,
        timer: null,

        finish(action) {
          if (this.done) return;

          this.done = true;

          clearInterval(this.timer);

          resolveMove(action);
        }
      };

      currentTurn = turn;

      const buttons =
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(base + "view")
            .setLabel("🃏 My Cards")
            .setStyle(ButtonStyle.Primary),

          new ButtonBuilder()
            .setCustomId(base + "draw")
            .setLabel("➕ Draw & Pass")
            .setStyle(ButtonStyle.Secondary)
        );

      board = await channel.send({
        content:
          "🌈 **LS UNO — BOT BABE EDITION** 💋\n\n" +
          lastAction + "\n\n" +
          "👑 **Current turn:** <@" + player + ">\n" +
          "🃏 **Current card:** " + cardName(top) + "\n" +
          "🎨 **Match:** " +
          COLORS[activeColor].emoji + " " +
          COLORS[activeColor].title +
          (
            top.kind === "number"
              ? " or " + top.number
              : top.kind !== "wild"
                ? " or " + ACTIONS[top.kind]
                : ""
          ) +
          "\n\n**Cards remaining**\n" +
          players.map(id =>
            "<@" + id + "> — " +
            hands.get(id).length +
            (
              hands.get(id).length === 1
                ? " card 🚨"
                : " cards"
            )
          ).join("\n") +
          "\n\n⏳ " + (TURN_MS / 1000) +
          " seconds. Tap My Cards to play!",

        files: [
          new AttachmentBuilder(
            renderCards([top], null, activeColor),
            { name: "current-card.png" }
          )
        ],

        components: [buttons],

        allowedMentions: {
          parse: [],
          users: [player]
        }
      });

      if (!turn.done) {
        const deadline = Date.now() + TURN_MS;

        turn.timer = setInterval(() => {
          if (!isActive()) {
            turn.finish({
              type: "stopped"
            });

          } else if (Date.now() >= deadline) {
            turn.finish({
              type: "timeout"
            });
          }
        }, 1000);
      }

      const move = await movePromise;

      await board.edit({
        components: []
      }).catch(() => {});

      if (
        !isActive() ||
        move.type === "stopped"
      ) {
        return;
      }

      let nextTurn = nextIndex;

      if (move.type === "play") {
        missed.set(player, 0);

        const card = hand.splice(move.index, 1)[0];

        discard.push(card);

        activeColor = card.kind === "wild"
          ? move.color
          : card.color;

        lastAction =
          "💋 <@" + player + "> played **" +
          cardName(card) + "**!";

        // 🏆 WINNER

        if (!hand.length) {
          await channel.send({
            content:
              "🏆💋 **LS UNO WINNER!** 🏆\n\n" +
              "👑 Congratulations, <@" + player + ">!\n" +
              "You played every card! You ate that UP, babe! 😍🔥",

            allowedMentions: {
              parse: [],
              users: [player]
            }
          });

          return;
        }

        // ⚡ SPECIAL CARD EFFECTS

        switch (card.kind) {
          case "wild":
            lastAction +=
              "\n🌈 New color: **" +
              COLORS[activeColor].title + "**.";
            break;

          // ➕ ACTUALLY ADD A CARD TO THE NEXT HAND

          case "draw": {
            const before =
              hands.get(nextPlayer).length;

            const drawn = drawCard(nextPlayer);

            const after =
              hands.get(nextPlayer).length;

            if (drawn) {
              lastAction +=
                "\n➕ **<@" + nextPlayer +
                "> received an extra card!** " +
                "(" + before + " → " +
                after + " cards)";

            } else {
              lastAction +=
                "\n➕ No cards were available to draw.";
            }

            console.log(
              "LS UNO DRAW:",
              nextPlayer,
              before,
              "->",
              after
            );

            break;
          }

          // ⏭️ SKIP THE NEXT PLAYER

          case "skip":
            nextTurn =
              (nextIndex + 1) % players.length;

            lastAction +=
              "\n⏭️ **<@" + nextPlayer +
              ">'s turn was skipped!**\n" +
              "👑 Next up: <@" +
              players[nextTurn] + ">";

            console.log(
              "LS UNO SKIP:",
              nextPlayer,
              "next:",
              players[nextTurn]
            );

            break;

          // 🔄 SWAP ENTIRE HANDS

          case "swap": {
            const target = move.target;

            const theirHand = hands.get(target);

            if (!theirHand) {
              throw new Error(
                "LS UNO swap target unavailable"
              );
            }

            hands.set(player, theirHand);

            hands.set(target, hand);

            lastAction +=
              "\n🔄 **FULL HAND SWAP!**\n" +
              "<@" + player + "> now has " +
              theirHand.length + " cards.\n" +
              "<@" + target + "> now has " +
              hand.length + " cards.";

            console.log(
              "LS UNO SWAP:",
              player,
              theirHand.length,
              target,
              hand.length
            );

            if (hand.length === 1) {
              lastAction +=
                "\n🚨 <@" + target +
                "> has ONE card left!";
            }

            break;
          }

          // ⚡ ANOTHER TURN

          case "double":
            nextTurn = turnIndex;

            lastAction +=
              "\n⚡ **Take another turn, babe!**";

            break;
        }

        // 🚨 ONE CARD LEFT

        if (hands.get(player).length === 1) {
          lastAction +=
            "\n🚨 **LS UNO ALERT! <@" +
            player +
            "> has ONE card left!**";
        }

      } else {
        const drawn = drawCard(player);

        if (move.type === "timeout") {
          const count =
            (missed.get(player) || 0) + 1;

          missed.set(player, count);

          lastAction =
            "⏰ <@" + player +
            "> ran out of time and " +
            (
              drawn
                ? "drew a card."
                : "passed."
            );

          if (count >= 2) {
            deck.push(...hand);

            shuffle(deck);

            hands.delete(player);

            players.splice(turnIndex, 1);

            lastAction =
              "💔 <@" + player +
              "> was removed after 2 missed turns.";

            turnIndex %= players.length;

            continue;
          }

        } else {
          missed.set(player, 0);

          lastAction =
            "🃏 <@" + player + "> " +
            (
              drawn
                ? "drew a card and passed!"
                : "passed."
            );
        }
      }

      turnIndex = nextTurn;
    }

    if (!isActive()) return;

    if (players.length === 1) {
      await channel.send({
        content:
          "🏆 **LS UNO WINNER!** <@" +
          players[0] +
          "> is the last player remaining! 💋",

        allowedMentions: {
          parse: [],
          users: [players[0]]
        }
      });

    } else if (turnNo >= MAX_TURNS) {
      const minimum = Math.min(
        ...players.map(
          id => hands.get(id).length
        )
      );

      const winners = players.filter(
        id => hands.get(id).length === minimum
      );

      await channel.send({
        content:
          "⏰ **LS UNO FINISHED — turn limit reached**\n\n" +
          "Fewest cards (" + minimum + "): " +
          winners.map(
            id => "<@" + id + ">"
          ).join(", ") +
          " 🏆",

        allowedMentions: {
          parse: [],
          users: winners
        }
      });
    }

  } finally {
    if (activeHandler === handleClick) {
      activeHandler = null;
    }

    if (currentTurn) {
      clearInterval(currentTurn.timer);
    }

    if (board) {
      await board.edit({
        components: []
      }).catch(() => {});
    }
  }
}

module.exports = {
  play,
  handleInteraction
};
