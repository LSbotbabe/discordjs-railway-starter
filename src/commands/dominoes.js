// 👑 LS DOMINOES — BOT BABE EDITION

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder
} = require("discord.js");

const { deflateSync } = require("node:zlib");

const TURN_MS = 60000;

const PIPS = [
  [],
  [4],
  [0,8],
  [0,4,8],
  [0,2,6,8],
  [0,2,4,6,8],
  [0,2,3,5,6,8]
];

function shuffle(tiles) {
  for (let i = tiles.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [tiles[i], tiles[j]] = [tiles[j], tiles[i]];
  }

  return tiles;
}

function makeDeck() {
  const tiles = [];

  for (let a = 0; a <= 6; a++) {
    for (let b = a; b <= 6; b++) {
      tiles.push({
        id: a + "_" + b,
        a,
        b
      });
    }
  }

  return shuffle(tiles);
}

function tileName(tile) {
  return tile.a + "–" + tile.b;
}

function sides(tile, chain) {
  const left = chain[0].a;
  const right = chain.at(-1).b;

  return [
    ...(tile.a === left || tile.b === left
      ? ["left"] : []),

    ...(tile.a === right || tile.b === right
      ? ["right"] : [])
  ];
}

function placeTile(tile, side, chain) {
  if (!sides(tile, chain).includes(side)) {
    throw new Error(
      "Domino does not match that end"
    );
  }

  const reversed = {
    id: tile.id,
    a: tile.b,
    b: tile.a
  };

  if (side === "left") {
    chain.unshift(
      tile.b === chain[0].a
        ? tile
        : reversed
    );
  } else {
    chain.push(
      tile.a === chain.at(-1).b
        ? tile
        : reversed
    );
  }
}

// 🎨 LS DOMINO IMAGE GENERATOR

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

function chunk(name, data) {
  const type = Buffer.from(name);
  const size = Buffer.alloc(4);
  const crc = Buffer.alloc(4);

  size.writeUInt32BE(data.length);

  crc.writeUInt32BE(
    crc32(Buffer.concat([type, data]))
  );

  return Buffer.concat([
    size, type, data, crc
  ]);
}

// 🁫 AUTOMATIC DOMINO TABLE LAYOUT

function boardLayout(chain) {
  return chain.map((tile, i) => {
    const lane = Math.floor(i / 6);
    const position = i % 6;
    const forward = lane % 2 === 0;

    if (position < 4) {
      return {
        tile,

        x: 1 + 2 * (
          forward ? position : 3-position
        ),

        y: lane * 3,

        direction: forward
          ? "right"
          : "left",

        openStart: i === 0,

        openEnd: i === chain.length-1
      };
    }

    return {
      tile,

      x: forward ? 9 : 0,

      y: lane*3 + (position-4)*2,

      direction: "down",

      openStart: i === 0,

      openEnd: i === chain.length-1
    };
  });
}

function renderTiles(items, isHand = false) {
  const CELL = 44;
  const PAD = 16;
  const AA = 2;

  const minX = Math.min(
    ...items.map(t => t.x)
  );

  const minY = Math.min(
    ...items.map(t => t.y)
  );

  const maxX = Math.max(
    ...items.map(t =>
      t.x + (t.direction === "down" ? 1 : 2)
    )
  );

  const maxY = Math.max(
    ...items.map(t =>
      t.y + (t.direction === "down" ? 2 : 1)
    )
  );

  const width = Math.ceil(
    (maxX-minX)*CELL + PAD*2
  );

  const height = Math.ceil(
    (maxY-minY)*CELL + PAD*2
  );

  const sw = width*AA;
  const sh = height*AA;

  const pixels = Buffer.alloc(sw*sh*3);

  const gold = [201,165,91];
  const ivory = [251,239,209];
  const mint = [125,236,171];
  const ink = [32,29,30];

  function paint(
    x,y,w,h,color,
    inside = () => true
  ) {
    for (
      let py = Math.max(0,Math.floor(y*AA));
      py < Math.min(sh,Math.ceil((y+h)*AA));
      py++
    ) {
      for (
        let px = Math.max(0,Math.floor(x*AA));
        px < Math.min(sw,Math.ceil((x+w)*AA));
        px++
      ) {
        const fx = (px+0.5)/AA;
        const fy = (py+0.5)/AA;

        if (!inside(fx,fy)) continue;

        const k = (py*sw+px)*3;

        pixels[k] = color[0];
        pixels[k+1] = color[1];
        pixels[k+2] = color[2];
      }
    }
  }

  function rounded(x,y,w,h,r,color) {
    paint(x,y,w,h,color,(px,py) => {
      const dx = Math.max(
        x+r-px,
        0,
        px-(x+w-r)
      );

      const dy = Math.max(
        y+r-py,
        0,
        py-(y+h-r)
      );

      return dx*dx + dy*dy <= r*r;
    });
  }

  function circle(x,y,r,color) {
    paint(
      x-r,y-r,r*2,r*2,color,
      (px,py) =>
        (px-x)**2+(py-y)**2 <= r*r
    );
  }

  pixels.fill(
    Buffer.from(
      isHand ? [18,16,23] : [15,35,29]
    )
  );

  rounded(
    3,3,width-6,height-6,9,gold
  );

  rounded(
    5,5,width-10,height-10,8,
    isHand ? [23,21,30] : [31,67,53]
  );

  for (const item of items) {
    const { tile,direction } = item;

    const vertical = direction === "down";

    const x = PAD+(item.x-minX)*CELL+1;
    const y = PAD+(item.y-minY)*CELL+1;

    const w = (vertical?CELL:CELL*2)-2;
    const h = (vertical?CELL*2:CELL)-2;

    rounded(
      x,y+2,w,h,5,[13,21,18]
    );

    rounded(
      x,y,w,h,5,
      item.playable ? mint : gold
    );

    rounded(
      x+2,y+2,w-4,h-4,3,ivory
    );

    const values = direction === "left"
      ? [tile.b,tile.a]
      : [tile.a,tile.b];

    const entry = direction === "left"
      ? 1 : 0;

    const exit = 1-entry;

    values.forEach((value,j) => {
      const hx = x+(vertical?0:j*CELL);
      const hy = y+(vertical?j*CELL:0);

      const open =
        (item.openStart && j===entry) ||
        (item.openEnd && j===exit);

      if (open) {
        rounded(
          hx+2,hy+2,CELL-6,CELL-6,4,mint
        );

        rounded(
          hx+4,hy+4,CELL-10,CELL-10,3,ivory
        );
      }

      for (const pip of PIPS[value]) {
        const px = hx+12+(pip%3)*9;

        const py =
          hy+12+Math.floor(pip/3)*9;

        circle(px,py,3.2,ink);
      }
    });

    if (vertical) {
      paint(
        x+5,y+CELL-1,w-10,1,gold
      );
    } else {
      paint(
        x+CELL-1,y+5,1,h-10,gold
      );
    }
  }

  const header = Buffer.alloc(13);

  header.writeUInt32BE(width,0);
  header.writeUInt32BE(height,4);

  header[8] = 8;
  header[9] = 2;

  const stride = width*3;

  const raw = Buffer.alloc(
    (stride+1)*height
  );

  for (let y=0;y<height;y++) {
    for (let x=0;x<width;x++) {
      for (let c=0;c<3;c++) {
        let total = 0;

        for (let dy=0;dy<AA;dy++) {
          for (let dx=0;dx<AA;dx++) {
            total += pixels[
              ((y*AA+dy)*sw+x*AA+dx)*3+c
            ];
          }
        }

        raw[y*(stride+1)+1+x*3+c] =
          Math.round(total/(AA*AA));
      }
    }
  }

  return Buffer.concat([
    Buffer.from([
      137,80,78,71,13,10,26,10
    ]),

    chunk("IHDR",header),

    chunk("IDAT",deflateSync(raw)),

    chunk("IEND",Buffer.alloc(0))
  ]);
}

function renderBoard(chain) {
  return renderTiles(
    boardLayout(chain)
  );
}

// 👑 COMBINED BOARD AND PRIVATE HAND

function renderPrivateTable(hand,chain,myTurn) {
  const table = boardLayout(chain);

  const left = Math.min(
    ...table.map(t => t.x)
  );

  const right = Math.max(
    ...table.map(t =>
      t.x+(t.direction==="down"?1:2)
    )
  );

  const bottom = Math.max(
    ...table.map(t =>
      t.y+(t.direction==="down"?2:1)
    )
  );

  const columns = Math.max(
    1,Math.min(7,hand.length)
  );

  const handStart =
    (left+right-columns)/2;

  const privateTiles = hand.map((tile,i) => ({
    tile,

    x:handStart+(i%columns),

    y:bottom+1+Math.floor(i/columns)*3,

    direction:"down",

    playable:
      myTurn && sides(tile,chain).length>0
  }));

  return renderTiles([
    ...table,
    ...privateTiles
  ]);
}

// 🎮 LS DOMINOES INTERACTIONS

let activeHandler = null;

async function handleInteraction(interaction) {
  if (
    !interaction.isButton() ||
    !interaction.customId.startsWith("lsdom_")
  ) return false;

  try {
    const handler = activeHandler;

    // 🔒 Refresh private panels instead
    // of sending additional messages

    if (interaction.message?.flags?.has(64)) {
      await interaction.deferUpdate();
    } else {
      await interaction.deferReply({
        flags:64
      });
    }

    if (!handler || handler!==activeHandler) {
      await interaction.editReply({
        content:
          "💋 This dominoes game has ended!",

        components:[],
        attachments:[]
      });

      return true;
    }

    await handler(interaction);

  } catch (error) {
    console.error(
      "LS DOMINOES interaction error:",
      error
    );

    const content =
      "😭 Try the latest game button, babe!";

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      await interaction.editReply({
        content,
        components:[],
        attachments:[]
      }).catch(() => {});

    } else {
      await interaction.reply({
        content,
        flags:64
      }).catch(() => {});
    }
  }

  return true;
}

// 👑 LS DOMINOES GAME ENGINE

async function play(channel,game,isActive) {
  const players = [...new Set(game.players)];

  if (players.length<2 || players.length>4) {
    await channel.send(
      "💔 LS Dominoes needs 2–4 players!"
    );

    return;
  }

  const deck = makeDeck();
  const hands = new Map();
  const missed = new Map();
  const chain = [];

  for (const id of players) {
    hands.set(id,deck.splice(0,7));
    missed.set(id,0);
  }

  // 🁫 Highest double opens the game

  let opening = null;

  for (const id of players) {
    for (const tile of hands.get(id)) {
      const rank =
        (tile.a===tile.b?100:0)+tile.a+tile.b;

      if (!opening || rank>opening.rank) {
        opening = {
          id,
          tile,
          rank
        };
      }
    }
  }

  hands.set(
    opening.id,

    hands.get(opening.id).filter(
      t => t.id!==opening.tile.id
    )
  );

  chain.push(opening.tile);

  let turnIndex =
    (players.indexOf(opening.id)+1)%players.length;

  let turnNo = 0;
  let blocked = 0;
  let current = null;
  let board = null;

  let lastAction =
    "<@"+opening.id+"> opened with **"+
    tileName(opening.tile)+"**!";

  const prefix =
    "lsdom_"+game.startedAt+"_";

  function rows(buttons) {
    const result = [];

    for (let i=0;i<buttons.length;i+=5) {
      result.push(
        new ActionRowBuilder().addComponents(
          ...buttons.slice(i,i+5)
        )
      );
    }

    return result;
  }

  function openEnds() {
    return (
      "⟵ Left: **"+chain[0].a+
      "** | Right: **"+chain.at(-1).b+
      "** ⟶"
    );
  }

  function tileButtons(hand,turn) {
    return hand
      .filter(t => sides(t,chain).length)
      .map(tile =>
        new ButtonBuilder()
          .setCustomId(
            turn.base+"play_"+tile.id
          )

          .setLabel(tileName(tile))

          .setStyle(ButtonStyle.Success)
      );
  }

  function drawButton(turn) {
    return new ButtonBuilder()
      .setCustomId(turn.base+"draw")

      .setLabel(
        deck.length
          ? "➕ Draw Tile"
          : "✋ Pass"
      )

      .setStyle(ButtonStyle.Secondary);
  }

  // 💋 PRIVATE GAME TABLE

  function handPayload(id,turn,extra="") {
    const hand = hands.get(id);

    const myTurn = id===turn.player;

    const buttons = myTurn
      ? tileButtons(hand,turn)
      : [];

    const hasMatch = hand.some(
      tile => sides(tile,chain).length
    );

    if (myTurn && !buttons.length) {
      buttons.push(drawButton(turn));
    }

    return {
      content:
        "👑 **LS DOMINO LOUNGE** 💋\n\n"+
        openEnds()+"\n"+
        "**Your private dominoes:** "+
        hand.length+"\n\n"+
        extra+
        (
          myTurn
            ? (
              hasMatch
                ? "💚 Tap a matching domino to play!"
                : "➕ Draw a tile or pass."
            )
            : "💋 Wait for your turn!"
        ),

      attachments:[],

      files:[
        new AttachmentBuilder(
          renderPrivateTable(
            hand,chain,myTurn
          ),

          {
            name:"ls-private-table.png"
          }
        )
      ],

      components:rows(buttons)
    };
  }

  // ⟵ CHOOSE LEFT OR RIGHT ⟶

  function endChoice(turn,tile) {
    return {
      content:
        "🁫 **Where should "+
        tileName(tile)+" go?**\n\n"+
        openEnds(),

      components:rows(
        sides(tile,chain).map(side =>
          new ButtonBuilder()
            .setCustomId(
              turn.base+"end_"+side
            )

            .setLabel(
              side==="left"
                ? "⟵ Left End"
                : "Right End ⟶"
            )

            .setStyle(ButtonStyle.Primary)
        )
      )
    };
  }

  // 🗑️ REMOVE PRIVATE PANEL AFTER PLAYING

  async function closePrivate(interaction) {
    try {
      await interaction.deleteReply();

    } catch (error) {
      await interaction.editReply({
        content:"💋 Turn complete.",
        components:[],
        attachments:[]
      }).catch(() => {});
    }
  }

  async function handleClick(interaction) {
    const id = interaction.user.id;

    const custom = interaction.customId;

    const turn = current;

    const reply = content =>
      interaction.editReply({
        content,
        components:[],
        attachments:[]
      });

    if (
      !isActive() ||
      !turn ||
      turn.done ||
      !custom.startsWith(turn.base)
    ) {
      return await reply(
        "💋 That turn has ended!"
      );
    }

    if (!players.includes(id)) {
      return await reply(
        "💔 You didn't join this game!"
      );
    }

    const hand = hands.get(id);

    // 🁫 VIEW PRIVATE DOMINOES

    if (custom===turn.base+"view") {
      if (
        turn.player===id &&
        turn.pending
      ) {
        return await interaction.editReply(
          endChoice(turn,turn.pending)
        );
      }

      return await interaction.editReply(
        handPayload(id,turn)
      );
    }

    if (id!==turn.player) {
      return await reply(
        "💋 It's not your turn yet!"
      );
    }

    // ⟵ PLACE ON LEFT OR RIGHT ⟶

    if (turn.pending) {
      const side = custom.slice(
        (turn.base+"end_").length
      );

      if (
        custom.startsWith(turn.base+"end_") &&
        sides(turn.pending,chain).includes(side)
      ) {
        const tile = turn.pending;

        turn.finish({
          type:"play",
          tile,
          side
        });

        // No extra confirmation message

        return await closePrivate(interaction);
      }

      return await interaction.editReply(
        endChoice(turn,turn.pending)
      );
    }

    // ➕ DRAW TILE

    if (custom===turn.base+"draw") {
      if (
        hand.some(
          tile => sides(tile,chain).length
        )
      ) {
        return await interaction.editReply(
          handPayload(
            id,
            turn,
            "You already have a matching tile!\n\n"
          )
        );
      }

      if (!deck.length) {
        turn.finish({
          type:"pass"
        });

        return await closePrivate(interaction);
      }

      const tile = deck.pop();

      hand.push(tile);

      missed.set(id,0);

      turn.drew = true;

      // Refresh the private panel

      return await interaction.editReply(
        handPayload(
          id,
          turn,
          "🁫 You drew **"+
          tileName(tile)+"**.\n\n"
        )
      );
    }

    // 🁫 PLAY TILE

    if (custom.startsWith(turn.base+"play_")) {
      const tileId = custom.slice(
        (turn.base+"play_").length
      );

      const tile = hand.find(
        t => t.id===tileId
      );

      if (!tile) {
        return await reply(
          "💔 That domino is no longer in your hand."
        );
      }

      const valid = sides(tile,chain);

      if (!valid.length) {
        return await reply(
          "💔 That tile doesn't match!"
        );
      }

      if (valid.length===2) {
        turn.pending = tile;

        return await interaction.editReply(
          endChoice(turn,tile)
        );
      }

      turn.finish({
        type:"play",
        tile,
        side:valid[0]
      });

      // Delete private panel after playing

      return await closePrivate(interaction);
    }

    await reply(
      "💋 Use the latest domino buttons!"
    );
  }

  // 👑 PUBLIC GAME BOARD
  // ONE BOARD — NO EXTRA TURN REMINDERS

  async function updateBoard(
    content,
    components=[],
    pingPlayer=null,
    winnerIds=[]
  ) {
    const previousBoard = board;

    board = await channel.send({
      content,

      files:[
        new AttachmentBuilder(
          renderBoard(chain),

          {
            name:"ls-domino-board.png"
          }
        )
      ],

      components,

      allowedMentions:{
        parse:[],

        users:pingPlayer
          ? [pingPlayer]
          : winnerIds
      }
    });

    // 🗑️ Delete previous game board

    if (previousBoard) {
      await previousBoard.delete()
        .catch(async () => {
          await previousBoard.edit({
            components:[]
          }).catch(() => {});
        });
    }
  }

  function counts() {
    return players.map(id =>
      "<@"+id+"> — "+
      hands.get(id).length+" tiles"
    ).join("\n");
  }

  // 🏆 WINNER ANNOUNCEMENT

  async function finishGame(winners,reason) {
    await updateBoard(
      "🏆 **LS DOMINOES — "+reason+"** 💋\n\n"+
      "👑 Congratulations, "+
      winners.map(id =>
        "<@"+id+">"
      ).join(", ")+
      "! 🔥\n\n"+
      openEnds()+"\n\n"+
      counts(),

      [],
      null,
      winners
    );
  }

  activeHandler = handleClick;

  try {
    await channel.send(
      "👑 **WELCOME TO LS DOMINOES!** 💋\n\n"+
      "Match either open end. If both match, choose left or right.\n"+
      "No match? Draw until you can play or the pile is empty, then pass.\n"+
      "First to empty their hand wins! If everyone is blocked, the lowest pip total wins.\n"+
      "Each turn has 60 seconds. Two missed turns removes a player."
    );

    while (
      players.length>1 &&
      isActive()
    ) {
      const player = players[turnIndex];

      const base = prefix+(++turnNo)+"_";

      let resolveMove;

      const movePromise = new Promise(resolve => {
        resolveMove = resolve;
      });

      const turn = {
        base,
        player,

        pending:null,
        done:false,
        drew:false,
        timer:null,

        finish(action) {
          if (this.done) return;

          this.done = true;

          clearInterval(this.timer);

          resolveMove(action);
        }
      };

      current = turn;

      const buttons =
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(base+"view")
            .setLabel("🁫 My Dominoes")
            .setStyle(ButtonStyle.Primary),

          drawButton(turn)
        );

      // 🔔 Tag player directly on the board

      await updateBoard(
        "👑 **LS DOMINO LOUNGE** 💋\n\n"+
        lastAction+"\n\n"+
        "**Your turn:** <@"+player+">\n"+
        openEnds()+
        "\n🁫 Draw pile: "+deck.length+
        "\n\n"+counts()+
        "\n\n⏳ 60 seconds to play!",

        [buttons],

        player
      );

      // ⏳ TURN TIMER

      if (!turn.done) {
        const deadline = Date.now()+TURN_MS;

        turn.timer = setInterval(() => {
          if (!isActive()) {
            turn.finish({
              type:"stopped"
            });

          } else if (Date.now()>=deadline) {
            turn.finish({
              type:"timeout"
            });
          }
        },1000);
      }

      const move = await movePromise;

      if (
        !isActive() ||
        move.type==="stopped"
      ) {
        return;
      }

      // 🁫 PLACE DOMINO

      if (move.type==="play") {
        const hand = hands.get(player);

        const index = hand.findIndex(
          tile => tile.id===move.tile.id
        );

        if (index<0) {
          throw new Error(
            "Domino missing from hand"
          );
        }

        placeTile(
          hand[index],
          move.side,
          chain
        );

        hand.splice(index,1);

        missed.set(player,0);

        blocked = 0;

        lastAction =
          "<@"+player+"> played **"+
          tileName(move.tile)+"** on the "+
          move.side+" end!";

        // 🏆 WINNER

        if (!hand.length) {
          await finishGame(
            [player],"WINNER"
          );

          return;
        }

      } else if (move.type==="pass") {

        missed.set(player,0);

        blocked = turn.drew
          ? 1
          : blocked+1;

        lastAction =
          "✋ <@"+player+
          "> passed — no matching domino.";

        // 🁫 EVERYONE IS BLOCKED

        if (blocked>=players.length) {
          const totals = players.map(id => ({
            id,

            score:hands.get(id).reduce(
              (sum,t) => sum+t.a+t.b,0
            )
          }));

          const lowest = Math.min(
            ...totals.map(t => t.score)
          );

          await finishGame(
            totals
              .filter(t => t.score===lowest)
              .map(t => t.id),

            "BLOCKED — LOWEST PIP TOTAL: "+
            lowest
          );

          return;
        }

      } else {

        // ⏰ MISSED TURN

        const count =
          (missed.get(player)||0)+1;

        missed.set(player,count);

        blocked = 0;

        lastAction =
          "⏰ <@"+player+
          "> ran out of time and passed.";

        if (count>=2) {
          deck.push(
            ...hands.get(player)
          );

          shuffle(deck);

          hands.delete(player);

          players.splice(turnIndex,1);

          lastAction =
            "💔 <@"+player+
            "> was removed for inactivity.";

          turnIndex %= players.length;

          continue;
        }
      }

      turnIndex =
        (turnIndex+1)%players.length;
    }

    if (
      isActive() &&
      players.length===1
    ) {
      await finishGame(
        players,
        "LAST PLAYER REMAINING"
      );
    }

  } finally {

    // 🧹 GAME CLEANUP

    if (activeHandler===handleClick) {
      activeHandler = null;
    }

    if (current) {
      clearInterval(current.timer);
    }

    if (board) {
      await board.edit({
        components:[]
      }).catch(() => {});
    }
  }
}

module.exports = {
  play,
  handleInteraction
};
