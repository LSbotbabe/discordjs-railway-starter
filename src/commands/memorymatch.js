// 🧠 LS MEMORY MATCH — SUNDAY CITY EDITION

const fs = require("node:fs");
const path = require("node:path");
const { randomInt } = require("node:crypto");

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder
} = require("discord.js");

const IMAGE_DIR = path.join(
  __dirname,
  "memoryimages"
);

const BACK_IMAGE =
  "855F70E5-3385-4EB3-9243-39A82DA6EC45.png";

const TURN_MS = 60000;
const REVEAL_MS = 3000;

const CARD_W = 160;
const CARD_H = 214;

const LABEL_H = 34;
const GAP = 14;
const PAD = 16;

const COLS = 5;
const ROWS = 4;

const WIDTH =
  COLS * CARD_W +
  (COLS - 1) * GAP +
  PAD * 2;

const HEIGHT =
  ROWS * (CARD_H + LABEL_H) +
  (ROWS - 1) * GAP +
  PAD * 2;

let activeHandler = null;

function shuffle(cards) {
  for (let i = cards.length-1; i > 0; i--) {
    const j = randomInt(i+1);

    [cards[i],cards[j]] =
      [cards[j],cards[i]];
  }

  return cards;
}

// 🎨 LOAD CUSTOM LS CARD IMAGES

async function loadImages() {
  const sharp = require("sharp");

  const filenames = fs.readdirSync(
    IMAGE_DIR
  ).filter(name =>
    /\.(png|jpe?g|webp)$/i.test(name) &&
    name !== BACK_IMAGE
  ).sort();

  if (filenames.length !== 10) {
    throw new Error(
      "Memory Match requires exactly 10 front images."
    );
  }

  async function prepare(name) {
    return sharp(
      path.join(IMAGE_DIR,name)
    )
      .rotate()
      .resize(CARD_W,CARD_H,{
        fit:"contain",
        background:"#000000"
      })
      .flatten({
        background:"#000000"
      })
      .png()
      .toBuffer();
  }

  const back = await prepare(BACK_IMAGE);

  const fronts = await Promise.all(
    filenames.map(prepare)
  );

  return {
    sharp,
    back,
    fronts
  };
}

// 🔢 CARD POSITION NUMBERS

const DIGITS = {
  0:"111/101/101/101/111",
  1:"010/110/010/010/111",
  2:"111/001/111/100/111",
  3:"111/001/111/001/111",
  4:"101/101/111/001/001",
  5:"111/100/111/001/111",
  6:"111/100/111/101/111",
  7:"111/001/010/010/010",
  8:"111/101/111/101/111",
  9:"111/101/111/001/111"
};

function drawNumber(number,cx,y,color) {
  const digits = String(number).split("");
  const size = 4;

  const total =
    digits.length * 16 - 4;

  let svg = "";

  digits.forEach((digit,i) => {
    const pattern =
      DIGITS[digit].split("/");

    pattern.forEach((row,r) => {
      [...row].forEach((value,c) => {
        if (value !== "1") return;

        const x =
          cx-total/2+i*16+c*size;

        svg +=
          `<rect x="${x}" y="${y+r*size}" `+
          `width="${size}" height="${size}" `+
          `fill="${color}"/>`;
      });
    });
  });

  return svg;
}

// 🎴 GENERATE ONE COMPLETE GAME BOARD

async function renderBoard(
  art,cards,matched,revealed
) {
  const layers = [];

  let overlay =
    `<svg xmlns="http://www.w3.org/2000/svg" `+
    `width="${WIDTH}" height="${HEIGHT}">`;

  for (let i=0;i<cards.length;i++) {
    const x =
      PAD+(i%COLS)*(CARD_W+GAP);

    const y =
      PAD+Math.floor(i/COLS)*
      (CARD_H+LABEL_H+GAP);

    const found = matched.has(i);

    const visible =
      found || revealed.includes(i);

    layers.push({
      input:visible
        ? art.fronts[cards[i]]
        : art.back,

      left:x,
      top:y
    });

    const border = found
      ? "#50FF9A"
      : visible
        ? "#FFAE38"
        : "#BD35FF";

    overlay +=
      `<rect x="${x+2}" y="${y+2}" `+
      `width="${CARD_W-4}" `+
      `height="${CARD_H-4}" `+
      `rx="14" fill="none" `+
      `stroke="${border}" stroke-width="3"/>`;

    overlay +=
      `<rect x="${x}" y="${y+CARD_H+3}" `+
      `width="${CARD_W}" height="30" `+
      `rx="7" fill="${found?"#175B39":"#21132D"}"/>`;

    overlay += drawNumber(
      i+1,
      x+CARD_W/2,
      y+CARD_H+8,
      found ? "#80FFB2" : "#FFFFFF"
    );
  }

  overlay += "</svg>";

  layers.push({
    input:Buffer.from(overlay),
    left:0,
    top:0
  });

  return art.sharp({
    create:{
      width:WIDTH,
      height:HEIGHT,
      channels:3,
      background:"#0D0812"
    }
  })
    .composite(layers)
    .png()
    .toBuffer();
}

// 🎮 MEMORY MATCH INTERACTIONS

async function handleInteraction(interaction) {
  if (
    !interaction.isButton() ||
    !interaction.customId.startsWith("lsmem_")
  ) {
    return false;
  }

  try {
    if (!activeHandler) {
      await interaction.reply({
        content:"💋 That game has ended!",
        flags:64
      });

      return true;
    }

    await activeHandler(interaction);

  } catch (error) {
    console.error(
      "LS Memory Match interaction error:",
      error
    );

    const payload = {
      content:"💋 Try the latest game board!",
      flags:64
    };

    if (
      interaction.deferred ||
      interaction.replied
    ) {
      await interaction.followUp(payload)
        .catch(()=>{});

    } else {
      await interaction.reply(payload)
        .catch(()=>{});
    }
  }

  return true;
}

// 🧠 MEMORY MATCH GAME ENGINE

async function play(channel,game,isActive) {
  const players = [...new Set(game.players)];

  if (
    players.length < 2 ||
    players.length > 6
  ) {
    await channel.send(
      "💔 LS Memory Match needs 2–6 players!"
    );

    return;
  }

  let art;

  try {
    art = await loadImages();

  } catch (error) {
    console.error(
      "Memory Match image loading error:",
      error
    );

    await channel.send(
      "💔 Bot Babe couldn't load the card images!"
    );

    return;
  }

  const cards = shuffle(
    Array.from(
      {length:10},
      (_,i)=>[i,i]
    ).flat()
  );

  const matched = new Set();

  const scores = new Map(
    players.map(id=>[id,0])
  );

  const missed = new Map(
    players.map(id=>[id,0])
  );

  let playerIndex = 0;
  let turnNumber = 0;
  let current = null;
  let board = null;
  let lastAction =
    "Let's see who has the best memory! 🔥";

  const prefix =
    "lsmem_"+(game.startedAt||Date.now())+"_";

  // 🎴 CREATE 20 CARD BUTTONS

  function createButtons(turn,locked=false) {
    const rows = [];

    for (let row=0;row<4;row++) {
      const buttons =
        new ActionRowBuilder();

      for (let col=0;col<5;col++) {
        const i=row*5+col;

        const found=matched.has(i);

        const revealed =
          turn.picked.includes(i);

        buttons.addComponents(
          new ButtonBuilder()
            .setCustomId(
              turn.base+i
            )
            .setLabel(
              String(i+1)
            )
            .setStyle(
              found
                ? ButtonStyle.Success
                : revealed
                  ? ButtonStyle.Primary
                  : ButtonStyle.Secondary
            )
            .setDisabled(
              locked || found || revealed
            )
        );
      }

      rows.push(buttons);
    }

    return rows;
  }

  function scoreboard() {
    return players.map(id=>
      "<@"+id+"> — **"+
      scores.get(id)+" pair(s)**"
    ).join("\n");
  }

  // 👑 UPDATE GAME BOARD

  async function showBoard(
    turn,
    fresh=false,
    locked=false,
    finalText=null
  ) {
    const image = await renderBoard(
      art,
      cards,
      matched,
      turn.picked
    );

    const content = finalText ||
      (
        "🧠 **LS MEMORY MATCH** 💋\n\n"+
        lastAction+"\n\n"+
        "👑 **Current turn:** <@"+
        turn.player+">\n"+
        "🎴 **Pairs found:** "+
        matched.size/2+"/10\n\n"+
        scoreboard()+"\n\n"+
        (
          locked
            ? "👀 Revealing cards..."
            : turn.picked.length===1
              ? "💋 Choose your second card!"
              : "🎴 Choose your first card!"
        )+
        "\n⏳ 60 seconds per turn."
      );

    const payload = {
      content,

      files:[
        new AttachmentBuilder(
          image,
          {
            name:"ls-memory-board.png"
          }
        )
      ],

      components:finalText
        ? []
        : createButtons(turn,locked),

      allowedMentions:{
        parse:[],

        users:fresh&&!finalText
          ? [turn.player]
          : []
      }
    };

    if (fresh || !board) {
      const oldBoard=board;

      board=await channel.send(
        payload
      );

      if (oldBoard) {
        await oldBoard.delete()
          .catch(async()=>{
            await oldBoard.edit({
              components:[]
            }).catch(()=>{});
          });
      }

    } else {
      await board.edit({
        ...payload,
        attachments:[]
      });
    }
  }

  // 🎮 HANDLE CARD SELECTION

  async function handleClick(interaction) {
    const turn=current;
    const id=interaction.user.id;

    const reject=content=>
      interaction.reply({
        content,
        flags:64
      });

    if (
      !isActive() ||
      !turn ||
      turn.done ||
      !board ||
      interaction.message.id!==board.id ||
      !interaction.customId.startsWith(
        turn.base
      )
    ) {
      return await reject(
        "💋 That turn has ended!"
      );
    }

    if (id!==turn.player) {
      return await reject(
        "💋 Wait for your own turn, babe!"
      );
    }

    if (turn.busy) {
      return await reject(
        "💋 Give the board a second!"
      );
    }

    const index=Number(
      interaction.customId.slice(
        turn.base.length
      )
    );

    if (
      !Number.isInteger(index) ||
      index<0 ||
      index>=cards.length ||
      matched.has(index) ||
      turn.picked.includes(index)
    ) {
      return await reject(
        "💋 Choose another card!"
      );
    }

    turn.busy=true;

    try {
      // No additional success messages

      await interaction.deferUpdate();

      if (
        turn.done ||
        !isActive()
      ) {
        return;
      }

      turn.picked.push(index);

      if (turn.picked.length===1) {
        await showBoard(turn);

      } else if (
        turn.picked.length===2
      ) {
        turn.finish({
          type:"pair"
        });
      }

    } finally {
      turn.busy=false;
    }
  }

  activeHandler=handleClick;

  // 🏆 FINAL RESULTS

  async function finishGame(winners) {
    const ranking=[...scores.entries()]
      .sort((a,b)=>b[1]-a[1])
      .map(([id,score])=>
        "<@"+id+"> — "+score+" pairs"
      ).join("\n");

    await showBoard(
      {
        player:winners[0],
        picked:[]
      },

      false,
      true,

      "🏆 **LS MEMORY MATCH — RESULTS** 💋\n\n"+
      "👑 **WINNER"+
      (winners.length>1?"S":"")+
      ":** "+
      winners.map(id=>"<@"+id+">")
        .join(", ")+
      "\n\n"+ranking+
      "\n\n🔥 Congratulations, babes!"
    );
  }

  try {
    while (
      isActive() &&
      players.length>1 &&
      matched.size<20
    ) {
      const player=players[playerIndex];

      let resolveMove;

      const movePromise=new Promise(
        resolve=>{
          resolveMove=resolve;
        }
      );

      const turn={
        player,

        base:
          prefix+(++turnNumber)+"_",

        picked:[],
        busy:false,
        done:false,
        timer:null,

        finish(action) {
          if (this.done) return;

          this.done=true;

          clearInterval(this.timer);

          resolveMove(action);
        }
      };

      current=turn;

      // 🔔 Fresh board at bottom of chat

      await showBoard(turn,true);

      const deadline=
        Date.now()+TURN_MS;

      if (!turn.done) {
        turn.timer=setInterval(()=>{
          if (!isActive()) {
            turn.finish({
              type:"stopped"
            });

          } else if (
            !turn.busy &&
            Date.now()>=deadline
          ) {
            turn.finish({
              type:"timeout"
            });
          }
        },1000);
      }

      const move=await movePromise;

      if (
        !isActive() ||
        move.type==="stopped"
      ) {
        return;
      }

      if (move.type==="pair") {
        const [first,second]=turn.picked;

        missed.set(player,0);

        // 💚 MATCH FOUND

        if (
          cards[first]===cards[second]
        ) {
          matched.add(first);
          matched.add(second);

          scores.set(
            player,
            scores.get(player)+1
          );

          lastAction=
            "🔥 <@"+player+
            "> found a MATCH! "+
            "Take another turn, babe!";

          if (matched.size===20) {
            break;
          }

          // Matching earns another turn
          continue;
        }

        // ❌ NO MATCH

        lastAction=
          "😭 <@"+player+
          "> didn't find a match!";

        // Show both cards for 3 seconds

        await showBoard(
          turn,
          false,
          true
        );

        await new Promise(resolve=>
          setTimeout(resolve,REVEAL_MS)
        );

      } else if (
        move.type==="timeout"
      ) {
        const count=
          missed.get(player)+1;

        missed.set(player,count);

        lastAction=
          "⏰ <@"+player+
          "> ran out of time!";

        // Remove inactive players

        if (count>=2) {
          players.splice(
            playerIndex,1
          );

          lastAction=
            "💔 <@"+player+
            "> was removed for inactivity.";

          playerIndex%=players.length;

          continue;
        }
      }

      playerIndex=
        (playerIndex+1)%players.length;
    }

    if (!isActive()) return;

    if (players.length===1) {
      await finishGame(players);
      return;
    }

    const highest=Math.max(
      ...players.map(id=>
        scores.get(id)
      )
    );

    const winners=players.filter(id=>
      scores.get(id)===highest
    );

    await finishGame(winners);

  } finally {
    if (
      activeHandler===handleClick
    ) {
      activeHandler=null;
    }

    if (current) {
      clearInterval(
        current.timer
      );
    }

    if (board) {
      await board.edit({
        components:[]
      }).catch(()=>{});
    }
  }
}

module.exports={
  play,
  handleInteraction
};
