// 🎮 LS BOT BABE — GAME INTERACTIONS

const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require("discord.js");

const gameManager = require("./gameManager");
const dominoes = require("./dominoes");
const memoryMatch = require("./memorymatch");

// 💖 Create JOIN GAME button

function createJoinButton() {
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("ls_game_join")
      .setLabel("JOIN GAME 💖")
      .setStyle(ButtonStyle.Success)
  );
}

// 🎮 Handle game button clicks

async function handleGameInteraction(interaction) {

  // 🧠 LS MEMORY MATCH BUTTONS

  if (
    interaction.isButton() &&
    interaction.customId.startsWith("lsmem_")
  ) {
    return await memoryMatch.handleInteraction(interaction);
  }

  // 🁫 LS DOMINOES BUTTONS

  if (
    interaction.isButton() &&
    interaction.customId.startsWith("lsdom_")
  ) {
    return await dominoes.handleInteraction(interaction);
  }

  if (!interaction.isButton()) return false;
  if (interaction.customId !== "ls_game_join") return false;

  const game = gameManager.getActiveGame();

  if (!game) {
    await interaction.reply({
      content: "💋 Babyyy! There's no active game right now!",
      ephemeral: true
    });

    return true;
  }

  // 🔒 Check whether signups are closed

  if (
    game.status !== "waiting" ||
    Date.now() >= game.joinDeadline
  ) {
    await interaction.reply({
      content: "🔒💋 Babyyy! Signups are CLOSED! Catch the next one! 💖",
      ephemeral: true
    });

    return true;
  }

  // 💕 Prevent duplicate signups

  if (game.players.includes(interaction.user.id)) {
    await interaction.reply({
      content: "💕 You're already in this game, babe!",
      ephemeral: true
    });

    return true;
  }

  // 👥 Maximum player limit

  if (
    game.maxPlayers &&
    game.players.length >= game.maxPlayers
  ) {
    await interaction.reply({
      content:
        `💔 Babyyy! ${game.name} is FULL!\n` +
        `All ${game.maxPlayers} spots have been taken! Catch the next game! 💋`,
      ephemeral: true
    });

    return true;
  }

  // 🎮 Add player

  game.players.push(interaction.user.id);

  await interaction.reply({
    content:
      `🎮💖 You're IN, ${interaction.user}! ` +
      `Get ready for ${game.name}!` +
      (game.maxPlayers
        ? `\n\n👥 Players joined: **${game.players.length}/${game.maxPlayers}**`
        : ""),
    ephemeral: false
  });

  return true;
}

module.exports = {
  createJoinButton,
  handleGameInteraction
};
