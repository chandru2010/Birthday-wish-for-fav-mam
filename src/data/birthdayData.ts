export interface GuidedStep {
  stepNum: string;
  command: string;
  title: string;
  desc: string;
  output: string;
}

export interface TranslationContent {
  nav: {
    sections: string[];
    languageToggle: string;
    restart: string;
    prevBtn: string;
    nextBtn: string;
    lockedHint: string;
    statusLabels: {
      notStarted: string;
      inProgress: string;
      completed: string;
    };
  };
  section1: {
    badge: string;
    title: string;
    subtitle: string;
    openBtn: string;
  };
  section2: {
    badge: string;
    title: string;
    subtitle: string;
    cardFront: string;
    cardHint: string;
    cardOpenedTitle: string;
    cardOpenedBody: string;
    cardFooter: string;
    closeCard: string;
    completionMsg: string;
    nextBtn: string;
  };
  section3: {
    badge: string;
    title: string;
    subtitle: string;
    guidedTitle: string;
    runNextBtn: string;
    runningBtn: string;
    manualToggleBtn: string;
    guidedToggleBtn: string;
    completedMsg: string;
    replayBtn: string;
    steps: GuidedStep[];
    manualPlaceholder: string;
    helpText: string;
    nextBtn: string;
  };
  section4: {
    badge: string;
    title: string;
    subtitle: string;
    tabs: {
      binary: string;
      python: string;
      cake: string;
      quiz: string;
    };
    achievements: {
      python: string;
      cake: string;
      quiz: string;
      pythonDesc: string;
      cakeDesc: string;
      quizDesc: string;
    };
    binaryTab: {
      title: string;
      desc: string;
      encoded: string;
      decodeBtn: string;
      decodingLabel: string;
      resetBtn: string;
      decodedPrefix: string;
      completionMsg: string;
      nextGameBtn: string;
    };
    pythonTab: {
      title: string;
      desc: string;
      codeSnippet: string;
      fixedSnippet: string;
      question: string;
      options: { id: string; label: string; correct: boolean }[];
      hint: string;
      runBtn: string;
      retryBtn: string;
      successMsg: string;
      achievementLabel: string;
      nextGameBtn: string;
    };
    cakeTab: {
      title: string;
      desc: string;
      flavorLabel: string;
      frostingLabel: string;
      toppingLabel: string;
      candleLabel: string;
      flavors: string[];
      frostings: string[];
      toppings: string[];
      candles: string[];
      buildBtn: string;
      buildingLabel: string;
      rebuildBtn: string;
      resultTitle: string;
      resultWish: string;
      achievementLabel: string;
      nextGameBtn: string;
    };
    quizTab: {
      title: string;
      desc: string;
      questions: {
        q: string;
        options: string[];
        correctIdx: number;
        explanation: string;
      }[];
      wrongFeedback: string;
      nextQuestionBtn: string;
      finishBtn: string;
      scoreText: string;
      retryBtn: string;
      achievementLabel: string;
    };
    allDoneMsg: string;
    nextBtn: string;
  };
  section5: {
    badge: string;
    title: string;
    subtitle: string;
    counterLabel: string;
    memories: {
      id: string;
      label: string;
      title: string;
      text: string;
    }[];
    confirmReadBtn: string;
    readConfirmedLabel: string;
    nextMemoryBtn: string;
    closingReflection: string;
    completionMsg: string;
    replayStoryBtn: string;
    nextBtn: string;
  };
  section6: {
    badge: string;
    title: string;
    subtitle: string;
    envelopePrompt: string;
    openEnvelopeBtn: string;
    salutation: string;
    editBtn: string;
    saveBtn: string;
    resetBtn: string;
    acknowledgeBtn: string;
    completionMsg: string;
    noteParagraphs: string[];
    signature: string;
    nextBtn: string;
  };
  section7: {
    badge: string;
    title: string;
    greeting: string;
    message: string;
    dedication: string;
    soundOnLabel: string;
    soundMutedLabel: string;
    ambientOnLabel: string;
    ambientOffLabel: string;
    melodyStatusMsg: string;
    audioBlockedMsg: string;
    celebratingStatus: string;
    celebrationDoneMsg: string;
    restartBtn: string;
  };
}

export const birthdayData: Record<'en' | 'tanglish', TranslationContent> = {
  en: {
    nav: {
      sections: [
        "01. Opening",
        "02. Card",
        "03. Terminal",
        "04. Mini Games",
        "05. CS Story",
        "06. Note",
        "07. Celebration"
      ],
      languageToggle: "EN / Tanglish",
      restart: "Replay",
      prevBtn: "Previous",
      nextBtn: "Next",
      lockedHint: "Complete the current step to unlock",
      statusLabels: {
        notStarted: "Not Started",
        inProgress: "In Progress",
        completed: "Completed"
      }
    },
    section1: {
      badge: "CLASS 12 CS BIRTHDAY GIFT",
      title: "HAPPY BIRTHDAY, MAM!",
      subtitle: "Thank you for making our classroom a place where we could learn, ask questions and be ourselves.",
      openBtn: "Open Your Surprise"
    },
    section2: {
      badge: "SECTION 02",
      title: "The Birthday Card",
      subtitle: "Tap the card to open your greeting.",
      cardFront: "To Our Favorite CS Teacher\nTap to Open",
      cardHint: "A short wish from Class 12",
      cardOpenedTitle: "Happy Birthday, Mam!",
      cardOpenedBody: "Your classes taught us more than syntax and logic. You made asking doubts easy, kept us on track when needed, and cheered us on. Wishing you a very happy day!",
      cardFooter: "Class 12 CS Tribute",
      closeCard: "Close Card",
      completionMsg: "Card opened! Ready to launch Classroom.exe.",
      nextBtn: "Continue to Terminal"
    },
    section3: {
      badge: "SECTION 03",
      title: "Classroom.exe Terminal",
      subtitle: "Tap one command at a time to run the classroom journey.",
      guidedTitle: "Guided Command Journey",
      runNextBtn: "Run Next Command",
      runningBtn: "Executing command...",
      manualToggleBtn: "Try Manual Terminal",
      guidedToggleBtn: "Switch to Guided Mode",
      completedMsg: "All 5 commands executed successfully!",
      replayBtn: "Replay Terminal",
      steps: [
        {
          stepNum: "01",
          command: "help",
          title: "System Help",
          desc: "See the list of classroom commands.",
          output: "Available commands: help, birthday, friendly, silence, surprise"
        },
        {
          stepNum: "02",
          command: "birthday",
          title: "Birthday Wish",
          desc: "Send a warm birthday wish to Mam.",
          output: "HAPPY BIRTHDAY, MAM!\nThank you for making our classroom a welcoming place to learn and ask questions."
        },
        {
          stepNum: "03",
          command: "friendly",
          title: "Friendly Mode",
          desc: "Check how approachable the classroom feels.",
          output: "FriendlyMode.dll loaded.\nDoubt hesitation level: 0%. Approachability: Always open, zero superiority."
        },
        {
          stepNum: "04",
          command: "silence",
          title: "Silence Protocol",
          desc: "Run the classic noisy-lab protocol.",
          output: "CLASSROOM NOISE DETECTED.\nSilence protocol activated.\nTeacher's stick.exe has entered standby mode.\nJust kidding! Happy Birthday, Mam!"
        },
        {
          stepNum: "05",
          command: "surprise",
          title: "Secret Birthday Key",
          desc: "Unlock the final terminal message.",
          output: "SURPRISE UNLOCKED!\nWishing you a joyful birthday and a peaceful, happy year ahead!"
        }
      ],
      manualPlaceholder: "Type a command (e.g. help, birthday)...",
      helpText: "Available commands: help, about, birthday, teacher, friendly, discipline, silence, surprise, clear",
      nextBtn: "Continue to Mini Games"
    },
    section4: {
      badge: "SECTION 04",
      title: "CS Mini Experiences",
      subtitle: "Complete each short activity one by one.",
      tabs: {
        binary: "1. Binary",
        python: "2. Python Fix",
        cake: "3. Build Cake",
        quiz: "4. CS Quiz"
      },
      achievements: {
        python: "Python Problem Solver",
        cake: "Birthday Cake Designer",
        quiz: "CS Quiz Champion",
        pythonDesc: "Fixed the Python string syntax bug.",
        cakeDesc: "Crafted a custom layered birthday cake.",
        quizDesc: "Completed the CS birthday knowledge quiz."
      },
      binaryTab: {
        title: "Binary Birthday Decoder",
        desc: "Decode the binary message written just for you.",
        encoded: "01001000 01100001 01110000 01110000 01111001 00100000 01000010 01101001 01110010 01110100 01101000 01100100 01100001 01111001 00100001",
        decodeBtn: "Decode Message",
        decodingLabel: "Scanning 8-bit stream...",
        resetBtn: "Hide & Reset",
        decodedPrefix: "Decoded Message:",
        completionMsg: "Binary decoded! Ready for Python Bug Fix.",
        nextGameBtn: "Next: Python Bug Fix"
      },
      pythonTab: {
        title: "Python Bug Fix",
        desc: "Fix the syntax error in this short Python code.",
        codeSnippet: `message = "Happy Birthday, Mam!\nprint(message)`,
        fixedSnippet: `message = "Happy Birthday, Mam!"\nprint(message)`,
        question: "The first line is missing a closing quotation mark. Which fix works?",
        options: [
          { id: 'a', label: "A. Add the closing quotation mark.", correct: true },
          { id: 'b', label: "B. Remove the print statement.", correct: false },
          { id: 'c', label: "C. Replace print with input.", correct: false }
        ],
        hint: "Hint: Look at the end of the text in line 1 — it needs a closing quote (\").",
        runBtn: "Run Fixed Code",
        retryBtn: "Reset Challenge",
        successMsg: "Program executed successfully!\nOutput: Happy Birthday, Mam!",
        achievementLabel: "Achievement Unlocked: Python Problem Solver!",
        nextGameBtn: "Next: Build a Birthday Cake"
      },
      cakeTab: {
        title: "Build a Birthday Cake",
        desc: "Pick a flavour, frosting, topping and candles to design your cake.",
        flavorLabel: "Flavour",
        frostingLabel: "Frosting",
        toppingLabel: "Topping",
        candleLabel: "Candles",
        flavors: ["Chocolate Fudge", "Vanilla Cream", "Red Velvet", "Butterscotch"],
        frostings: ["Dark Ganache", "Whipped Ivory", "Rose Berry Cream", "Caramel Glaze"],
        toppings: ["Gold Sprinkles", "Choco Chips", "Sugar Stars", "Berry Glaze"],
        candles: ["12 Sparkler Candles", "Classic 5 Candles", "Rainbow Candles"],
        buildBtn: "Build My Cake",
        buildingLabel: "Assembling layers & lighting candles...",
        rebuildBtn: "Customize Again",
        resultTitle: "Your Birthday Cake is Ready!",
        resultWish: "Happy Birthday, Mam! Wishing you a wonderful day ahead!",
        achievementLabel: "Achievement Unlocked: Birthday Cake Designer!",
        nextGameBtn: "Next: CS Birthday Quiz"
      },
      quizTab: {
        title: "CS Birthday Quiz",
        desc: "Answer 3 quick computer science questions.",
        questions: [
          {
            q: "1. What base number system does binary code use?",
            options: ["Base 10", "Base 2", "Base 16", "Base 8"],
            correctIdx: 1,
            explanation: "Correct! Binary uses only 0 and 1 (Base 2)."
          },
          {
            q: "2. Which Python function displays text on the screen?",
            options: ["display()", "show()", "print()", "output()"],
            correctIdx: 2,
            explanation: "Correct! print() displays output on the screen."
          },
          {
            q: "3. Which statement is used to check a condition in code?",
            options: ["if-else", "for-loop", "import", "comment"],
            correctIdx: 0,
            explanation: "Correct! if-else lets programs make decisions."
          }
        ],
        wrongFeedback: "Not quite! Give the next question a try.",
        nextQuestionBtn: "Next Question",
        finishBtn: "See Final Score",
        scoreText: "Quiz Completed! Your Score:",
        retryBtn: "Retake Quiz",
        achievementLabel: "Achievement Unlocked: CS Quiz Champion!"
      },
      allDoneMsg: "All 4 CS mini-experiences completed!",
      nextBtn: "Continue to CS Story"
    },
    section5: {
      badge: "SECTION 05",
      title: "It Started With Computer Science...",
      subtitle: "A short flashback on where confidence began.",
      counterLabel: "Memory",
      memories: [
        {
          id: "memory-1",
          label: "Memory 01",
          title: "A New Beginning",
          text: "When I first stepped into a new classroom, catching up felt overwhelming. You welcomed me warmly and gave me a fair chance to settle in, ask questions, and learn at my own pace."
        },
        {
          id: "memory-2",
          label: "Memory 02",
          title: "A Name That Became Familiar",
          text: "At first, I was just another quiet student in class. Gradually, through my work and progress in Computer Science, my name became one you began to recognise."
        },
        {
          id: "memory-3",
          label: "Memory 03",
          title: "Trust and Encouragement",
          text: "Soon, you began trusting my ability to learn. Your steady encouragement—and the higher expectations you set for me—pushed me to try harder than I thought I could."
        },
        {
          id: "memory-4",
          label: "Memory 04",
          title: "Beyond Computer Science",
          text: "Computer Science became the first subject where I truly found academic confidence. Once I saw that I could do well here, that belief slowly carried over into my other subjects too."
        },
        {
          id: "memory-5",
          label: "Memory 05",
          title: "The Journey Continues",
          text: "Step by step, I grew from topping Computer Science to performing across subjects and earning a rank. Today, as you encourage me to aim for a centum in Class 12 CS, I carry that faith forward."
        }
      ],
      confirmReadBtn: "I've Read This Memory",
      readConfirmedLabel: "Memory read",
      nextMemoryBtn: "Next Memory",
      closingReflection:
        "Looking back, Computer Science was more than just a subject. It was where I first started believing in what I could achieve. Your trust and encouragement helped that confidence grow. And this journey is still going...",
      completionMsg: "All 5 memories read! Ready for your personal note.",
      replayStoryBtn: "Replay Story",
      nextBtn: "Continue to Personal Note"
    },
    section6: {
      badge: "SECTION 06",
      title: "A Short Personal Note",
      subtitle: "From a Class 12 CS student.",
      envelopePrompt: "A sealed letter written for your birthday.",
      openEnvelopeBtn: "Open Letter",
      salutation: "Dearest Mam,",
      editBtn: "Personalize",
      saveBtn: "Done Editing",
      resetBtn: "Reset",
      acknowledgeBtn: "I've Read This Note",
      completionMsg: "Note read! Your final birthday surprise awaits.",
      noteParagraphs: [
        "As Class 12 comes to an end, I wanted to pause and say a genuine thank you.",
        "Thank you for being friendly with everyone, strict when we needed focus, and always supportive.",
        "Your unpredictable sense of humour kept classes lively, and your encouragement gave us confidence.",
        "Wishing you a very happy birthday and all the best ahead!"
      ],
      signature: "— Your CS Student (Class 12)",
      nextBtn: "Open Final Celebration"
    },
    section7: {
      badge: "FINAL CELEBRATION",
      greeting: "HAPPY BIRTHDAY, MAM!",
      title: "Beyond the Syllabus",
      message: "Classes may end, chapters may close, and school days become memories. But the confidence and lessons you shared stay with us beyond the syllabus.",
      dedication: "Made with respect and gratitude",
      soundOnLabel: "Sound: On",
      soundMutedLabel: "Sound: Muted",
      ambientOnLabel: "Ambient Melody: On",
      ambientOffLabel: "Ambient Melody: Off",
      melodyStatusMsg: "Playing gentle birthday melody...",
      audioBlockedMsg: "Browser autoplay paused audio. You can toggle Sound or Ambient Melody above if you'd like music.",
      celebratingStatus: "Enjoy the celebration...",
      celebrationDoneMsg: "Happy Birthday once again, Mam!",
      restartBtn: "Restart Experience"
    }
  },
  tanglish: {
    nav: {
      sections: [
        "01. Start",
        "02. Card",
        "03. Terminal",
        "04. Mini Games",
        "05. CS Story",
        "06. Note",
        "07. Celebration"
      ],
      languageToggle: "EN / Tanglish",
      restart: "Replay",
      prevBtn: "Back",
      nextBtn: "Next",
      lockedHint: "Next step open aaga current step-a complete pannunga",
      statusLabels: {
        notStarted: "Not Started",
        inProgress: "In Progress",
        completed: "Completed"
      }
    },
    section1: {
      badge: "CLASS 12 CS BIRTHDAY GIFT",
      title: "HAPPY BIRTHDAY, MAM!",
      subtitle: "Namma classroom-a bayam illama doubt kekkura, comfortable-ah padikkura edama maathunathukku romba thanks.",
      openBtn: "Surprise-a Open Pannunga"
    },
    section2: {
      badge: "SECTION 02",
      title: "Birthday Card",
      subtitle: "Card-a tap panni greeting-a paarunga.",
      cardFront: "To Our Favorite CS Teacher\nTap to Open",
      cardHint: "Class 12 student-oda chinna wish",
      cardOpenedTitle: "Happy Birthday, Mam!",
      cardOpenedBody: "Unga class-la coding mattum illa, eppadi yosikkanum, bayam illama doubt kekkanum nu kathukittom. Strict-ah irunthalum eppovum supportive-ah irundheenga. Happy Birthday!",
      cardFooter: "Class 12 CS Tribute",
      closeCard: "Card-a Moodu",
      completionMsg: "Card open aayiduchu! Ippo Terminal-kku pogalam.",
      nextBtn: "Continue to Terminal"
    },
    section3: {
      badge: "SECTION 03",
      title: "Classroom.exe Terminal",
      subtitle: "Oru command-ah tap panni classroom journey-a paarunga.",
      guidedTitle: "Guided Command Journey",
      runNextBtn: "Run Next Command",
      runningBtn: "Command run aaguthu...",
      manualToggleBtn: "Try Manual Terminal",
      guidedToggleBtn: "Guided Mode-kku Maathu",
      completedMsg: "Ella 5 commands-um super-ah run aayiduchu!",
      replayBtn: "Replay Terminal",
      steps: [
        {
          stepNum: "01",
          command: "help",
          title: "System Help",
          desc: "Classroom commands list-a paarkalam.",
          output: "Available commands: help, birthday, friendly, silence, surprise"
        },
        {
          stepNum: "02",
          command: "birthday",
          title: "Birthday Wish",
          desc: "Mam-kku birthday wish anuppu.",
          output: "HAPPY BIRTHDAY, MAM!\nNamma classroom-a joyful-ah vachukittathukku romba thanks."
        },
        {
          stepNum: "03",
          command: "friendly",
          title: "Friendly Mode",
          desc: "Unga approachable nature check pannu.",
          output: "FriendlyMode.dll loaded.\nDoubt kekka bayam: 0%. Yaar venalum thayangama doubt kekkalam."
        },
        {
          stepNum: "04",
          command: "silence",
          title: "Silence Protocol",
          desc: "Lab-la sound jaasti aana nadakkura magic.",
          output: "CLASSROOM NOISE DETECTED.\nSilence protocol activated.\nTeacher's stick.exe has entered standby mode.\nJust kidding! Happy Birthday, Mam!"
        },
        {
          stepNum: "05",
          command: "surprise",
          title: "Secret Birthday Key",
          desc: "Final terminal wish-a unlock pannu.",
          output: "SURPRISE UNLOCKED!\nIntha birthday romba santhoshama amaiya vaazhthukkal, Mam!"
        }
      ],
      manualPlaceholder: "Command type pannunga (e.g. help, birthday)...",
      helpText: "Available commands: help, about, birthday, teacher, friendly, discipline, silence, surprise, clear",
      nextBtn: "Mini Games-kku Pogalam"
    },
    section4: {
      badge: "SECTION 04",
      title: "CS Mini Experiences",
      subtitle: "Oru oru activity-ah complete pannunga.",
      tabs: {
        binary: "1. Binary",
        python: "2. Python Fix",
        cake: "3. Build Cake",
        quiz: "4. CS Quiz"
      },
      achievements: {
        python: "Python Problem Solver",
        cake: "Birthday Cake Designer",
        quiz: "CS Quiz Champion",
        pythonDesc: "Python syntax bug-a correct-ah fix panneenga.",
        cakeDesc: "Custom layered birthday cake design panneenga.",
        quizDesc: "CS birthday quiz-a super-ah mudicheenga."
      },
      binaryTab: {
        title: "Binary Birthday Decoder",
        desc: "Secret binary message-a decode panni paarunga!",
        encoded: "01001000 01100001 01110000 01110000 01111001 00100000 01000010 01101001 01110010 01110100 01101000 01100100 01100001 01111001 00100001",
        decodeBtn: "Decode Message",
        decodingLabel: "8-bit stream scan aaguthu...",
        resetBtn: "Hide & Reset",
        decodedPrefix: "Decoded Message:",
        completionMsg: "Binary decode aayiduchu! Aduthu Python Bug Fix.",
        nextGameBtn: "Next: Python Bug Fix"
      },
      pythonTab: {
        title: "Python Bug Fix",
        desc: "Keezhe irukkura Python code-oda syntax error-a fix pannunga.",
        codeSnippet: `message = "Happy Birthday, Mam!\nprint(message)`,
        fixedSnippet: `message = "Happy Birthday, Mam!"\nprint(message)`,
        question: "First line-la closing quotation mark miss aaguthu. Ethu correct fix?",
        options: [
          { id: 'a', label: "A. Closing quotation mark-a add panrathu.", correct: true },
          { id: 'b', label: "B. Print statement-a remove panrathu.", correct: false },
          { id: 'c', label: "C. Print-ku bathila input podurathu.", correct: false }
        ],
        hint: "Hint: First line string-oda last-la oru double quote (\") miss aaguthu paarunga.",
        runBtn: "Run Fixed Code",
        retryBtn: "Reset Challenge",
        successMsg: "Program executed successfully!\nOutput: Happy Birthday, Mam!",
        achievementLabel: "Achievement Unlocked: Python Problem Solver!",
        nextGameBtn: "Next: Build a Birthday Cake"
      },
      cakeTab: {
        title: "Build a Birthday Cake",
        desc: "Cake-ku flavour, frosting, topping and candles select pannunga.",
        flavorLabel: "Flavour",
        frostingLabel: "Frosting",
        toppingLabel: "Topping",
        candleLabel: "Candles",
        flavors: ["Chocolate Fudge", "Vanilla Cream", "Red Velvet", "Butterscotch"],
        frostings: ["Dark Ganache", "Whipped Ivory", "Rose Berry Cream", "Caramel Glaze"],
        toppings: ["Gold Sprinkles", "Choco Chips", "Sugar Stars", "Berry Glaze"],
        candles: ["12 Sparkler Candles", "Classic 5 Candles", "Rainbow Candles"],
        buildBtn: "Build My Cake",
        buildingLabel: "Cake layers & candles ready aaguthu...",
        rebuildBtn: "Maathi Try Pannu",
        resultTitle: "Unga Birthday Cake Ready!",
        resultWish: "Happy Birthday, Mam! Ungalukku intha naal romba santhoshama irukkattum!",
        achievementLabel: "Achievement Unlocked: Birthday Cake Designer!",
        nextGameBtn: "Next: CS Birthday Quiz"
      },
      quizTab: {
        title: "CS Birthday Quiz",
        desc: "3 easy computer science questions answer pannunga.",
        questions: [
          {
            q: "1. Binary code enna base system use pannum?",
            options: ["Base 10", "Base 2", "Base 16", "Base 8"],
            correctIdx: 1,
            explanation: "Correct! Binary-la 0 and 1 mattum thaan irukkum (Base 2)."
          },
          {
            q: "2. Python-la output display panna enna function use pannuvom?",
            options: ["display()", "show()", "print()", "output()"],
            correctIdx: 2,
            explanation: "Correct! print() thaan screen-la text kaatum."
          },
          {
            q: "3. Condition check panni decision edukkura statement ethu?",
            options: ["if-else", "for-loop", "import", "comment"],
            correctIdx: 0,
            explanation: "Correct! if-else condition check panna use aagum."
          }
        ],
        wrongFeedback: "Konjam miss aagiduchu, paravala next question paarunga!",
        nextQuestionBtn: "Next Question",
        finishBtn: "Score Paarkalam",
        scoreText: "Quiz Mudinjiduchu! Unga Score:",
        retryBtn: "Retake Quiz",
        achievementLabel: "Achievement Unlocked: CS Quiz Champion!"
      },
      allDoneMsg: "Ella 4 mini-games-um mudinjiduchu!",
      nextBtn: "CS Story-kku Pogalam"
    },
    section5: {
      badge: "SECTION 05",
      title: "It Started With Computer Science...",
      subtitle: "Ennoda confidence epdi start aachu nu oru chinna flashback.",
      counterLabel: "Memory",
      memories: [
        {
          id: "memory-1",
          label: "Memory 01",
          title: "A New Beginning",
          text: "Puthu classroom-la vanthu ukkarntha pothu, ellathayum catch up panna mudiyuma nu konjam thayakkam irunthuchu. Aana neenga anba welcome panni, kathukka oru nalla vaippu kudutheenga."
        },
        {
          id: "memory-2",
          label: "Memory 02",
          title: "A Name That Became Familiar",
          text: "Modhalla naanum class-la oru normal student-a thaan irunthen. Konjam konjama Computer Science-la naan kaatina effort-um performance-um naala ennoda peru ungalukku nalla theriya aarambichuthu."
        },
        {
          id: "memory-3",
          label: "Memory 03",
          title: "Trust and Encouragement",
          text: "Appuram ennoda learning ability mela neenga nambikkai vaikka aarambicheenga. Neenga kudutha encouragement-um, en mela vacha nalla expectations-um enna innum nalla padikka vachuthu."
        },
        {
          id: "memory-4",
          label: "Memory 04",
          title: "Beyond Computer Science",
          text: "Enakku munnadi confidence vantha modhal subject Computer Science thaan. Athula nalla panna mudiyuthu nu therinjathum, antha nambikkai matha subjects-kum konjam konjama paravichu."
        },
        {
          id: "memory-5",
          label: "Memory 05",
          title: "The Journey Continues",
          text: "Computer Science topper-a irunthu, matha subjects-layum nalla score panni oru rank holder-a valarnthu vanthirukken. Ippo Class 12 CS-la centum edukkanum nu neenga encourage pannurathu romba periya balama irukku."
        }
      ],
      confirmReadBtn: "Intha Memory Padichuten",
      readConfirmedLabel: "Padichachu",
      nextMemoryBtn: "Next Memory",
      closingReflection:
        "Looking back, Computer Science was more than just a subject. It was where I first started believing in what I could achieve. Your trust and encouragement helped that confidence grow. And this journey is still going...",
      completionMsg: "5 memories-um padichachu! Ippo personal note paarkalam.",
      replayStoryBtn: "Story-a Thirumba Paaru",
      nextBtn: "Personal Note-kku Pogalam"
    },
    section6: {
      badge: "SECTION 06",
      title: "A Short Personal Note",
      subtitle: "Class 12 CS student-oda chinna note.",
      envelopePrompt: "Ungalukkaga ezhuthiya oru chinna birthday letter.",
      openEnvelopeBtn: "Letter-a Open Pannunga",
      salutation: "Dearest Mam,",
      editBtn: "Edit Note",
      saveBtn: "Save",
      resetBtn: "Reset",
      acknowledgeBtn: "Note Padichuten",
      completionMsg: "Note padichachu! Final birthday celebration ready.",
      noteParagraphs: [
        "Class 12 mudiyira intha time-la, ungalukku manasara oru thanks sollanum.",
        "Ellarkittayum friendly-ah irunthu, thevaiyana nerathula strict-ah irunthu, eppovum support panneenga.",
        "Unga unpredictable jokes-um, unga encouragement-um engalukku romba nalla memories kuduthuchu.",
        "Happy Birthday, Mam! Ungalukku intha varusham romba nalla amaiya vaazhthukkal!"
      ],
      signature: "— Your CS Student (Class 12)",
      nextBtn: "Final Celebration-kku Pogalam"
    },
    section7: {
      badge: "FINAL CELEBRATION",
      greeting: "HAPPY BIRTHDAY, MAM!",
      title: "Beyond the Syllabus",
      message: "Classes mudiyum, school days memories aagum. Aana neenga kudutha confidence-um lessons-um eppovum enga koodave irukkum.",
      dedication: "Nandri and anbudan",
      soundOnLabel: "Sound: On",
      soundMutedLabel: "Sound: Muted",
      ambientOnLabel: "Ambient Melody: On",
      ambientOffLabel: "Ambient Melody: Off",
      melodyStatusMsg: "Gentle birthday melody play aaguthu...",
      audioBlockedMsg: "Browser autoplay sound-a pause pannirukku. Venum na mela irukkura Sound allathu Ambient Melody-a on pannikalam.",
      celebratingStatus: "Celebration nadakkuthu...",
      celebrationDoneMsg: "Happy Birthday once again, Mam!",
      restartBtn: "Restart Experience"
    }
  }
};
