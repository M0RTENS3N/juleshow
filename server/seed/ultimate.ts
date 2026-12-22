import type { Question, SavedQuiz } from '../../shared/types';

/** Egne spørgsmål, som bruges i den færdige quiz "Ultimate Jeopardy" */
export const ULTIMATE_QUESTIONS: Question[] = [
  {
    "category": "filmjeopardy",
    "type": "open",
    "difficulty": "medium",
    "subtype": "Filmklip",
    "question": "Hvilken film er klippet fra?",
    "answer": "Klovn The Movie",
    "points": 100,
    "id": "filmjeopardy-umxyyf3z5",
    "media": {
      "kind": "youtube",
      "src": "https://www.youtube.com/watch?v=aBzcpQwRXZo",
      "start": 0,
      "end": 8.8
    }
  },
  {
    "category": "filmjeopardy",
    "type": "open",
    "difficulty": "medium",
    "subtype": "Filmklip",
    "question": "Hvilken film er klippet fra?",
    "answer": "Klassefesten",
    "points": 200,
    "id": "filmjeopardy-umxyz4u78",
    "media": {
      "kind": "youtube",
      "src": "https://www.youtube.com/watch?v=7Evg2zuSsj8",
      "start": 170.3,
      "end": 184
    }
  },
  {
    "category": "filmjeopardy",
    "type": "open",
    "difficulty": "medium",
    "subtype": "Filmklip",
    "question": "Hvilken film er klippet fra?",
    "answer": "Kvinden i buret",
    "points": 300,
    "id": "filmjeopardy-umxyzcu6h",
    "media": {
      "kind": "youtube",
      "src": "https://www.youtube.com/watch?v=jMnRU2ebgxw",
      "start": 0,
      "end": 10
    }
  },
  {
    "category": "filmjeopardy",
    "type": "open",
    "difficulty": "medium",
    "subtype": "Filmklip",
    "question": "Hvilken film er klippet fra?",
    "answer": "Alle For En",
    "points": 400,
    "id": "filmjeopardy-umxyzoey4",
    "media": {
      "kind": "youtube",
      "src": "https://www.youtube.com/watch?v=a4QDYV2B-2g",
      "start": 13,
      "end": 34.9
    }
  },
  {
    "category": "filmjeopardy",
    "type": "open",
    "difficulty": "medium",
    "subtype": "Filmklip",
    "question": "Hvilken film er klippet fra?",
    "answer": "Iron Man",
    "points": 500,
    "id": "filmjeopardy-umxz02lfl",
    "media": {
      "kind": "youtube",
      "src": "https://www.youtube.com/watch?v=sY0QBfULgfA",
      "start": 14.6,
      "end": 35.7
    }
  },
  {
    "category": "gak",
    "type": "open",
    "difficulty": "easy",
    "question": "Hvem ligger nederst i Premier League (22-12-2026)",
    "answer": "Manchester United",
    "subtype": "Sport",
    "points": 100,
    "id": "gak-umxz1hlo9"
  },
  {
    "category": "gak",
    "type": "open",
    "difficulty": "hard",
    "question": "Hvilket hold vandt Super Bowl LX?",
    "answer": "Seattle Seahawks",
    "subtype": "Sport",
    "points": 400,
    "id": "gak-umxz2z1vw"
  },
  {
    "category": "gak",
    "type": "open",
    "difficulty": "hard",
    "question": "Hvilket land vandt Thomas Cup i badminton i 2026?",
    "answer": "Kina",
    "subtype": "Sport",
    "points": 500,
    "id": "gak-umxz325s7"
  },
  {
    "category": "gak",
    "type": "open",
    "difficulty": "medium",
    "question": "Hvilket land spillede Danmark mod, da Christian Eriksen besvimede på banen i juni 2026?",
    "answer": "Ukraine",
    "subtype": "Sport",
    "points": 300,
    "id": "gak-umxz33b5x"
  }
];

/** Den færdige jeopardy-quiz. Lægges ind i alles quiz-liste én gang (se migrateSeed) */
export const ULTIMATE_QUIZ: SavedQuiz = {
  "id": "ultimate-jeopardy",
  "name": "Ultimate Jeopardy",
  "savedAt": 0,
  "keys": [
    "song:jul",
    "song:dansk",
    "song:foer2000",
    "song:10erne",
    "song:2026",
    "song:2020erne",
    "gak:Sport",
    "film:Emojis",
    "film:Filmklip"
  ],
  "cells": [
    [
      {
        "songId": "julpaavesterbro",
        "questionId": null
      },
      {
        "songId": "guldjul",
        "questionId": null
      },
      {
        "songId": "muligvisvej",
        "questionId": null
      },
      {
        "songId": "jesusjosefine",
        "questionId": null
      },
      {
        "songId": "itshardtobeanissemand",
        "questionId": null
      }
    ],
    [
      {
        "songId": "thewayyouare",
        "questionId": null
      },
      {
        "songId": "detderudenfor",
        "questionId": null
      },
      {
        "songId": "parisberlin",
        "questionId": null
      },
      {
        "songId": "fascination",
        "questionId": null
      },
      {
        "songId": "hammedguitaren",
        "questionId": null
      }
    ],
    [
      {
        "songId": "prettyfly",
        "questionId": null
      },
      {
        "songId": "jump",
        "questionId": null
      },
      {
        "songId": "backinblack",
        "questionId": null
      },
      {
        "songId": "september",
        "questionId": null
      },
      {
        "songId": "barbiegirl",
        "questionId": null
      }
    ],
    [
      {
        "songId": "leanon",
        "questionId": null
      },
      {
        "songId": "cheapthrills",
        "questionId": null
      },
      {
        "songId": "firework",
        "questionId": null
      },
      {
        "songId": "wreckingball",
        "questionId": null
      },
      {
        "songId": "wakemeup",
        "questionId": null
      }
    ],
    [
      {
        "songId": "gemtditnummer",
        "questionId": null
      },
      {
        "songId": "whereismyhusband",
        "questionId": null
      },
      {
        "songId": "daidai",
        "questionId": null
      },
      {
        "songId": "livsforladt",
        "questionId": null
      },
      {
        "songId": "flueietspind",
        "questionId": null
      }
    ],
    [
      {
        "songId": "endofbeginning",
        "questionId": null
      },
      {
        "songId": "regn",
        "questionId": null
      },
      {
        "songId": "asitwas",
        "questionId": null
      },
      {
        "songId": "daisies",
        "questionId": null
      },
      {
        "songId": "louisiana",
        "questionId": null
      }
    ],
    [
      {
        "songId": null,
        "questionId": "gak-umxz1hlo9"
      },
      {
        "songId": null,
        "questionId": "gak26-012"
      },
      {
        "songId": null,
        "questionId": "gak-umxz33b5x"
      },
      {
        "songId": null,
        "questionId": "gak-umxz2z1vw"
      },
      {
        "songId": null,
        "questionId": "gak-umxz325s7"
      }
    ],
    [
      {
        "songId": null,
        "questionId": "fjpe-002"
      },
      {
        "songId": null,
        "questionId": "fjpe-012"
      },
      {
        "songId": null,
        "questionId": "fjpe-019"
      },
      {
        "songId": null,
        "questionId": "fjpe-027"
      },
      {
        "songId": null,
        "questionId": "fjpe-038"
      }
    ],
    [
      {
        "songId": null,
        "questionId": "filmjeopardy-umxyyf3z5"
      },
      {
        "songId": null,
        "questionId": "filmjeopardy-umxyz4u78"
      },
      {
        "songId": null,
        "questionId": "filmjeopardy-umxyzcu6h"
      },
      {
        "songId": null,
        "questionId": "filmjeopardy-umxyzoey4"
      },
      {
        "songId": null,
        "questionId": "filmjeopardy-umxz02lfl"
      }
    ]
  ]
};
