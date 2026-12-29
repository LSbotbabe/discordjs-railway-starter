
const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder
} = require("discord.js");

const SUITS = ["💋", "👑", "💎", "🔥"];

function shuffle(cards) {
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}

function createDeck() {
  const deck = [];

  for (const suit of SUITS) {
    for (let number = 1; number <= 9; number++) {
      deck.push({ suit, number });
      deck.push({ suit, number });
    }
  }

  return shuffle(deck);
}

function cardName(card) {
  return `${card.suit} ${card.number}`;
}

function canPlay(card, top) {
  return card.suit === top.suit ||
    card.number === top.number;
}

async function play(channel, game, isActive) {
  const players = [...game.players];

  if (players.length < 2 || players.length > 10) {
    await channel.send(
      "💔 LS UNO requires between 2 and 10 players, babes!"
    );
    return;
  }

  const hands = new Map();
  const stars = new Map();
  const missedTurns = new Map();

  const deck = createDeck();
  const discard = [];

  for (const id of players) {
    hands.set(id, deck.splice(0, 6));
    stars.set(id, 0);
    missedTurns.set(id, 0);
  }

  discard.push(deck.pop());

  function drawCard() {
    if (!deck.length && discard.length > 1) {
      const top = discard.pop();
      deck.push(...shuffle(discard.splice(0)));
      discard.push(top);
    }

    return deck.pop();
  }

  const prefix = `lsuno_${game.startedAt}_`;

  let turnIndex = 0;
  let round = 0;
  let currentTurn = null;
  let board = null;

  const collector = channel.createMessageComponentCollector({
    filter: interaction =>
      interaction.customId.startsWith(prefix)
  });

  collector.on("collect", async interaction => {
    try {
      const id = interaction.user.id;
      const turn = currentTurn;

      const reply = content =>
        interaction.reply({
          content,
          ephemeral: true
        });

      if (!isActive() || !turn || turn.done) {
        return await reply("💋 This turn has ended!");
      }

      if (!players.includes(id)) {
        return await reply(
          "💔 You didn't join LS UNO, babe!"
        );
      }

      const hand = hands.get(id);
      const top = discard[discard.length - 1];

      if (interaction.customId === `${turn.base}view`) {
        const playable = hand
          .map((card, index) => ({ card, index }))
          .filter(({ card }) => canPlay(card, top));

        const components = [];

        if (id === turn.player && playable.length) {
          components.push(
            new ActionRowBuilder().addComponents(
              new StringSelectMenuBuilder()
                .setCustomId(`${turn.base}play`)
                .setPlaceholder("Choose a card to play")
                .addOptions(
                  playable.map(({ card, index }) => ({
                    label: cardName(card),
                    value: String(index)
                  }))
                )
            )
          );
        }

        return await interaction.reply({
          content:
            `🌈 **LS UNO — YOUR PRIVATE HAND** 💋\n\n` +
            hand.map(cardName).join(" • ") +
            `\n\n⭐ Stars: ${stars.get(id)}/3\n\n` +
            (id === turn.player
              ? "It's your turn, babe!"
              : "Wait for your turn!"),
          components,
          ephemeral: true
        });
      }

      if (id !== turn.player) {
        return await reply(
          "💋 It's not your turn yet, babyyy!"
        );
      }

      if (interaction.customId === `${turn.base}draw`) {
        turn.finish({ type: "draw" });

        return await reply(
          "🃏 Drawing a card and passing your turn!"
        );
      }

      if (
        interaction.isStringSelectMenu() &&
        interaction.customId === `${turn.base}play`
      ) {
        const index = Number(interaction.values[0]);
        const card = hand[index];

        if (!card || !canPlay(card, top)) {
          return await reply(
            "💔 That card doesn't match!"
          );
        }

        turn.finish({ type: "play", index });

        return await reply(
          `💋 You played ${cardName(card)}!`
        );
      }

      await reply("💋 That button has expired!");
    } catch (error) {
      console.error("LS UNO interaction error:", error);
    }
  });

  try {
    await channel.send(
      "🌈🃏 **WELCOME TO LS UNO — BOT BABE EDITION!** 💋\n\n" +
      "Match the symbol or the number!\n" +
      "Match a number across different symbols to earn a star! ⭐\n\n" +
      "Empty your hand OR collect 3 stars to win!\n\n" +
      "Your cards are private, babes! 😈\n\n" +
      "LET'S GET LITTT! 🔥"
    );

    while (players.length > 1 && isActive()) {
      const player = players[turnIndex];
      const hand = hands.get(player);
      const top = discard[discard.length - 1];

      round++;

      const base = `${prefix}${round}_`;

      let resolveMove;

      const movePromise = new Promise(resolve => {
        resolveMove = resolve;
      });

      const turn = {
        base,
        player,
        done: false,
        timer: null,

        finish(action) {
          if (this.done) return;

          this.done = true;
          clearTimeout(this.timer);
          resolveMove(action);
        }
      };

      currentTurn = turn;

      const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`${base}view`)
          .setLabel("🃏 My Cards")
          .setStyle(ButtonStyle.Primary),

        new ButtonBuilder()
          .setCustomId(`${base}draw`)
          .setLabel("➕ Draw & Pass")
          .setStyle(ButtonStyle.Secondary)
      );

      board = await channel.send({
        content:
          `🌈 **LS UNO — BOT BABE EDITION** 💋\n\n` +
          `👑 **Current turn:** <@${player}>\n\n` +
          `🃏 **Current card:** ${cardName(top)}\n\n` +
          `**PLAYER STATUS**\n` +
          players.map(id =>
            `<@${id}> — ${hands.get(id).length} cards | ⭐ ${stars.get(id)}/3`
          ).join("\n") +
          `\n\n⏳ You have 60 seconds, babe!`,
        components: [buttons],
        allowedMentions: {
          parse: [],
          users: [player]
        }
      });

      if (!turn.done) {
        turn.timer = setTimeout(() => {
          turn.finish({ type: "timeout" });
        }, 60000);
      }

      const move = await movePromise;

      await board.edit({
        components: []
      }).catch(() => {});

      if (!isActive()) return;

      if (move.type === "play") {
        missedTurns.set(player, 0);

        const card = hand.splice(move.index, 1)[0];

        discard.push(card);

        await channel.send(
          `💋 <@${player}> played **${cardName(card)}**!`
        );

        if (
          card.number === top.number &&
          card.suit !== top.suit
        ) {
          stars.set(player, stars.get(player) + 1);

          await channel.send(
            `⭐🔥 NUMBER MATCH! <@${player}> earned a star!`
          );
        }

        if (
          hand.length === 0 ||
          stars.get(player) >= 3
        ) {
          await channel.send(
            `🏆💋 **LS UNO WINNER** 💋🏆\n\n` +
            `👑 Congratulations, <@${player}>!\n\n` +
            `You ate that UP, babe! 😍🔥\n\n` +
            `Thank you for playing LS UNO with Bot Babe! 💖`
          );

          return;
        }

        if (hand.length === 1) {
          await channel.send(
            `🚨🔥 **LS UNO ALERT!**\n\n` +
            `<@${player}> HAS ONE CARD LEFT! 😱`
          );
        }

      } else {
        const card = drawCard();

        if (card) hand.push(card);

        if (move.type === "timeout") {
          const misses = missedTurns.get(player) + 1;

          missedTurns.set(player, misses);

          await channel.send(
            `⏰ Babyyy! <@${player}> ran out of time!`
          );

          if (misses >= 2) {
            deck.push(...hand);
            shuffle(deck);

            hands.delete(player);
            players.splice(turnIndex, 1);

            await channel.send(
              `💔 <@${player}> was removed for inactivity.`
            );

            turnIndex %= players.length;

            continue;
          }

        } else {
          missedTurns.set(player, 0);

          await channel.send(
            `🃏 <@${player}> drew a card and passed!`
          );
        }
      }

      turnIndex = (turnIndex + 1) % players.length;
    }

    if (isActive() && players.length === 1) {
      await channel.send(
        `🏆 **LS UNO WINNER!**\n\n` +
        `Congratulations, <@${players[0]}>!\n\n` +
        `You're the last player remaining! 💋`
      );
    }

  } finally {
    collector.stop();

    if (currentTurn) {
      clearTimeout(currentTurn.timer);
    }

    if (board) {
      await board.edit({
        components: []
      }).catch(() => {});
    }
  }
}

module.exports = { play };
