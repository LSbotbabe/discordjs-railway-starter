// ☕ LS BOT BABE — SPILL THE TEA

const QUESTIONS = [
  // ☕ MESSY TEA
  "☕ What's the pettiest thing you've ever done and still don't regret?",
  "👀 What's the wildest rumor you've ever heard about yourself?",
  "😂 What's a lie you told that got completely out of hand?",
  "😈 What's something you got away with that still makes you laugh?",
  "☕ What's the messiest situation you've witnessed without getting involved?",
  "💀 What's the most ridiculous reason someone has beefed with you?",
  "👀 What's something you found out that you were never supposed to know?",
  "🔥 What's your biggest 'I told you so' moment?",
  "😭 What's the worst excuse you've ever been caught using?",
  "☕ What's a confession you can finally laugh about?",

  // 🔥 UNPOPULAR OPINIONS
  "🔥 What's an unpopular opinion you're willing to defend all night?",
  "🚩 What's something people think is attractive that you absolutely hate?",
  "👀 What's something everyone normalizes that you think is weird?",
  "😂 What's a trend that needs to disappear immediately?",
  "💀 What's the biggest sign someone is secretly insecure?",
  "☕ What's worse: a fake friend or an honest enemy?",
  "😈 When is being petty completely justified?",
  "🔥 What's something people brag about that isn't actually impressive?",
  "👀 What behavior instantly tells you someone loves attention?",
  "💋 What's a social rule you refuse to follow?",

  // 😂 FUNNY CONFESSIONS
  "😂 What's the dumbest thing you've ever spent money on?",
  "😭 What's your most embarrassing voice chat moment?",
  "💀 What's the worst thing you've said while accidentally unmuted?",
  "👀 What's something you pretend to understand but absolutely don't?",
  "😂 What's the funniest reason you've ever blocked someone?",
  "🔥 What's your most irrational personal beef?",
  "😭 What's a moment you wish you could delete from everyone's memory?",
  "💀 What's the most dramatic thing you've done over something minor?",
  "😂 What's your most useless talent?",
  "😈 What's your funniest toxic trait?",

  // 💖 FRIENDSHIP & LOYALTY
  "☕ If your friend's partner was cheating, how would you handle it?",
  "👀 What's something that would make you end a longtime friendship?",
  "🔥 What makes someone a genuinely loyal friend?",
  "🚩 What's a friendship red flag people overlook?",
  "😈 How would you handle a friend who secretly competes with you?",
  "☕ What's worse: being left out or being invited out of pity?",
  "💋 What's something only your closest friends know about you?",
  "👀 When does keeping someone's secret become a problem?",
  "😂 What's the funniest argument you've had with a friend?",
  "🔥 What's a friendship lesson you learned the hard way?",

  // 🎮 SUNDAY CITY & LIT SESSIONS
  "🎮 What's the wildest thing you've witnessed in Sunday City?",
  "😂 What's your funniest Sunday City memory?",
  "🔥 If you could add one feature to Sunday City, what would it be?",
  "👀 What's the most ridiculous thing you've seen someone do in-game?",
  "💀 What type of player gets on your nerves the most?",
  "💋 Describe your Sunday City personality in three words.",
  "☕ What's the funniest misunderstanding you've had in Discord?",
  "😈 If your Sunday City character had a reality show, what would it be called?",
  "😂 What's the funniest thing that's happened to you at an in-game party?",
  "🔥 If Lit Sessions had its own awards show, what award would you win?",

  // 💋 RELATIONSHIP TEA
  "🚩 What's a red flag you used to think was romantic?",
  "💋 What's the smoothest pickup line you've ever heard?",
  "👀 What's the difference between flirting and being disrespectful?",
  "😈 What's the pettiest reason you've lost interest in someone?",
  "☕ What's a dating rule you think is completely ridiculous?",
  "😂 What's the worst date you've ever experienced?",
  "🔥 What's something more attractive than good looks?",
  "💀 What's the most embarrassing thing you've done for a crush?",
  "👀 What's your opinion on staying friends with an ex?",
  "💋 What's a green flag that instantly gets your attention?"
];

// Track questions already selected during this bot session
let remainingQuestions = [];

// Pick 5 different random questions
function getRandomQuestions(count = 5) {
  const selected = [];

  while (selected.length < Math.min(count, QUESTIONS.length)) {
    if (remainingQuestions.length === 0) {
      remainingQuestions = [...QUESTIONS];

      // Shuffle the questions
      for (let i = remainingQuestions.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [remainingQuestions[i], remainingQuestions[j]] =
          [remainingQuestions[j], remainingQuestions[i]];
      }
    }

    const question = remainingQuestions.pop();

    if (!selected.includes(question)) {
      selected.push(question);
    }
  }

  return selected;
}

module.exports = {
  QUESTIONS,
  getRandomQuestions
};
