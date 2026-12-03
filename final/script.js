let level = 1;
let streak = 0;
let phoneNumber = "";
let foldUsed = false;
let digitsToEnter = 0;
let stage = 0;

let deck = [];
let playerHand = [];
let opponentHand = [];
let communityCards = [];

let suits = ["♠", "♥", "♦", "♣"];
let ranks = ["2", "3", "4", "5", "6", "7", "8",
             "9", "10", "J", "Q", "K", "A"];

let dealButton = document.getElementById("deal");
let foldButton = document.getElementById("fold");
let playButton = document.getElementById("play");
let saveButton = document.getElementById("save-digit");
let submitButton = document.getElementById("submit");

let digitInput = document.getElementById("digit");
let digitEntry = document.getElementById("digit-entry");
let message = document.getElementById("message");

function createDeck() {
    deck = [];

    for (let suit of suits) {
        for (let i = 0; i < ranks.length; i++) {
            deck.push({
                rank: ranks[i],
                suit: suit,
                value: i + 2
            });
        }
    }
}

function drawCard() {
    let index = Math.floor(Math.random() * deck.length);
    let card = deck[index];

    deck.splice(index, 1);

    return card;
}

function dealCards() {
    createDeck();

    playerHand = [drawCard(), drawCard()];
    opponentHand = [drawCard(), drawCard()];
    communityCards = [];

    stage = 0;

    displayCards(false);
    opponentClue();
    updateStats();

    message.textContent = "Play or Fold?";

    dealButton.disabled = true;
    foldButton.disabled = foldUsed;
    playButton.disabled = false;
}

function createCard(card) {
    let color = "";

    if (card.suit === "♥" || card.suit === "♦") {
        color = "red";
    }

    return `
        <div class="card ${color}">
            <span>${card.rank}</span>
            <span>${card.suit}</span>
        </div>
    `;
}

function displayCards(revealOpponent) {
    let player = document.getElementById("player-cards");
    let opponent = document.getElementById("opponent-cards");
    let community = document.getElementById("community-cards");

    player.innerHTML = "";
    opponent.innerHTML = "";
    community.innerHTML = "";

    for (let card of playerHand) {
        player.innerHTML += createCard(card);
    }

    for (let card of opponentHand) {
        if (revealOpponent) {
            opponent.innerHTML += createCard(card);
        } else {
            opponent.innerHTML +=
                '<div class="card hidden-card">?</div>';
        }
    }

    for (let card of communityCards) {
        community.innerHTML += createCard(card);
    }
}

function opponentClue() {
    let clue = document.getElementById("opponent-clue");

    let strongHand =
        opponentHand[0].value === opponentHand[1].value ||
        opponentHand[0].value + opponentHand[1].value >= 22;

    let honesty = Math.max(0.5, 1 - (level - 1) * 0.07);

    if (Math.random() > honesty) {
        strongHand = !strongHand;
    }

    if (strongHand) {
        clue.textContent = '"I have a pretty good hand."';
    } else {
        clue.textContent = '"I don\'t like my cards..."';
    }
}

function fold() {
    if (foldUsed || stage !== 0) {
        return;
    }

    foldUsed = true;
    streak = 0;

    dealCards();

    message.textContent =
        "You already folded once.";

    updateStats();
}

 function play() {
    stage = 1;

    for (let i = 0; i < 5; i++) {
        communityCards.push(drawCard());
    }

    foldButton.disabled = true;
    playButton.disabled = true;

    showdown();
}

function nextStage() {
    if (stage === 1) {
        communityCards.push(drawCard());
        stage = 2;

        message.textContent = "";

    } else if (stage === 2) {
        communityCards.push(drawCard());
        stage = 3;

        message.textContent =
            "The river has been revealed. Ready for the showdown?";

    } else if (stage === 3) {
        stage = 4;
        showdown();
        return;
    }

    displayCards(false);
}

function evaluateHand(cards) {
    let values = [];

    for (let card of cards) {
        values.push(card.value);
    }

    values.sort(function(a, b) {
        return b - a;
    });

    let flush = true;

    for (let card of cards) {
        if (card.suit !== cards[0].suit) {
            flush = false;
        }
    }

    let straight = true;
    let straightHigh = values[0];

    for (let i = 0; i < values.length - 1; i++) {
        if (values[i] - values[i + 1] !== 1) {
            straight = false;
        }
    }

    if (values.join(",") === "14,5,4,3,2") {
        straight = true;
        straightHigh = 5;
    }

    let counts = {};

    for (let value of values) {
        if (counts[value]) {
            counts[value]++;
        } else {
            counts[value] = 1;
        }
    }

    let four = [];
    let three = [];
    let pairs = [];
    let singles = [];

    for (let value in counts) {
        let number = Number(value);

        if (counts[value] === 4) {
            four.push(number);
        } else if (counts[value] === 3) {
            three.push(number);
        } else if (counts[value] === 2) {
            pairs.push(number);
        } else {
            singles.push(number);
        }
    }

    pairs.sort(function(a, b) {
        return b - a;
    });

    singles.sort(function(a, b) {
        return b - a;
    });

    if (straight && flush) {
        return [8, straightHigh];
    }

    if (four.length === 1) {
        return [7, four[0], singles[0]];
    }

    if (three.length === 1 && pairs.length === 1) {
        return [6, three[0], pairs[0]];
    }

    if (flush) {
        return [5].concat(values);
    }

    if (straight) {
        return [4, straightHigh];
    }

    if (three.length === 1) {
        return [3, three[0]].concat(singles);
    }

    if (pairs.length === 2) {
        return [2, pairs[0], pairs[1], singles[0]];
    }

    if (pairs.length === 1) {
        return [1, pairs[0]].concat(singles);
    }

    return [0].concat(values);
}

function compareHands(hand1, hand2) {
    for (let i = 0; i < hand1.length; i++) {
        if (hand1[i] > hand2[i]) {
            return 1;
        }

        if (hand1[i] < hand2[i]) {
            return -1;
        }
    }

    return 0;
}

function bestHand(cards) {
    let best = [-1];

    for (let a = 0; a < cards.length - 4; a++) {
        for (let b = a + 1; b < cards.length - 3; b++) {
            for (let c = b + 1; c < cards.length - 2; c++) {
                for (let d = c + 1; d < cards.length - 1; d++) {
                    for (let e = d + 1; e < cards.length; e++) {

                        let combination = [
                            cards[a],
                            cards[b],
                            cards[c],
                            cards[d],
                            cards[e]
                        ];

                        let score = evaluateHand(combination);

                        if (compareHands(score, best) === 1) {
                            best = score;
                        }
                    }
                }
            }
        }
    }

    return best;
}

function handName(score) {
    let names = [
        "High Card",
        "One Pair",
        "Two Pair",
        "Three of a Kind",
        "Straight",
        "Flush",
        "Full House",
        "Four of a Kind",
        "Straight Flush"
    ];

    if (score[0] === 8 && score[1] === 14) {
        return "Royal Flush";
    }

    return names[score[0]];
}

function showdown() {
    displayCards(true);

    let playerCards = playerHand.concat(communityCards);
    let opponentCards = opponentHand.concat(communityCards);

    let playerScore = bestHand(playerCards);
    let opponentScore = bestHand(opponentCards);

    let result = compareHands(playerScore, opponentScore);

    let resultText =
        "You: " + handName(playerScore) +
        " | Opponent: " + handName(opponentScore);

    if (result === 1) {
        winRound(resultText);
    } else if (result === -1) {
        loseRound(resultText);
    } else {
        message.textContent =
            resultText + ". Tie! Replay this level.";

        dealButton.disabled = false;
    }
}

function winRound(resultText) {
    if (!foldUsed) {
        streak++;
    } else {
        streak = 0;
    }

    digitsToEnter = 1;

    if (streak > 0 && streak % 3 === 0) {
        digitsToEnter = 2;
    }

    digitsToEnter = Math.min(
        digitsToEnter,
        10 - phoneNumber.length
    );

    message.textContent =
        resultText + ". You won! Enter " +
        digitsToEnter + " number(s).";

    digitEntry.hidden = false;
    digitInput.value = "";
    digitInput.focus();

    updateStats();
}

function loseRound(resultText) {
    level = 1;
    streak = 0;
    phoneNumber = "";
    foldUsed = false;
    digitsToEnter = 0;

    digitEntry.hidden = true;
    submitButton.disabled = true;

    message.textContent =
        resultText +
        ". You lost! Your entire phone number has been erased.";

    dealButton.disabled = false;

    updateStats();
    updatePhoneNumber();
}

function saveDigit() {
    let digit = digitInput.value;

    if (digitsToEnter <= 0) {
        return;
    }

    if (!/^[0-9]$/.test(digit)) {
        message.textContent = "Please enter only one number.";
        return;
    }

    phoneNumber += digit;
    digitsToEnter--;

    digitInput.value = "";

    updatePhoneNumber();

    if (phoneNumber.length === 10) {
        digitEntry.hidden = true;
        submitButton.disabled = false;

        message.textContent =
            "Congratsss! You can finally submit your phone number.";

        return;
    }

    if (digitsToEnter === 0) {
        digitEntry.hidden = true;

        level++;
        foldUsed = false;

        dealButton.disabled = false;

        message.textContent =
            "Number saved!";

        updateStats();
    } else {
        message.textContent = "Enter your bonus number!";
        digitInput.focus();
    }
}

function updatePhoneNumber() {
    let number = phoneNumber.padEnd(10, "_");

    let formatted =
        "(" + number.slice(0, 3) + ") " +
        number.slice(3, 6) + "-" +
        number.slice(6, 10);

    document.getElementById("phone-number").textContent =
        formatted;
}

function updateStats() {
    document.getElementById("level").textContent = level;
    document.getElementById("streak").textContent = streak;

    if (foldUsed) {
        document.getElementById("folds").textContent = 0;
    } else {
        document.getElementById("folds").textContent = 1;
    }
}

function submitPhone() {
    if (phoneNumber.length === 10) {
        message.textContent =
            "Phone number submitted! Thanks for playing.";

        submitButton.disabled = true;
    }
}

dealButton.addEventListener("click", dealCards);
foldButton.addEventListener("click", fold);
playButton.addEventListener("click", play);
saveButton.addEventListener("click", saveDigit);
submitButton.addEventListener("click", submitPhone);

digitInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        saveDigit();
    }
});

updateStats();
updatePhoneNumber();
