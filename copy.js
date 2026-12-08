// Know Your Rights · CCJT
// copy.js : every piece of user-facing copy in the game. No logic, no imports.
//
// Questions live in content/ as JSON. Everything else a player reads is here,
// so a wording change never risks the question bank, and a translation pass
// has one file to work from.
//
// House rules for this file: plain words a 13-year-old follows, no em dashes,
// and a wrong answer is a cost, never a verdict on the player.

export const R = {
  title: "KNOW YOUR RIGHTS",

  // ---------------------------------------------------------------------------
  // The title screen
  // ---------------------------------------------------------------------------
  start: {
    tagline: "Real situations. What the law actually says.",
    playLabel: "PLAY",
    topicsLabel: "Pick a topic",
    allTopics: "See all topics"
  },

  // ---------------------------------------------------------------------------
  // The safety brief. Always its own screen, always first. The most important
  // screen in the game, and the one thing here that is not about how to play.
  // ---------------------------------------------------------------------------
  safety: {
    title: "Read this first.",
    body: "This game teaches your legal rights so you never face a law enforcement encounter with no idea what to do. But knowing a right and safely using it are different things. Sometimes your rights will be violated, and the street is not the place to make that point. Your number one goal is to get home safe. Stay calm, keep your hands visible, follow instructions, and do what you have to do to survive. You fight an unfair stop later, in court, with a lawyer, not in the moment. It is completely fine to get a question wrong here. It is far more dangerous to be in that situation knowing nothing at all.",
    tutorialLabel: "SHOW ME HOW TO PLAY",
    skipLabel: "Skip to the topics",
    skipToTopic: (topic) => `Skip to ${topic}`
  },

  // ---------------------------------------------------------------------------
  // The topics screen
  // ---------------------------------------------------------------------------
  topics: {
    title: "Topics",
    loading: "Loading the topics…",
    loadErrorTitle: "The topics did not load.",
    loadErrorBody: "Check your connection and try again.",
    retryLabel: "TRY AGAIN",
    continueEyebrow: "CONTINUE",
    continueLine: (topic, group, micro) => `${topic}: ${micro}`,
    chaptersDone: (n, of) => `${n} of ${of} cleared`,
    chapters: (n) => (n === 1 ? "1 chapter" : `${n} chapters`),
    soon: "Coming soon",
    specialTitle: "Special topics",
    specialTag: "SPECIAL",
    specialSub: "15 questions",
    howLabel: "How to play",
    savedNote: "Your progress is saved in this browser only. It is never sent to us.",
    startOverLabel: "Start over",
    startOverTitle: "Start over?",
    startOverBody: "This clears your stars and progress on this device. It cannot be undone.",
    startOverYes: "Start over",
    startOverNo: "Keep my progress"
  },

  // ---------------------------------------------------------------------------
  // A topic's chapters
  // ---------------------------------------------------------------------------
  path: {
    backLabel: "Back to topics",
    chaptersDone: (n, of) => `${n} of ${of} cleared`,
    starsOf: (n, of) => `★ ${n} of ${of}`,
    inOrder: "Groups open in order. Clear one quiz in a group to open the next.",
    anyOrder: "Play anything, in any order.",
    chapterN: (n) => `CHAPTER ${n}`,
    doneTag: () => "✓ DONE",
    moreSoon: "✓ MORE COMING",
    anytime: "OPEN ANY TIME",
    inProgress: "IN PROGRESS",
    notStarted: "NOT STARTED",
    roundsOf: (n, of) => `${n} of ${of} cleared`,
    quizzes: (n) => (n === 1 ? "1 quiz" : `${n} quizzes`),
    locked: "Locked",
    lockedHint: (name) => `Clear one quiz in ${name} to open this`,
    soon: "Coming soon",
    perfect: "Perfect, all stars",
    round: (n) => `Round ${n}`,
    upNext: "Up next",
    play: "Play",
    replay: "Play again",
    playRound: (n) => `PLAY ROUND ${n}`,
    playMicro: (name) => `PLAY: ${name.toUpperCase()}`,
    close: "Close",
    topicDone: "Everything here is cleared. Replay any quiz for more stars.",
    soonNote: "More quizzes are being written.",
    coversLabel: "What this topic covers",
    notice: "Not legal advice. Rules can change from state to state. If something real is happening, talk to a lawyer."
  },

  // ---------------------------------------------------------------------------
  // Partner (sponsored) topics. The partner's own words (name, blurb, help
  // line) come from the topic's meta.json; these are the frame around them.
  // ---------------------------------------------------------------------------
  partner: {
    featured: "FEATURED",
    tag: "PARTNER TOPIC",
    homeTag: "NEW PARTNER TOPIC",
    with: (name) => `with ${name}`,
    madeWith: (name) => `Made with ${name}`,
    checked: "Every question checked by CCJT",
    play: "PLAY",
    helpTitle: "Need help?",
    helpCan: (name) => `${name} can help`,
    helpButton: (name) => `Get help from ${name}`
  },

  // ---------------------------------------------------------------------------
  // The 1 to 10 rating, asked for every micro topic: once before the first
  // quiz and once the first time it is cleared. Word for word the same both
  // times, so the two numbers can be compared. Either one can be skipped.
  // ---------------------------------------------------------------------------
  rating: {
    beforeTitle: "Before you start",
    beforeSub: "One quick question. There is no wrong answer.",
    afterTitle: "Cleared!",
    afterTitleQuiet: "Finished",
    // After a quiz that did not pass. No exclamation point, and not a verdict.
    afterTitleNotPassed: "Quiz over",
    afterSub: "Same question as before. Has anything changed?",
    question: "How well do you understand this?",
    chapterLabel: (n) => `Chapter ${n}`,
    startLabel: "START",
    skip: "Skip",
    afterLabel: "SEE MY RESULTS",
    pick: "Pick a number to continue"
  },

  // ---------------------------------------------------------------------------
  // Quiet mode, for chapters on painful subjects (set "quiet": true on the
  // chapter or the topic in meta.json). No money, stars, streaks or sounds,
  // no exclamation points, no share button, and a way to step away.
  // ---------------------------------------------------------------------------
  quiet: {
    right: "That’s right.",
    finished: "Finished",
    passedBody: (n, of) => `${n} of ${of} right. You can move on.`,
    chapterThanks: "Thank you for taking the time to learn this.",
    careTitle: "If this brings something up for you",
    careBody: "It is okay to stop here. You can talk to someone, free and private, any time.",
    careBodyNoLink: "It is okay to stop here and come back later.",
    takeBreak: "Take a break"
  },

  // ---------------------------------------------------------------------------
  // The question screen and the moment after locking in
  // ---------------------------------------------------------------------------
  question: {
    of: (n, of) => `Question ${n} of ${of}`,
    lockLabel: "LOCK IN",
    pickFirst: "Pick an answer first",
    quitLabel: "Quit quiz",
    heartsLabel: (n) => (n === 1 ? "1 heart left" : `${n} hearts left`),
    playingFor: "for"
  },
  feedback: {
    right: "Right!",
    // Quiet chapters use R.quiet.right instead.
    wrong: "Not quite.",
    streak: (n) => `${n} in a row`,
    heartLost: (n) => (n <= 0 ? "That was your last heart." : n === 1 ? "You lost a heart. One left." : `You lost a heart. ${n} left.`),
    seeWhy: "SEE WHY",
    youPicked: "You picked",
    rightAnswer: "Right answer",
    whyNot: "Why not:"
  },
  // Dotted words: tap one to see what it means.
  glossary: {
    close: "Close",
    ask: (w) => `What does ${w} mean?`
  },
  cards: {
    law: "THE LAW",
    remember: "REMEMBER THIS",
    count: (n, of) => `${n} of ${of}`,
    nextCard: "NEXT CARD",
    nextQuestion: "NEXT QUESTION",
    seeResult: "SEE HOW YOU DID",
    safetyHeading: "Getting home safe comes first"
  },

  // ---------------------------------------------------------------------------
  // The end of a round
  // ---------------------------------------------------------------------------
  end: {
    where: (topic, micro) => `${topic} · ${micro}`,
    cleared: "Cleared!",
    perfect: "Perfect!",
    soClose: "So close.",
    outOfHearts: "Out of hearts.",
    rightOf: (n, of) => `${n} of ${of} right.`,
    nextStar: "Get all 5 for the third star.",
    allStars: "All 3 stars.",
    soCloseBody: "3 right. You needed 4.\nOne more and you pass.",
    failBody: (n) => `${n} right before your second miss. You need 4 of 5 to pass.`,
    retryNote: "A retry mixes in questions you have not seen.",
    chapterDone: (name) => `All of ${name} cleared.`,
    chapterDoneSoFar: (name) => `Everything in ${name} so far is cleared. More is coming.`,
    nextChapterOpen: (name) => `${name} is open now.`,
    topicDone: "You cleared everything in this topic so far.",
    climbedTo: "You climbed to",
    nextRound: "NEXT QUIZ",
    tryAgain: "TRY AGAIN",
    backTo: (topic) => `Back to ${topic}`,
    share: "Share my result",
    shared: "Copied. Paste it anywhere.",
    shareFailed: "Could not copy. Try again.",
    missedTitle: "What you missed",
    show: "Show",
    hide: "Hide"
  },

  // ---------------------------------------------------------------------------
  // Leaving a round
  // ---------------------------------------------------------------------------
  homeConfirm: {
    title: "Quit this quiz?",
    body: "This quiz will not count.",
    leaveLabel: "Quit",
    stayLabel: "Keep playing"
  },
  logoConfirm: {
    title: "Leave the game?",
    body: "This opens the CCJT website in a new tab.",
    goLabel: "Open it",
    stayLabel: "Stay here"
  },
  sound: { on: "Sound on", off: "Sound off", music: "Music", effects: "Sound effects", menu: "Sound settings" },
  loading: "Dealing the questions…",
  loadErrorTitle: "That quiz did not load.",
  loadErrorBody: "Its questions could not be fetched. Check your connection and try again.",
  backLabel: "BACK",

  // ---------------------------------------------------------------------------
  // The tutorial. Copy for the tour steps themselves lives with the questions
  // in content/tutorial/questions.json, so a wording change there is a content
  // edit rather than a code change.
  // ---------------------------------------------------------------------------
  tutorial: {
    bailLabel: "Skip tutorial",
    // Shown when a tutorial retry crosses an option out. It does not give the
    // answer away, and it does not say anything was lost, because nothing was.
    retryTitle: "Not that one.",
    retryBody: "Crossed off. Pick another and lock it in again.",
    bailConfirmTitle: "Skip the tutorial?",
    bailConfirmBody: "It takes about two minutes and walks you through one quiz. You can come back to it from the topics screen.",
    bailConfirmPrimary: "Skip it",
    bailConfirmSecondary: "Keep going",
    endTitle: "You're ready.",
    endBody: "That is the whole game. Pick a topic and play for real.",
    endLabel: "PICK A TOPIC"
  },

  // ---------------------------------------------------------------------------
  // The special topic (resisting and obstructing). Same words as before the
  // redesign, on purpose: the survey wording is part of the study.
  // ---------------------------------------------------------------------------
  ro: {
    // The opening, split over four short screens so each one gets read:
    // what this is, the safety note, how to answer, then the rating.
    stepLabel: (n, of) => `${n} of ${of}`,
    nextLabel: "Next \u2192",
    backLabel: "\u2039 Back",
    eyebrow: "SPECIAL TOPIC",
    title: "RESISTING AND OBSTRUCTING",
    intro: "15 questions about Michigan's resisting and obstructing law.",
    introNote: "Your answers are anonymous. They help us find out what people know, and don't know, about this law.",
    safetyTitle: "BEFORE YOU START",
    safetyBody: "Knowing your rights and following lawful orders go together. If you disagree with a stop, a search, or an arrest, the place to challenge it is in court, not on the street.",
    noticeBody: "This is not legal advice. If something real is happening, talk to a lawyer.",
    howTitle: "HOW IT WORKS",
    howLines: [
      "Tap an answer, then tap Lock It In.",
      "After each question, see why the answer is right.",
      "No lives and no hints. Everyone plays all 15."
    ],
    ratingTitle: "ONE QUICK QUESTION",

    // The self-rating. Word for word the same before and after, so the two
    // answers can be compared directly.
    ratingQuestion: "On a scale of 1 to 10, how well do you understand Michigan's resisting and obstructing law?",
    ratingLow: "1 = not at all",
    ratingHigh: "10 = very well",
    ratingPick: "Pick a number to continue",
    startLabel: "Start the 15 questions \u2192",
    postEyebrow: "ONE LAST QUESTION",
    postTitle: "NOW THAT YOU HAVE PLAYED",
    postSub: "Answer the same question again.",
    postLabel: "See my score \u2192",

    // Question screens.
    whyNotLabel: "Why not:",
    youPickedTag: "YOUR PICK",
    correctTag: "CORRECT",
    skipConfirmBody: "This is the part that explains why the answer is what it is.",

    // The score screen.
    endEyebrow: "YOUR SCORE",
    scoreLine: (right, of) => `${right} out of ${of}`,
    ratingBeforeLabel: "Before",
    ratingAfterLabel: "After",
    ratingCompareTitle: "How well you said you understand the law",
    takeawayTitle: "THE BIG TAKEAWAY",
    takeaway: "Resisting and obstructing is a felony in Michigan, and it does not take a fight. Refusing a lawful order can be enough. Whether a stop or arrest was lawful gets decided later, in court.",
    seeAnswersLabel: "See your answers \u2192",

    // The review screen: every question, tap to open.
    reviewTitle: "YOUR ANSWERS",
    reviewSub: "Tap a question to see the answer and why.",
    rightTag: "RIGHT",
    wrongTag: "WRONG",
    youPickedLabel: "You picked",
    rightAnswerLabel: "Right answer",
    yourAnswerLabel: "Your answer",
    lawLabel: "THE LAW",
    rememberLabel: "REMEMBER THIS",
    openLabel: "Show",
    closeLabel: "Hide",
    reviewDoneLabel: "I'm done \u2192",

    // The last screen.
    doneTitle: "THANKS FOR PLAYING",
    thanks: "Your answers help us learn what people in our community know about this law.",
    exploreLabel: "Explore the rest of the game \u2192",
    sharedTitle: "Passing this device to someone else?",
    sharedBody: "Start fresh so their answers are counted separately from yours.",
    sharedLabel: "Start fresh for the next player",

    // The map banner.
    bannerEyebrow: "SPECIAL TOPIC \u00B7 NEW",
    bannerTitle: "Resisting and obstructing",
    bannerBlurb: "15 questions on Michigan's resisting and obstructing law. Your answers help CCJT's community study.",
    bannerPlay: "PLAY \u2192",
    bannerMeta: "15 questions \u00B7 no lives \u00B7 no hints",

    loadErrorTitle: "THE QUESTIONS DID NOT LOAD"
  }
};
