import type { LocalizedText } from "../../types";

export type ScamCategory = "banking" | "parcel" | "prize" | "family";

export interface ScamOption {
  id: string;
  text: LocalizedText;
}

export interface ScamScenario {
  id: string;
  category: ScamCategory;
  situation: LocalizedText;
  question: LocalizedText;
  options: ScamOption[];
  correctOptionId: string;
  explanation: LocalizedText;
  advice: LocalizedText;
}

/** All people, organizations and situations here are fictional. */
export const SCAM_SCENARIOS: ScamScenario[] = [
  {
    id: "bank-blocked-account",
    category: "banking",
    situation: {
      en: "A message says: “URGENT: Your bank account will be blocked today. Verify your account now through the link in this message.”",
      ro: "Un mesaj spune: „URGENT: Contul tău bancar va fi blocat astăzi. Verifică-ți contul acum prin linkul din acest mesaj.”",
    },
    question: {
      en: "What is the safest thing to do?",
      ro: "Care este cel mai sigur lucru de făcut?",
    },
    options: [
      {
        id: "a",
        text: {
          en: "Open the link and enter your password.",
          ro: "Deschide linkul și introdu parola.",
        },
      },
      {
        id: "b",
        text: {
          en: "Call your bank using the phone number on your card or official website.",
          ro: "Sună banca folosind numărul de pe card sau site-ul oficial.",
        },
      },
      {
        id: "c",
        text: {
          en: "Reply with your account number.",
          ro: "Răspunde cu numărul contului.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      en: "Banks do not ask you to confirm your password through a link. Urgent threats are used to make people act without thinking.",
      ro: "Băncile nu îți cer să confirmi parola printr-un link. Amenințările urgente sunt folosite ca să acționezi fără să gândești.",
    },
    advice: {
      en: "Do not use contact details from the message. Use a phone number or website you already know.",
      ro: "Nu folosi datele de contact din mesaj. Folosește un număr de telefon sau un site pe care îl știi deja.",
    },
  },
  {
    id: "bank-verification-code",
    category: "banking",
    situation: {
      en: "Someone calls and says they are from your bank. They ask for the 6-digit code that was just sent to your phone.",
      ro: "Cineva sună și spune că este de la bancă. Îți cere codul de 6 cifre care tocmai a fost trimis pe telefon.",
    },
    question: {
      en: "What should you do?",
      ro: "Ce ar trebui să faci?",
    },
    options: [
      {
        id: "a",
        text: {
          en: "Read the code to them.",
          ro: "Citește-le codul.",
        },
      },
      {
        id: "b",
        text: {
          en: "Hang up and call your bank's official number.",
          ro: "Închide și sună la numărul oficial al băncii.",
        },
      },
      {
        id: "c",
        text: {
          en: "Send the code by text message.",
          ro: "Trimite codul printr-un mesaj text.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      en: "The verification code is for you. A real bank employee will not ask you to share it.",
      ro: "Codul de verificare este pentru tine. Un angajat real al băncii nu îți va cere să îl împărtășești.",
    },
    advice: {
      en: "Never share a code with anyone who contacts you. Call the bank yourself using a saved number.",
      ro: "Nu împărtăși niciodată un cod cu cineva care te contactează. Sună tu banca folosind un număr salvat.",
    },
  },
  {
    id: "bank-fake-employee",
    category: "banking",
    situation: {
      en: "An email from “Secure Bank Support” asks you to confirm your password and card details to avoid a block.",
      ro: "Un e-mail de la „Secure Bank Support” îți cere să confirmi parola și datele cardului pentru a evita blocarea.",
    },
    question: {
      en: "What is the safest response?",
      ro: "Care este răspunsul cel mai sigur?",
    },
    options: [
      {
        id: "a",
        text: {
          en: "Reply with your password and card details.",
          ro: "Răspunde cu parola și datele cardului.",
        },
      },
      {
        id: "b",
        text: {
          en: "Click the link in the email.",
          ro: "Deschide linkul din e-mail.",
        },
      },
      {
        id: "c",
        text: {
          en: "Do not reply. Contact your bank through its official channel.",
          ro: "Nu răspunde. Contactează banca prin canalul oficial.",
        },
      },
    ],
    correctOptionId: "c",
    explanation: {
      en: "A real bank does not ask for a password or full card details by email.",
      ro: "O bancă reală nu cere parola sau datele complete ale cardului prin e-mail.",
    },
    advice: {
      en: "Delete the message. If you are worried, call the bank using a number you already know.",
      ro: "Șterge mesajul. Dacă ești îngrijorat, sună banca folosind un număr pe care îl știi deja.",
    },
  },
  {
    id: "parcel-delivery-fee",
    category: "parcel",
    situation: {
      en: "A text message says your parcel is waiting. It asks for a 3 lei delivery fee through a link.",
      ro: "Un mesaj text spune că îți așteaptă coletul. Cere o taxă de livrare de 3 lei printr-un link.",
    },
    question: {
      en: "What should you do?",
      ro: "Ce ar trebui să faci?",
    },
    options: [
      {
        id: "a",
        text: {
          en: "Pay the small fee quickly.",
          ro: "Plătește repede taxa mică.",
        },
      },
      {
        id: "b",
        text: {
          en: "Check the courier's official app or website using a contact you know.",
          ro: "Verifică aplicația sau site-ul oficial al curierului folosind un contact pe care îl știi.",
        },
      },
      {
        id: "c",
        text: {
          en: "Send your card details in a reply.",
          ro: "Trimite datele cardului într-un răspuns.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      en: "Scammers use small fees to collect card details. A real courier has an official tracking page.",
      ro: "Escrocii folosesc taxe mici pentru a obține datele cardului. Un curier real are o pagină oficială de urmărire.",
    },
    advice: {
      en: "Do not use the link in the message. Check the delivery only through the courier's official app or website.",
      ro: "Nu folosi linkul din mesaj. Verifică livrarea doar prin aplicația sau site-ul oficial al curierului.",
    },
  },
  {
    id: "parcel-tracking-link",
    category: "parcel",
    situation: {
      en: "An email says your package cannot be delivered. It includes a tracking link from an address you do not recognize.",
      ro: "Un e-mail spune că pachetul tău nu poate fi livrat. Include un link de urmărire de la o adresă pe care nu o recunoști.",
    },
    question: {
      en: "What is the safest choice?",
      ro: "Care este alegerea cea mai sigură?",
    },
    options: [
      {
        id: "a",
        text: {
          en: "Open the tracking link.",
          ro: "Deschide linkul de urmărire.",
        },
      },
      {
        id: "b",
        text: {
          en: "Go to the courier's official website yourself and enter the tracking number.",
          ro: "Intră tu pe site-ul oficial al curierului și introdu numărul de urmărire.",
        },
      },
      {
        id: "c",
        text: {
          en: "Forward the email to a friend to open it.",
          ro: "Trimite e-mailul unui prieten ca să îl deschidă.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      en: "Unknown links can lead to fake pages that ask for personal information.",
      ro: "Linkurile necunoscute pot duce la pagini false care cer informații personale.",
    },
    advice: {
      en: "Open the courier's website yourself. Do not follow links from unexpected messages.",
      ro: "Deschide tu site-ul curierului. Nu urma linkuri din mesaje neașteptate.",
    },
  },
  {
    id: "parcel-unexpected",
    category: "parcel",
    situation: {
      en: "You did not order anything, but a message says a parcel is waiting and asks you to call a phone number.",
      ro: "Nu ai comandat nimic, dar un mesaj spune că un colet așteaptă și îți cere să suni la un număr.",
    },
    question: {
      en: "What should you do?",
      ro: "Ce ar trebui să faci?",
    },
    options: [
      {
        id: "a",
        text: {
          en: "Call the number and give your address.",
          ro: "Sună la număr și dă adresa ta.",
        },
      },
      {
        id: "b",
        text: {
          en: "Ignore the message, or check with the courier and family using known contacts.",
          ro: "Ignoră mesajul sau verifică cu curierul și familia folosind contacte cunoscute.",
        },
      },
      {
        id: "c",
        text: {
          en: "Pay the delivery fee immediately.",
          ro: "Plătește imediat taxa de livrare.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      en: "An unexpected parcel is a common excuse to get your details or money.",
      ro: "Un colet neașteptat este o scuză frecventă pentru a obține datele sau banii tăi.",
    },
    advice: {
      en: "Do not call the number in the message. Ask family if they sent something and use the courier's official contact.",
      ro: "Nu suna la numărul din mesaj. Întreabă familia dacă a trimis ceva și folosește contactul oficial al curierului.",
    },
  },
  {
    id: "prize-lottery",
    category: "prize",
    situation: {
      en: "A message says you won a lottery you never entered. It asks you to claim your prize now.",
      ro: "Un mesaj spune că ai câștigat o loterie la care nu ai participat. Îți cere să revendici premiul acum.",
    },
    question: {
      en: "What is the safest response?",
      ro: "Care este răspunsul cel mai sigur?",
    },
    options: [
      {
        id: "a",
        text: {
          en: "Click the link and enter your details.",
          ro: "Deschide linkul și introdu datele tale.",
        },
      },
      {
        id: "b",
        text: {
          en: "Ignore the message and do not reply.",
          ro: "Ignoră mesajul și nu răspunde.",
        },
      },
      {
        id: "c",
        text: {
          en: "Send your bank details to collect the prize.",
          ro: "Trimite datele bancare pentru a primi premiul.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      en: "You cannot win a lottery you did not enter. These messages try to get money or personal information.",
      ro: "Nu poți câștiga o loterie la care nu ai participat. Aceste mesaje încearcă să obțină bani sau date personale.",
    },
    advice: {
      en: "Do not reply or click. Delete the message.",
      ro: "Nu răspunde și nu face clic. Șterge mesajul.",
    },
  },
  {
    id: "prize-upfront-fee",
    category: "prize",
    situation: {
      en: "You are told you won a prize, but you must pay a 50 lei processing fee before it can be delivered.",
      ro: "Ți se spune că ai câștigat un premiu, dar trebuie să plătești o taxă de procesare de 50 lei înainte de livrare.",
    },
    question: {
      en: "What should you do?",
      ro: "Ce ar trebui să faci?",
    },
    options: [
      {
        id: "a",
        text: {
          en: "Pay the fee so you do not lose the prize.",
          ro: "Plătește taxa ca să nu pierzi premiul.",
        },
      },
      {
        id: "b",
        text: {
          en: "Do not pay. Genuine prizes do not require an upfront fee.",
          ro: "Nu plăti. Premii reale nu cer o taxă în avans.",
        },
      },
      {
        id: "c",
        text: {
          en: "Ask a friend to pay the fee for you.",
          ro: "Roagă un prieten să plătească taxa pentru tine.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      en: "An upfront fee is a common sign of a prize scam.",
      ro: "O taxă plătită în avans este un semn frecvent de înșelăciune cu premii.",
    },
    advice: {
      en: "Do not send money. Ignore the message and tell someone you trust.",
      ro: "Nu trimite bani. Ignoră mesajul și spune-i cuiva în care ai încredere.",
    },
  },
  {
    id: "prize-card-details",
    category: "prize",
    situation: {
      en: "A giveaway says you must send your card number to receive the reward.",
      ro: "O tombolă spune că trebuie să trimiți numărul cardului pentru a primi recompensa.",
    },
    question: {
      en: "What is the safest choice?",
      ro: "Care este alegerea cea mai sigură?",
    },
    options: [
      {
        id: "a",
        text: {
          en: "Send your card number.",
          ro: "Trimite numărul cardului.",
        },
      },
      {
        id: "b",
        text: {
          en: "Send a photo of your card.",
          ro: "Trimite o fotografie a cardului.",
        },
      },
      {
        id: "c",
        text: {
          en: "Do not share card details. Check the giveaway through an official source.",
          ro: "Nu împărtăși datele cardului. Verifică tombola printr-o sursă oficială.",
        },
      },
    ],
    correctOptionId: "c",
    explanation: {
      en: "Card details can be used to take money. A real giveaway does not need them to announce a winner.",
      ro: "Datele cardului pot fi folosite pentru a lua bani. O tombolă reală nu are nevoie de ele pentru a anunța un câștigător.",
    },
    advice: {
      en: "Never send card details by message. Verify the organization through its official website.",
      ro: "Nu trimite niciodată datele cardului prin mesaj. Verifică organizația pe site-ul oficial.",
    },
  },
  {
    id: "family-new-number",
    category: "family",
    situation: {
      en: "A message from an unknown number says it is your grandchild, using a new phone, and asks for urgent money.",
      ro: "Un mesaj de la un număr necunoscut spune că este nepotul tău, cu un telefon nou, și cere bani urgent.",
    },
    question: {
      en: "What should you do?",
      ro: "Ce ar trebui să faci?",
    },
    options: [
      {
        id: "a",
        text: {
          en: "Send the money immediately.",
          ro: "Trimite banii imediat.",
        },
      },
      {
        id: "b",
        text: {
          en: "Call your grandchild using the number you already have saved.",
          ro: "Sună-l pe nepotul tău folosind numărul pe care îl ai deja salvat.",
        },
      },
      {
        id: "c",
        text: {
          en: "Reply with your bank account details.",
          ro: "Răspunde cu datele contului bancar.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      en: "Scammers sometimes pretend to be a relative and use a new number as an excuse.",
      ro: "Escrocii se prefac uneori că sunt o rudă și folosesc un număr nou ca scuză.",
    },
    advice: {
      en: "Check with the person using a number you already know. Never send money based only on a new message.",
      ro: "Verifică persoana folosind un număr pe care îl știi deja. Nu trimite bani doar pe baza unui mesaj nou.",
    },
  },
  {
    id: "family-secret",
    category: "family",
    situation: {
      en: "Someone claiming to be your nephew asks for money and says not to tell anyone in the family.",
      ro: "Cineva care spune că este nepotul tău cere bani și îți spune să nu spui nimănui din familie.",
    },
    question: {
      en: "What is the safest response?",
      ro: "Care este răspunsul cel mai sigur?",
    },
    options: [
      {
        id: "a",
        text: {
          en: "Keep it secret and send the money.",
          ro: "Păstrează secretul și trimite banii.",
        },
      },
      {
        id: "b",
        text: {
          en: "Talk to another family member and verify the request.",
          ro: "Vorbește cu alt membru al familiei și verifică cererea.",
        },
      },
      {
        id: "c",
        text: {
          en: "Send half the money now.",
          ro: "Trimite jumătate din bani acum.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      en: "A request for secrecy is a warning sign. Real family members do not need you to hide a money problem from everyone.",
      ro: "Cererea de secret este un semn de avertizare. Membrii reali ai familiei nu au nevoie să ascunzi o problemă de bani de toți.",
    },
    advice: {
      en: "Talk to someone you trust before sending money. Verify the request through a known contact.",
      ro: "Vorbește cu cineva în care ai încredere înainte să trimiți bani. Verifică cererea printr-un contact cunoscut.",
    },
  },
  {
    id: "family-urgent-relative",
    category: "family",
    situation: {
      en: "A message says a relative is in trouble and needs money right now. It gives an account number.",
      ro: "Un mesaj spune că o rudă are probleme și are nevoie de bani chiar acum. Oferă un număr de cont.",
    },
    question: {
      en: "What should you do?",
      ro: "Ce ar trebui să faci?",
    },
    options: [
      {
        id: "a",
        text: {
          en: "Transfer the money to the account in the message.",
          ro: "Transferă banii în contul din mesaj.",
        },
      },
      {
        id: "b",
        text: {
          en: "Stay calm. Call the relative or a trusted family member using a known number.",
          ro: "Păstrează calma. Sună ruda sau un membru de încredere al familiei folosind un număr cunoscut.",
        },
      },
      {
        id: "c",
        text: {
          en: "Reply with personal details to confirm who you are.",
          ro: "Răspunde cu date personale pentru a confirma cine ești.",
        },
      },
    ],
    correctOptionId: "b",
    explanation: {
      en: "Urgency is used to stop you checking the story.",
      ro: "Urgența este folosită ca să nu verifici povestea.",
    },
    advice: {
      en: "Do not transfer money from an unexpected message. Confirm the situation with a known contact first.",
      ro: "Nu transfera bani pe baza unui mesaj neașteptat. Confirmă situația mai întâi cu un contact cunoscut.",
    },
  },
];

export const SCENARIO_CATEGORIES: ScamCategory[] = [
  "banking",
  "parcel",
  "prize",
  "family",
];
