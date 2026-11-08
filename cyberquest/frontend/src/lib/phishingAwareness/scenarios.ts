import type { LocalizedStepList, LocalizedText } from "../../types";

export type AwarenessCategory =
  | "banking"
  | "delivery"
  | "prize"
  | "impersonation";

export type AwarenessChannel = "sms" | "email" | "chat";

export interface AwarenessOption {
  id: string;
  text: LocalizedText;
}

export interface AwarenessScenario {
  id: string;
  category: AwarenessCategory;
  channel: AwarenessChannel;
  /** Display name only; every person and organisation is fictional. */
  sender: string;
  /** Phone number, handle or address. Fictional and never rendered as a link. */
  senderDetail: string;
  subject?: LocalizedText;
  /** Plain text only. No link is rendered as clickable. */
  message: LocalizedText;
  question: LocalizedText;
  options: AwarenessOption[];
  correctOptionId: string;
  explanation: LocalizedText;
  indicators: LocalizedStepList;
  recommendation: LocalizedText;
}

export const AWARENESS_CATEGORIES: AwarenessCategory[] = [
  "banking",
  "delivery",
  "prize",
  "impersonation",
];

/** All people, organisations, addresses and situations here are fictional. */
export const PHISHING_AWARENESS_SCENARIOS: AwarenessScenario[] = [
  {
    id: "banking-account-suspended",
    category: "banking",
    channel: "sms",
    sender: "SecureBank Alerts",
    senderDetail: "+40 700 000 101",
    message: {
      ro: "URGENT: Contul tău va fi suspendat astăzi. Verifică-ți identitatea la securebank-verify.example și introdu PIN-ul cardului plus codul de 6 cifre primit prin SMS.",
      en: "URGENT: Your account will be suspended today. Verify your identity at securebank-verify.example and enter your card PIN plus the 6-digit code you just received by SMS.",
    },
    question: {
      ro: "Care este răspunsul cel mai sigur?",
      en: "What is the safest response?",
    },
    options: [
      {
        id: "a",
        text: {
          ro: "Deschide linkul și introdu PIN-ul și codul primit.",
          en: "Open the link and enter your PIN and the code you received.",
        },
      },
      {
        id: "b",
        text: {
          ro: "Ignoră mesajul și sună banca la numărul de pe cardul tău.",
          en: "Ignore the message and call the bank using the number on your card.",
        },
      },
      {
        id: "c",
        text: {
          ro: "Răspunde cu codul de 6 cifre ca să te verifice banca.",
          en: "Reply with the 6-digit code so the bank can verify you.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      ro: "Băncile nu cer niciodată PIN-ul sau codul primit prin SMS printr-un link. Mesajul folosește urgența și amenințarea cu suspendarea pentru a te face să acționezi fără să verifici.",
      en: "Banks never ask for your PIN or SMS code through a link. The message uses urgency and the threat of suspension to make you act without checking.",
    },
    indicators: {
      ro: [
        "Amenințare urgentă cu suspendarea contului.",
        "Adresă care imită banca, dar nu este site-ul oficial.",
        "Cere PIN-ul și codul de verificare primit prin SMS.",
      ],
      en: [
        "Urgent threat that the account will be suspended.",
        "Address that imitates the bank but is not the official website.",
        "Requests your PIN and the SMS verification code.",
      ],
    },
    recommendation: {
      ro: "Nu folosi linkul sau datele de contact din mesaj. Deschide aplicația oficială a băncii sau sună la numărul de pe card. Nu împărtăși niciodată PIN-ul sau codul de verificare.",
      en: "Do not use the link or contact details in the message. Open the bank's official app or call the number on your card. Never share your PIN or verification code.",
    },
  },
  {
    id: "delivery-redelivery-fee",
    category: "delivery",
    channel: "email",
    sender: "QuickParcel Delivery",
    senderDetail: "no-reply@quickparcel-delivery.example",
    subject: {
      ro: "Coletul tău este reținut — acțiune necesară",
      en: "Your parcel is on hold — action required",
    },
    message: {
      ro: "Nu am putut livra coletul tău. Plătește taxa de relivrare de 3,99 lei în următoarele 24 de ore la quickparcel-pay.example pentru a evita returnarea expeditorului.",
      en: "We could not deliver your parcel. Pay the 3.99 lei redelivery fee within 24 hours at quickparcel-pay.example to avoid returning it to the sender.",
    },
    question: {
      ro: "Care este răspunsul cel mai sigur?",
      en: "What is the safest response?",
    },
    options: [
      {
        id: "a",
        text: {
          ro: "Plătește taxa prin link; 3,99 lei este o sumă mică.",
          en: "Pay the fee through the link; 3.99 lei is a small amount.",
        },
      },
      {
        id: "b",
        text: {
          ro: "Răspunde cu adresa ta ca să poată relivra coletul.",
          en: "Reply with your home address so they can redeliver the parcel.",
        },
      },
      {
        id: "c",
        text: {
          ro: "Verifică coletul în aplicația sau pe site-ul oficial al curierului, fără linkul din e-mail.",
          en: "Check the parcel in the courier's official app or website without using the email link.",
        },
      },
    ],
    correctOptionId: "c",
    explanation: {
      ro: "O taxă mică și un termen scurt sunt folosite des pentru a reduce atenția. Adresa expeditorului nu aparține curierului, iar linkul duce către o altă pagină. Plata nu ar trebui făcută dintr-un mesaj neașteptat.",
      en: "A small fee and a short deadline are often used to lower your guard. The sender address does not belong to the courier, and the link goes to a different page. Payment should not be made from an unexpected message.",
    },
    indicators: {
      ro: [
        "Termen limită scurt și taxă neașteptată.",
        "Domeniu care imită numele curierului.",
        "Cerere de plată printr-un link din e-mail.",
      ],
      en: [
        "Short deadline and an unexpected fee.",
        "Domain that imitates the courier's name.",
        "Payment request through a link in the email.",
      ],
    },
    recommendation: {
      ro: "Deschide separat aplicația curierului sau site-ul oficial pe care îl cunoști și verifică numărul de urmărire. Nu plăti și nu trimite adresa prin linkul din mesaj.",
      en: "Open the courier's app or the official website you already know and check the tracking number. Do not pay or send your address through the link in the message.",
    },
  },
  {
    id: "prize-voucher-id",
    category: "prize",
    channel: "chat",
    sender: "Rewards Team",
    senderDetail: "@rewards-official",
    message: {
      ro: "Ai fost selectat pentru un voucher de cumpărături de 1.000 lei! Trimite o fotografie a actului de identitate și numărul cardului în următoarele 30 de minute pentru a-l revendica.",
      en: "You have been selected for a 1,000 lei shopping voucher! Send a photo of your ID and your card number within the next 30 minutes to claim it.",
    },
    question: {
      ro: "Care este răspunsul cel mai sigur?",
      en: "What is the safest response?",
    },
    options: [
      {
        id: "a",
        text: {
          ro: "Ignoră mesajul și verifică promoția doar prin canalul oficial al magazinului.",
          en: "Ignore the message and check the promotion only through the retailer's official channel.",
        },
      },
      {
        id: "b",
        text: {
          ro: "Trimite actul de identitate și numărul cardului în 30 de minute.",
          en: "Send your ID and card number within 30 minutes.",
        },
      },
      {
        id: "c",
        text: {
          ro: "Trimite mesajul prietenilor ca să poată revendica și ei voucherul.",
          en: "Forward the message to friends so they can claim the voucher too.",
        },
      },
    ],
    correctOptionId: "a",
    explanation: {
      ro: "Un premiu neașteptat și un termen foarte scurt sunt semne clasice de înșelăciune. Un magazin real nu cere fotografia actului de identitate și numărul cardului printr-un mesaj.",
      en: "An unexpected prize and a very short deadline are classic scam signs. A real retailer does not ask for a photo of your ID and your card number in a message.",
    },
    indicators: {
      ro: [
        "Premiu neașteptat, fără o înscriere cunoscută.",
        "Termen artificial de 30 de minute.",
        "Cere act de identitate și datele cardului.",
      ],
      en: [
        "Unexpected prize with no known entry.",
        "Artificial 30-minute deadline.",
        "Requests an ID document and card details.",
      ],
    },
    recommendation: {
      ro: "Nu trimite documente sau date bancare. Verifică promoția pe site-ul sau în aplicația oficială a magazinului și folosește doar canalele de contact cunoscute.",
      en: "Do not send documents or banking details. Check the promotion on the retailer's official website or app and use only known contact channels.",
    },
  },
  {
    id: "impersonation-it-helpdesk",
    category: "impersonation",
    channel: "email",
    sender: "IT Helpdesk",
    senderDetail: "it-support@company-helpdesk.example",
    subject: {
      ro: "Actualizarea conturilor — păstrează-ți căsuța activă",
      en: "Account update — keep your mailbox active",
    },
    message: {
      ro: "Astăzi actualizăm conturile companiei. Răspunde la acest e-mail cu numele de utilizator și parola actuală pentru a-ți menține căsuța activă.",
      en: "We are updating company accounts today. Reply to this email with your username and current password to keep your mailbox active.",
    },
    question: {
      ro: "Care este răspunsul cel mai sigur?",
      en: "What is the safest response?",
    },
    options: [
      {
        id: "a",
        text: {
          ro: "Răspunde cu numele de utilizator și parola actuală.",
          en: "Reply with your username and current password.",
        },
      },
      {
        id: "b",
        text: {
          ro: "Raportează mesajul și confirmă cu IT prin datele de contact pe care le cunoști deja.",
          en: "Report the message and confirm with IT using contact details you already know.",
        },
      },
      {
        id: "c",
        text: {
          ro: "Ai încredere pentru că numele afișat este „IT Helpdesk”.",
          en: "Trust it because the display name says “IT Helpdesk”.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      ro: "Numele afișat al expeditorului poate fi imitat ușor. IT nu are nevoie de parola ta prin e-mail, iar adresa expeditorului nu aparține companiei. Cere confirmarea prin canalul intern oficial.",
      en: "A sender's display name is easy to imitate. IT does not need your password by email, and the sender address does not belong to the company. Confirm through the official internal channel.",
    },
    indicators: {
      ro: [
        "Expeditor care imită un serviciu intern cunoscut.",
        "Cere parola prin e-mail.",
        "Nume afișat convingător, dar adresă externă.",
      ],
      en: [
        "Sender imitating a known internal service.",
        "Requests your password by email.",
        "Convincing display name but an external address.",
      ],
    },
    recommendation: {
      ro: "Nu răspunde cu parole. Raportează mesajul și contactează IT prin directorul intern sau un număr cunoscut. Nimeni nu ar trebui să îți ceară parola prin e-mail.",
      en: "Do not reply with passwords. Report the message and contact IT through the internal directory or a known number. No one should ask for your password by email.",
    },
  },
];
