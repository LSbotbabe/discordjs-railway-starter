// 💋 LS BOT BABE — GAME MANAGER

const { getRandomQuestions } = require("./spillthetea");
const pickYourPoison = require("./pickyourpoison");
const uno = require("./uno");
const dominoes = require("./dominoes");
const memoryMatch = require("./memorymatch");

const GAMES = [
  {
    id: "spillthetea",
    name: "☕ Spill the Tea"
  },
  {
    id: "familyfeud",
    name: "😈 LS Pick Your Poison"
  },
  {
    id: "uno",
    name: "🌈 LS UNO",
    manualOnly: true,
    minPlayers: 2,
    maxPlayers: 10
  },
  {
    id: "dominoes",
    name: "🁫 LS Dominoes",
    manualOnly: true,
    minPlayers: 2,
    maxPlayers: 4
  },
  {
    id: "memorymatch",
    name: "🧠 LS Memory Match",
    manualOnly: true,
    minPlayers: 2,
    maxPlayers: 6
  }
];

const MAX_AUTO_GAMES_PER_DAY = 3;
const AUTO_GAME_COOLDOWN = 2 * 60 * 60 * 1000;

let activeGame = null;
let automaticGamesToday = 0;
let lastAutomaticGame = 0;
let currentDay = new Date().toDateString();

function resetDailyGames() {
  const today = new Date().toDateString();

  if (today !== currentDay) {
    currentDay = today;
    automaticGamesToday = 0;
  }
}

function getRandomGame() {
  const automaticGames = GAMES.filter(
    game => !game.manualOnly
  );

  return automaticGames[
    Math.floor(
      Math.random() * automaticGames.length
    )
  ];
}

function canStartAutomaticGame() {
  resetDailyGames();

  if (activeGame) return false;

  if (
    automaticGamesToday >= MAX_AUTO_GAMES_PER_DAY
  ) {
    return false;
  }

  if (
    Date.now() - lastAutomaticGame <
    AUTO_GAME_COOLDOWN
  ) {
    return false;
  }

  return true;
}

function startGame(gameId, startedBy = "host") {
  if (activeGame) return null;

  const game = GAMES.find(
    g => g.id === gameId
  );

  if (!game) return null;

  if (
    startedBy === "auto" &&
    game.manualOnly
  ) {
    return null;
  }

  activeGame = {
    ...game,
    startedBy,
    startedAt: Date.now(),
    players: [],
    scores: {},
    status: "waiting",
    joinDeadline:
      Date.now() + 2 * 60 * 1000
  };

  if (startedBy === "auto") {
    automaticGamesToday++;
    lastAutomaticGame = Date.now();
  }

  return activeGame;
}

function stopGame() {
  const finishedGame = activeGame;

  activeGame = null;

  return finishedGame;
}

function getActiveGame() {
  return activeGame;
}

// 🎮 LS BOT BABE — GAME ANNOUNCEMENT

async function announceGame(
  channel,
  gameId,
  startedBy = "host"
) {
  const game = startGame(
    gameId,
    startedBy
  );

  if (!game) return null;

  const {
    createJoinButton
  } = require("./gameInteractions");

  try {
    const gameMessage = await channel.send({
      content:
        `🎮🔥 **HEYYYY LS FAMILYYYY!!** 💋\n\n` +
        `Your favorite Bot Babe is bringing the FUN! 😈\n\n` +
        `👑 **NOW PLAYING: ${game.name}**\n\n` +
        `💖 Click **JOIN GAME** below to participate!\n` +
        (game.maxPlayers
          ? `👥 **${game.minPlayers}–${game.maxPlayers} players**\n`
          : "") +
        `⏳ **You have 2 minutes to join!**\n\n` +
        `Let's get LITTT! 🔥💋`,

      components: [
        createJoinButton()
      ]
    });

    setTimeout(async () => {
      if (
        activeGame !== game ||
        game.status !== "waiting"
      ) {
        return;
      }

      game.status = "playing";

      try {
        await gameMessage.edit({
          components: []
        });

        const minimumPlayers =
          game.minPlayers || 1;

        if (
          game.players.length <
          minimumPlayers
        ) {
          await channel.send(
            game.players.length === 0
              ? `💔 Nobody joined ${game.name}! Game canceled, babes! 💋`
              : `💔 ${game.name} needs at least ${minimumPlayers} players! Game canceled, babes! 💋`
          );

          return;
        }

        await channel.send(
          `🔒💖 SIGNUPS ARE CLOSED!\n\n` +
          `${game.name} is starting with ${game.players.length} player(s)! 🔥`
        );

        // 🧠 LS MEMORY MATCH

        if (game.id === "memorymatch") {
          await memoryMatch.play(
            channel,
            game,
            () => getActiveGame() === game
          );

          return;
        }

        // 🁫 LS DOMINOES

        if (game.id === "dominoes") {
          await dominoes.play(
            channel,
            game,
            () => getActiveGame() === game
          );

          return;
        }

        // 🌈 LS UNO

        if (game.id === "uno") {
          await uno.play(
            channel,
            game,
            () => getActiveGame() === game
          );

          return;
        }

        // 😈 LS PICK YOUR POISON

        if (game.id === "familyfeud") {
          await pickYourPoison.play(
            channel,
            game,
            () => getActiveGame() === game
          );

          return;
        }

        // ☕ SPILL THE TEA

        if (game.id === "spillthetea") {
          const questions =
            getRandomQuestions(5);

          for (const question of questions) {
            if (activeGame !== game) break;

            await channel.send(question);

            await new Promise(resolve =>
              setTimeout(
                resolve,
                3 * 60 * 1000
              )
            );
          }

          if (activeGame === game) {
            await channel.send(
              "☕💖 Spill the Tea is officially over! Thanks for playing, LS FAMILY! 💋🔥"
            );
          }
        }

      } catch (error) {
        console.error(
          `${game.name} error:`,
          error
        );

        if (activeGame === game) {
          await channel.send(
            `😭 Something went wrong with ${game.name}! Sorry, babes! 💋`
          ).catch(() => {});
        }

      } finally {
        if (activeGame === game) {
          stopGame();
        }
      }

    }, 2 * 60 * 1000);

    return game;

  } catch (error) {
    if (activeGame === game) {
      stopGame();
    }

    throw error;
  }
}

module.exports = {
  GAMES,
  getRandomGame,
  canStartAutomaticGame,
  startGame,
  stopGame,
  getActiveGame,
  announceGame
};
