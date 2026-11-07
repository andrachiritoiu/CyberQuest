import type { LocalizedStepList, LocalizedText } from "../types";

export type PhishingFormat = "sms" | "chat" | "email";

export type PhishingAnswer = "safe" | "suspicious";

export interface PhishingScenario {
  id: string;
  format: PhishingFormat;
  /** Display name only; every person and organisation here is fictional. */
  sender: string;
  /** Phone number, handle or address. Fictional and never rendered as a link. */
  senderDetail: string;
  subject?: LocalizedText;
  content: LocalizedText;
  answer: PhishingAnswer;
  explanation: LocalizedText;
  clues: LocalizedStepList;
}

export const PHISHING_SCENARIOS: PhishingScenario[] = [
  {
    id: "prize-sms",
    format: "sms",
    sender: "Prize Central",
    senderDetail: "+40 700 000 001",
    content: {
      ro: "Felicitări! Ai câștigat un card cadou de 500 lei. Revendică-l în 10 minute la prize.example/claim și introdu datele cardului unui adult.",
      en: "Congratulations! You won a 500 lei gift card. Claim it within 10 minutes at prize.example/claim and enter an adult's card details.",
    },
    answer: "suspicious",
    explanation: {
      ro: "Un premiu neașteptat, o limită de timp foarte scurtă și cererea datelor cardului sunt semne de înșelăciune. Un premiu real nu cere niciodată datele cardului prin SMS.",
      en: "An unexpected prize, a very short deadline and a request for card details are scam signs. A real prize never asks for card details by SMS.",
    },
    clues: {
      ro: [
        "Premiu neașteptat, fără o inscripție la concurs.",
        "Urgență: doar 10 minute.",
        "Cere datele cardului unui adult.",
        "Link neobișnuit, care nu aparține unei firme cunoscute.",
      ],
      en: [
        "Unexpected prize with no contest entry.",
        "Urgency: only 10 minutes.",
        "Asks for an adult's card details.",
        "Unusual link that does not belong to a known company.",
      ],
    },
  },
  {
    id: "bank-email",
    format: "email",
    sender: "Secure Bank Support",
    senderDetail: "support@bank-verify.example",
    subject: {
      ro: "Urgent: verifică-ți contul acum",
      en: "Urgent: verify your account now",
    },
    content: {
      ro: "Am detectat o problemă cu contul tău. Confirmă-ți parola și codul primit prin SMS la bank-verify.example/secure pentru a evita blocarea contului.",
      en: "We detected a problem with your account. Confirm your password and the SMS code at bank-verify.example/secure to avoid the account being blocked.",
    },
    answer: "suspicious",
    explanation: {
      ro: "Băncile nu cer niciodată parola sau codul din SMS printr-un link. Adresa expeditorului nu aparține băncii tale, iar mesajul încearcă să te sperie ca să acționezi repede.",
      en: "Banks never ask for your password or SMS code through a link. The sender address does not belong to your bank, and the message uses fear to make you act quickly.",
    },
    clues: {
      ro: [
        "Adresa expeditorului imită o bancă, dar nu este a acesteia.",
        "Cere parola și codul primit prin SMS.",
        "Limbaj de urgență și amenințare cu blocarea contului.",
        "Link către o pagină care nu este site-ul băncii.",
      ],
      en: [
        "The sender address imitates a bank but is not the bank's address.",
        "Asks for your password and the SMS code.",
        "Urgent, threatening language about the account being blocked.",
        "Link to a page that is not the bank's website.",
      ],
    },
  },
  {
    id: "friend-chat",
    format: "chat",
    sender: "Ana",
    senderDetail: "@ana",
    content: {
      ro: "Hei! Ne vedem tot la bibliotecă după școală? Aduc eu notițele de la științe.",
      en: "Hey! Are we still meeting at the library after school? I'll bring the science notes.",
    },
    answer: "safe",
    explanation: {
      ro: "Mesajul vine de la o persoană cunoscută și vorbește despre un plan obișnuit. Nu cere date personale, bani sau coduri și nu conține niciun link.",
      en: "The message comes from someone you know and is about an ordinary plan. It does not ask for personal details, money or codes, and it contains no link.",
    },
    clues: {
      ro: [
        "Expeditor cunoscut.",
        "Subiect obișnuit, despre școală.",
        "Nu cere date, bani sau coduri.",
        "Nu conține linkuri.",
      ],
      en: [
        "Known sender.",
        "Ordinary school-related topic.",
        "No request for details, money or codes.",
        "No links.",
      ],
    },
  },
  {
    id: "delivery-email",
    format: "email",
    sender: "FastDelivery",
    senderDetail: "info@fast-delivery.example",
    subject: {
      ro: "Coletul tău așteaptă",
      en: "Your parcel is waiting",
    },
    content: {
      ro: "Coletul tău nu a putut fi livrat. Plătește 3 lei la delivery-pay.example în următoarele 2 ore pentru a-l primi.",
      en: "Your parcel could not be delivered. Pay 3 lei at delivery-pay.example within the next 2 hours to receive it.",
    },
    answer: "suspicious",
    explanation: {
      ro: "Nu așteptai un colet, suma este foarte mică, timpul este limitat, iar linkul nu aparține unei firme cunoscute. Verifică livrările doar în aplicația oficială a curierului.",
      en: "You were not expecting a parcel, the amount is very small, the deadline is short, and the link does not belong to a known company. Check deliveries only in the courier's official app.",
    },
    clues: {
      ro: [
        "Colet neașteptat.",
        "Plată foarte mică, cerută urgent.",
        "Termen de doar 2 ore.",
        "Link necunoscut, care nu este site-ul curierului.",
      ],
      en: [
        "Unexpected parcel.",
        "A very small payment requested urgently.",
        "A deadline of only 2 hours.",
        "Unknown link that is not the courier's website.",
      ],
    },
  },
  {
    id: "library-email",
    format: "email",
    sender: "School Library",
    senderDetail: "library@school.example",
    subject: {
      ro: "Memento: returnează cartea",
      en: "Reminder: return your book",
    },
    content: {
      ro: "Cartea „Atlasul oceanelor” trebuie returnată vineri. Te rugăm să o aduci la biroul bibliotecii. Nu este nevoie de nicio plată.",
      en: "The book 'Ocean Atlas' is due on Friday. Please bring it to the library desk. No payment is needed.",
    },
    answer: "safe",
    explanation: {
      ro: "Este un mesaj obișnuit de la școală. Nu conține linkuri și nu cere parola, coduri sau bani. Informația este clară și poate fi verificată la bibliotecă.",
      en: "This is an ordinary message from school. It contains no links and does not ask for a password, codes or money. The information is clear and can be checked at the library.",
    },
    clues: {
      ro: [
        "Context cunoscut: biblioteca școlii.",
        "Fără linkuri.",
        "Fără cerere de parolă, coduri sau bani.",
        "Informație simplă, care poate fi verificată direct.",
      ],
      en: [
        "Known context: the school library.",
        "No links.",
        "No request for a password, codes or money.",
        "Simple information that can be checked in person.",
      ],
    },
  },
  {
    id: "support-chat",
    format: "chat",
    sender: "Game Support",
    senderDetail: "unknown account",
    content: {
      ro: "Am observat o conectare din alt oraș. Trimite-ne codul de 6 cifre primit pe telefon pentru a-ți securiza contul.",
      en: "We noticed a login from another city. Send us the 6-digit code sent to your phone to secure your account.",
    },
    answer: "suspicious",
    explanation: {
      ro: "Nimeni nu trebuie să îți ceară codul de verificare. Un cont necunoscut care folosește frica și o problemă inventată este un semn clasic de înșelăciune.",
      en: "Nobody should ever ask for your verification code. An unknown account using fear and an invented problem is a classic scam sign.",
    },
    clues: {
      ro: [
        "Cont necunoscut, care pretinde că este suport.",
        "Cere codul de verificare primit pe telefon.",
        "Creează panică despre o conectare inventată.",
        "Te grăbește să răspunzi.",
      ],
      en: [
        "Unknown account pretending to be support.",
        "Asks for the verification code sent to your phone.",
        "Creates panic about an invented login.",
        "Pressures you to reply quickly.",
      ],
    },
  },
  {
    id: "family-sms",
    format: "sms",
    sender: "Mom",
    senderDetail: "+40 700 000 002",
    content: {
      ro: "Cina este la ora 7. Te rog să pui masa. Te iubesc!",
      en: "Dinner is at 7. Please set the table. Love you!",
    },
    answer: "safe",
    explanation: {
      ro: "Mesajul vine de la un contact cunoscut și vorbește despre un plan obișnuit. Nu cere date, bani sau coduri și nu conține linkuri.",
      en: "The message comes from a known contact and is about an ordinary plan. It does not ask for details, money or codes and contains no links.",
    },
    clues: {
      ro: [
        "Contact cunoscut.",
        "Mesaj de zi cu zi.",
        "Fără linkuri.",
        "Fără cerere de informații sau bani.",
      ],
      en: [
        "Known contact.",
        "Everyday message.",
        "No links.",
        "No request for information or money.",
      ],
    },
  },
  {
    id: "school-portal-email",
    format: "email",
    sender: "School Portal",
    senderDetail: "security@school-login.example",
    subject: {
      ro: "Mesaj nou de la profesor",
      en: "New message from your teacher",
    },
    content: {
      ro: "Un raport nou așteaptă. Conectează-te în 30 de minute la school-login.example/verify cu parola ta.",
      en: "A new report is waiting. Sign in within 30 minutes at school-login.example/verify with your password.",
    },
    answer: "suspicious",
    explanation: {
      ro: "Adresa seamănă cu cea a școlii, dar nu este aceeași. Portalul școlii nu îți cere parola printr-un link și nu folosește urgența ca să te grăbești.",
      en: "The address looks like the school's, but it is not the same. The school portal does not ask for your password through a link and does not use urgency to rush you.",
    },
    clues: {
      ro: [
        "Domeniu care imită școala, dar este diferit.",
        "Cere parola printr-un link.",
        "Urgență de 30 de minute.",
        "Raport neașteptat, folosit ca momeală.",
      ],
      en: [
        "A domain that imitates the school but is different.",
        "Asks for your password through a link.",
        "A 30-minute urgency.",
        "An unexpected report used as bait.",
      ],
    },
  },
];
