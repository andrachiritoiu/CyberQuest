import type { LocalizedText } from "../types";

export interface PasswordOption {
  id: string;
  text: LocalizedText;
  /** Password examples use a monospace display; habit options do not. */
  mono?: boolean;
}

export interface PasswordChallenge {
  id: string;
  topic: LocalizedText;
  question: LocalizedText;
  options: PasswordOption[];
  correctOptionId: string;
  explanation: LocalizedText;
}

/**
 * All password strings are fictional demonstration examples. The game never
 * asks for, stores or transmits a real password.
 */
export const PASSWORD_CHALLENGES: PasswordChallenge[] = [
  {
    id: "length",
    topic: {
      ro: "Lungimea parolei",
      en: "Password length",
    },
    question: {
      ro: "Care parolă este mai puternică?",
      en: "Which password is stronger?",
    },
    options: [
      { id: "a", text: { ro: "Spark1!", en: "Spark1!" }, mono: true },
      {
        id: "b",
        text: {
          ro: "Blue-River-Panda-Lantern-82",
          en: "Blue-River-Panda-Lantern-82",
        },
        mono: true,
      },
      { id: "c", text: { ro: "Summer2026", en: "Summer2026" }, mono: true },
    ],
    correctOptionId: "b",
    explanation: {
      ro: "Passfraza lungă este mai greu de ghicit pentru că are multe cuvinte și caractere. Lungimea ajută, dar creează-ți propria passfrază unică și nu o refolosi.",
      en: "The long passphrase is harder to guess because it has many words and characters. Length helps, but create your own unique passphrase and never reuse it.",
    },
  },
  {
    id: "predictable-patterns",
    topic: {
      ro: "Modele previzibile",
      en: "Predictable patterns",
    },
    question: {
      ro: "Care variantă este mai greu de ghicit?",
      en: "Which option is harder to guess?",
    },
    options: [
      { id: "a", text: { ro: "Qwerty2026!", en: "Qwerty2026!" }, mono: true },
      { id: "b", text: { ro: "11111111", en: "11111111" }, mono: true },
      {
        id: "c",
        text: { ro: "Orbit-Mango-Turtle-47", en: "Orbit-Mango-Turtle-47" },
        mono: true,
      },
    ],
    correctOptionId: "c",
    explanation: {
      ro: "Modelele de tastatură și cifrele repetate sunt ușor de ghicit. O combinație de cuvinte fără legătură între ele este mai greu de ghicit.",
      en: "Keyboard patterns and repeated digits are easy to guess. A mix of unrelated words is harder to guess.",
    },
  },
  {
    id: "common-passwords",
    topic: {
      ro: "Parole comune",
      en: "Common passwords",
    },
    question: {
      ro: "Care parolă este cea mai puternică?",
      en: "Which password is strongest?",
    },
    options: [
      {
        id: "a",
        text: { ro: "Little-Cedar-Otter-58", en: "Little-Cedar-Otter-58" },
        mono: true,
      },
      { id: "b", text: { ro: "Password123!", en: "Password123!" }, mono: true },
      { id: "c", text: { ro: "Alex2015", en: "Alex2015" }, mono: true },
    ],
    correctOptionId: "a",
    explanation: {
      ro: "„Password123!” și „Alex2015” sunt exemple comune și previzibile. O passfrază lungă din cuvinte fără legătură este mai greu de ghicit.",
      en: "'Password123!' and 'Alex2015' are common, predictable examples. A long passphrase made of unrelated words is harder to guess.",
    },
  },
  {
    id: "personal-info",
    topic: {
      ro: "Informații personale",
      en: "Personal information",
    },
    question: {
      ro: "Care variantă este cea mai sigură alegere?",
      en: "Which option is the safest choice?",
    },
    options: [
      { id: "a", text: { ro: "Maria2014!", en: "Maria2014!" }, mono: true },
      { id: "b", text: { ro: "Sofia2009", en: "Sofia2009" }, mono: true },
      {
        id: "c",
        text: { ro: "Violet-Canyon-Moth-73", en: "Violet-Canyon-Moth-73" },
        mono: true,
      },
    ],
    correctOptionId: "c",
    explanation: {
      ro: "Numele și anul nașterii sunt ușor de ghicit de cineva care te cunoaște. Cuvintele fără legătură dintr-o passfrază lungă sunt o alegere mai bună.",
      en: "Names and birth years are easy to guess for someone who knows you. Unrelated words in a long passphrase are a better choice.",
    },
  },
  {
    id: "unique-passwords",
    topic: {
      ro: "Parole unice",
      en: "Unique passwords",
    },
    question: {
      ro: "Care obicei este mai sigur?",
      en: "Which password habit is safer?",
    },
    options: [
      {
        id: "a",
        text: {
          ro: "Folosește aceeași parolă puternică pentru toate conturile.",
          en: "Use the same strong password for every account.",
        },
      },
      {
        id: "b",
        text: {
          ro: "Folosește o passfrază lungă diferită pentru fiecare cont.",
          en: "Use a different long passphrase for each account.",
        },
      },
      {
        id: "c",
        text: {
          ro: "Schimbă doar o literă între conturi.",
          en: "Change just one letter between accounts.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      ro: "Dacă o parolă este aflată, refolosirea ei pune în pericol și celelalte conturi. O passfrază diferită pentru fiecare cont limitează paguba. Schimbarea unei singure litere lasă parolele prea asemănătoare.",
      en: "If one password is exposed, reusing it puts other accounts at risk. A different passphrase for each account limits the damage. Changing one letter still leaves the passwords too similar.",
    },
  },
  {
    id: "adding-symbols",
    topic: {
      ro: "Adăugarea de simboluri",
      en: "Adding symbols",
    },
    question: {
      ro: "Care parolă este mai greu de ghicit?",
      en: "Which password is harder to guess?",
    },
    options: [
      { id: "a", text: { ro: "Sunshine!123", en: "Sunshine!123" }, mono: true },
      {
        id: "b",
        text: { ro: "Yellow-Otter-Cloud-64", en: "Yellow-Otter-Cloud-64" },
        mono: true,
      },
      { id: "c", text: { ro: "Sunshine2026", en: "Sunshine2026" }, mono: true },
    ],
    correctOptionId: "b",
    explanation: {
      ro: "Adăugarea lui „123” sau „!” la un cuvânt previzibil nu îl face greu de ghicit. O passfrază lungă din cuvinte fără legătură este mai puternică.",
      en: "Adding '123' or '!' to a predictable word does not make it hard to guess. A long passphrase with unrelated words is stronger.",
    },
  },
  {
    id: "length-and-complexity",
    topic: {
      ro: "Lungime și complexitate",
      en: "Length and complexity",
    },
    question: {
      ro: "Care variantă este cea mai bună alegere?",
      en: "Which option is the best choice?",
    },
    options: [
      { id: "a", text: { ro: "Tr0ub4dor&3", en: "Tr0ub4dor&3" }, mono: true },
      { id: "b", text: { ro: "letmein!", en: "letmein!" }, mono: true },
      {
        id: "c",
        text: { ro: "Copper-River-Fox-39", en: "Copper-River-Fox-39" },
        mono: true,
      },
    ],
    correctOptionId: "c",
    explanation: {
      ro: "Parolele scurte, chiar și cu simboluri, pot fi ghicite rapid. O passfrază mai lungă este de obicei mai ușor de ținut minte și mai greu de ghicit. Nicio parolă nu este perfectă: folosește parole unice și păstrează-le private.",
      en: "Short passwords, even with symbols, can be guessed quickly. A longer passphrase is usually easier to remember and harder to guess. No password is perfect: use unique ones and keep them private.",
    },
  },
];
