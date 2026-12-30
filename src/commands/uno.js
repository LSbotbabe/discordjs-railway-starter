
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

function renderCards(
  cards,
  playable = null,
  currentColor = null
) {
  const W = 126;
  const H = 178;
  const GAP = 10;

  const columns = Math.min(
    5,
    Math.max(1, cards.length)
  );

  const rows = Math.max(
    1,
    Math.ceil(cards.length / columns)
  );

  const width = columns * W + (columns + 1) * GAP;
  const height = rows * H + (rows + 1) * GAP;

  const pixels = Buffer.alloc(width * height * 3);

  const white = [255, 251, 242];
  const ink = [27, 25, 35];
  const muted = [112, 125, 145];
  const mint = [133, 245, 179];

  function rect(x, y, w, h, color) {
    const startX = Math.max(0, x);
    const endX = Math.min(width, x + w);

    if (endX <= startX) return;

    const pattern = Buffer.from(color);

    for (
      let row = Math.max(0, y);
      row < Math.min(height, y + h);
      row++
    ) {
      pixels.fill(
        pattern,
        (row * width + startX) * 3,
        (row * width + endX) * 3
      );
    }
  }

  function word(text, center, y, scale, color) {
    const letters = [...text.toUpperCase()].map(
      c => GLYPH_ROWS[c] || GLYPH_ROWS[" "]
    );

    const widthUnits = letters.reduce(
      (sum, g) => sum + g[0].length + 1,
      -1
    );

    let x = Math.round(
      center - widthUnits * scale / 2
    );

    for (const glyph of letters) {
      for (let r = 0; r < glyph.length; r++) {
        for (
          let c = 0;
          c < glyph[r].length;
          c++
        ) {
          if (glyph[r][c] === "1") {
            rect(
              x + c * scale,
              y + r * scale,
              scale,
              scale,
              color
            );
          }
        }
      }

      x += (glyph[0].length + 1) * scale;
    }
  }

  rect(0, 0, width, height, [21, 23, 33]);

  cards.forEach((card, i) => {
    const x = GAP + (i % columns) * (W + GAP);

    const y = GAP +
      Math.floor(i / columns) * (H + GAP);

    const active =
      playable instanceof Set &&
      playable.has(i);

    const wild = card.kind === "wild";

    const color = wild
      ? [69, 48, 96]
      : COLORS[card.color].rgb;

    const light = wild || card.color !== "yellow"
      ? white
      : ink;

    const mark = card.kind === "number"
      ? String(card.number)
      : card.kind === "double"
        ? "DOUBLE"
        : ACTIONS[card.kind].toUpperCase();

    rect(x, y, W, H, active ? mint : muted);

    rect(
      x + 3,
      y + 3,
      W - 6,
      H - 6,
      color
    );

    rect(x + 8, y + 8, W - 16, 27, ink);

    word("LS", x + W / 2, y + 14, 2, white);

    rect(x + 8, y + 40, 4, 87, light);
    rect(x + W - 12, y + 40, 4, 87, light);

    if (wild) {
      Object.values(COLORS).forEach((entry, n) => {
        rect(
          x + 19 + n * 22,
          y + 46,
          22,
          9,
          entry.rgb
        );
      });
    }

    if (card.kind === "number") {
      word(mark, x + W / 2, y + 56, 8, light);
    } else {
      const scale = mark.length > 4 ? 2 : 3;

      word(mark, x + W / 2, y + 72, scale, light);

      if (card.kind === "double") {
        word("PLAY", x + W / 2, y + 94, 2, light);
      }
    }

    word(
      wild ? "WILD" : COLORS[card.color].title,
      x + W / 2,
      y + 120,
      2,
      light
    );

    rect(
      x + 8,
      y + 141,
      W - 16,
      29,
      active ? mint : ink
    );

    const footer = playable instanceof Set
      ? (active ? "PLAY" : "WAIT")
      : currentColor && wild
        ? COLORS[currentColor].title
        : "LS";

    word(
      footer,
      x + W / 2,
      y + 148,
      2,
      active ? ink : white
    );
  });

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
    pixels.copy(
      scanlines,
      y * (stride + 1) + 1,
      y * stride,
      (y + 1) * stride
    );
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
  ) return false;

  if (!interaction.customId.startsWith("lsuno_")) {
    return false;
  }

  try {
    console.log("LS UNO click:", interaction.customId);

    const handler = activeHandler;

    await interaction.deferReply({ flags: 64 });

    if (!handler || handler !== activeHandler) {
      await interaction.editReply({
        content: "💋 That LS UNO game has ended!"
      });

      return true;
    }

    await handler(interaction);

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

function colorButtons(turn) {
  return new ActionRowBuilder().addComponents(
    ...Object.entries(COLORS).map(([color, info]) =>
      new ButtonBuilder()
        .setCustomId(turn.base + "color_" + color)
        .setLabel(info.emoji + " " + info.title)
        .setStyle(buttonStyle(color))
    )
  );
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
    c => c.kind === "number"
  );

  const first = deck.splice(firstIndex, 1)[0];

  discard.push(first);

  let activeColor = first.color;

  function drawCard(player) {
    if (!deck.length && discard.length > 1) {
      const top = discard.pop();

      deck.push(...shuffle(discard.splice(0)));

      discard.push(top);
    }

    const card = deck.pop();

    if (card) {
      hands.get(player).push(card);
    }

    return card;
  }

  const prefix = "lsuno_" + game.startedAt + "_";

  let turnIndex = 0;
  let turnNo = 0;
  let currentTurn = null;
  let board = null;
  let lastAction = "Let's get LITTT! 🔥";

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

    // 🃏 SHOW PRIVATE CARDS WITH CLICKABLE BUTTONS

    if (customId === turn.base + "view") {
      const valid = new Set();
      const playable = [];
      const seen = new Set();
      const components = [];

      if (myTurn) {
        hand.forEach((card, index) => {
          if (!canPlay(card, top, activeColor)) return;

          valid.add(index);

          const key = cardKey(card);

          if (seen.has(key)) return;

          seen.add(key);
          playable.push({ card, index });
        });

        if (turn.wildIndex !== null) {
          components.push(colorButtons(turn));

        } else {
          for (
            let i = 0;
            i < playable.length;
            i += 5
          ) {
            const row = new ActionRowBuilder();

            for (
              const { card, index }
              of playable.slice(i, i + 5)
            ) {
              row.addComponents(
                new ButtonBuilder()
                  .setCustomId(
                    turn.base + "play_" + index
                  )
                  .setLabel(cardName(card))
                  .setStyle(buttonStyle(card.color))
              );
            }

            components.push(row);
          }
        }
      }

      const instructions = !myTurn
        ? "Wait for your turn, babe!"
        : turn.wildIndex !== null
          ? "🌈 Choose your Wild color."
          : playable.length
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

          components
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

    // ➕ DRAW CARD

    if (customId === turn.base + "draw") {
      if (turn.wildIndex !== null) {
        return await reply(
          "🌈 Choose your Wild color first!",
          { components: [colorButtons(turn)] }
        );
      }

      turn.finish({ type: "draw" });

      return await reply(
        "🃏 Drawing a card and passing!"
      );
    }

    // 🎴 CLICK A CARD TO PLAY IT

    if (customId.startsWith(turn.base + "play_")) {
      if (turn.wildIndex !== null) {
        return await reply(
          "🌈 Choose your Wild color first!",
          { components: [colorButtons(turn)] }
        );
      }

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

      if (card.kind === "wild") {
        turn.wildIndex = index;

        return await reply(
          "🌈 Choose the next color!",
          { components: [colorButtons(turn)] }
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

    // 🌈 WILD COLOR BUTTONS

    if (customId.startsWith(turn.base + "color_")) {
      const color = customId.slice(
        (turn.base + "color_").length
      );

      const index = turn.wildIndex;

      if (
        index === null ||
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
        COLORS[color].emoji + " " +
        COLORS[color].title +
        " is now active!"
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
      "➕ Draw — next player draws one extra card.\n" +
      "🔄 Swap — exchange a random card with the next player.\n" +
      "⏭️ Skip — skip the next player.\n" +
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

      const nextPlayer =
        players[(turnIndex + 1) % players.length];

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
        wildIndex: null,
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
          "\n\n⏳ 60 seconds. Tap My Cards to play!",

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
            turn.finish({ type: "stopped" });

          } else if (Date.now() >= deadline) {
            turn.finish({ type: "timeout" });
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

      let advance = 1;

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

        // 🏆 WINNER ANNOUNCEMENT

        if (!hand.length) {
          await channel.send({
            content:
              "🏆💋 **LS UNO WINNER!** 🏆\n\n" +
              "👑 Congratulations, <@" + player + ">!\n\n" +
              "You played every card! You ate that UP, babe! 😍🔥",

            allowedMentions: {
              parse: [],
              users: [player]
            }
          });

          return;
        }

        // ⚡ SPECIAL CARDS

        switch (card.kind) {
          case "wild":
            lastAction +=
              " 🌈 New color: " +
              COLORS[activeColor].title + ".";
            break;

          case "draw":
            lastAction += drawCard(nextPlayer)
              ? " ➕ <@" + nextPlayer +
                "> draws one extra card!"
              : " ➕ No card left to draw!";
            break;

          case "swap": {
            const nextHand = hands.get(nextPlayer);

            if (hand.length && nextHand.length) {
              const a = Math.floor(
                Math.random() * hand.length
              );

              const b = Math.floor(
                Math.random() * nextHand.length
              );

              [hand[a], nextHand[b]] =
                [nextHand[b], hand[a]];

              lastAction +=
                " 🔄 Swapped a random card with <@" +
                nextPlayer + ">!";
            }

            break;
          }

          case "skip":
            lastAction +=
              " ⏭️ <@" + nextPlayer +
              "> is skipped!";

            advance = 2;
            break;

          case "double":
            lastAction +=
              " ⚡ Take another turn, babe!";

            advance = 0;
            break;
        }

        if (hand.length === 1) {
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
            (drawn ? "drew a card." : "passed.");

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

      turnIndex =
        (turnIndex + advance) % players.length;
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
        ...players.map(id => hands.get(id).length)
      );

      const winners = players.filter(
        id => hands.get(id).length === minimum
      );

      await channel.send({
        content:
          "⏰ **LS UNO FINISHED — turn limit reached**\n\n" +
          "Fewest cards (" + minimum + "): " +
          winners.map(id =>
            "<@" + id + ">"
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
