
let level = 1;
let streak = 0;
let phoneNumber = "";
let chips = 100;
let opponentChips = 100;
let pot = 0;
let toCall = 0;
let raised = false;
let active = false;
let opponentAction = "";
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
let checkButton = document.getElementById("check");
let betButton = document.getElementById("bet");
let callButton = document.getElementById("call");
let raiseButton = document.getElementById("raise");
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

function dealCards() {
    if (active || digitsToEnter > 0 || phoneNumber.length === 10) {
        return;
    }

    if (opponentChips < 5) {
        opponentChips = 100;
    }

    let ante = Math.min(5, chips, opponentChips);

    chips -= ante;
    opponentChips -= ante;
    pot = ante * 2;

    createDeck();

    playerHand = [drawCard(), drawCard()];
    opponentHand = [drawCard(), drawCard()];
    communityCards = [];

    stage = 0;
    active = true;

    displayCards(false);
    startBetting();
}

function opponentStrength() {
    if (stage === 0) {
        let a = opponentHand[0];
        let b = opponentHand[1];

        if (a.value === b.value || a.value + b.value >= 24) {
            return 2;
        }

        if (a.value + b.value >= 18 || a.suit === b.suit) {
            return 1;
        }

        return 0;
    }

    let score = bestHand(opponentHand.concat(communityCards));

    if (score[0] >= 2) {
        return 2;
    }

    if (score[0] === 1) {
        return 1;
    }

    return 0;
}

function opponentBehavior() {

    if (level <= 2) {
        return [0.05, 0];

    } else if (level <= 4) {
        return [0.20, 0.10];

    } else if (level <= 6) {
        return [0.35, 0.20];

    } else if (level <= 8) {
        return [0.45, 0.30];

    } else {
        return [0.60, 0.35];
    }
}

function opponentClue() {
    let clue = document.getElementById("opponent-clue");

    if (level <= 2) {
        clue.textContent = "Low Confidence";

    } else if (level <= 4) {
        clue.textContent = "Medium Confidence";

    } else if (level <= 6) {
        clue.textContent = "High Confidence";

    } else if (level <= 8) {
        clue.textContent = "Very High Confidence";

    } else {
        clue.textContent = "Extreme Confidence";
    }
}

function startBetting() {
    toCall = 0;
    raised = false;

    opponentClue();

    if (chips === 0 || opponentChips === 0) {
        while (communityCards.length < 5) {
            communityCards.push(drawCard());
        }

        showdown();
        return;
    }

    let strength = opponentStrength();
    let behavior = opponentBehavior();

    let chance = [
        behavior[0],
        0.35 + behavior[1],
        0.65 + behavior[1]
    ][strength];

    if (level >= 9) {
        chance = Math.random();
    }

    if (Math.random() < chance) {
        toCall = Math.min(10, chips, opponentChips);

        opponentChips -= toCall;
        pot += toCall;

        opponentAction =
            "Opponent bets " + toCall + " chips.";

    } else {
        opponentAction = "Opponent checks.";
    }

    message.textContent =
        opponentAction + " Your turn.";

    updateStats();
    updateButtons();
}

function check() {
    if (!active || toCall !== 0) {
        return;
    }

    nextStage("You check.");
}

function call() {
    if (!active || toCall === 0) {
        return;
    }

    let amount = toCall;

    chips -= amount;
    pot += amount;
    toCall = 0;

    nextStage("You call " + amount + " chips.");
}

function bet() {
    if (!active || toCall !== 0) {
        return;
    }

    let amount = Math.min(10, chips, opponentChips);

    if (amount <= 0) {
        return;
    }

    chips -= amount;
    pot += amount;

    respondToBet(amount, true);
}

function raise() {
    if (!active || raised || toCall === 0) {
        return;
    }

    let extra = Math.min(10, chips - toCall, opponentChips);

    if (extra <= 0) {
        return;
    }

    chips -= toCall + extra;
    pot += toCall + extra;

    toCall = 0;
    raised = true;

    respondToBet(extra, false);
}

function respondToBet(amount, canRaise) {
    let strength = opponentStrength();
    let behavior = opponentBehavior();

    let foldChance = [0.30, 0.12, 0.02][strength];

    foldChance = Math.max(
        0.01,
        foldChance - (level - 1) * 0.025
    );

    let raiseChance =
        [0.10, 0.25, 0.60][strength] + behavior[1];

    raiseChance = Math.min(
        raiseChance,
        1 - foldChance
    );

    if (level >= 9) {
        foldChance = Math.random() * 0.10;
        raiseChance = 0.30 + Math.random() * 0.50;
    }

    let chance = Math.random();

    if (chance < foldChance) {
        winRound("Opponent folds.");
        return;
    }

    opponentChips -= amount;
    pot += amount;

    let extra = Math.min(10, chips, opponentChips);

    if (canRaise && !raised && extra > 0 &&
        chance < foldChance + raiseChance) {

        opponentChips -= extra;
        pot += extra;

        toCall = extra;
        raised = true;

        message.textContent =
            "Opponent raises by " + extra +
            " chips. Call or fold?";

        updateStats();
        updateButtons();

    } else {
        nextStage("Opponent calls " + amount + " chips.");
    }
}

function fold() {
    if (!active) {
        return;
    }

    loseRound("You folded.", true);
}

// Move to the next betting round.
function nextStage(previousAction) {
    if (stage === 3 || chips === 0 || opponentChips === 0) {

        while (communityCards.length < 5) {
            communityCards.push(drawCard());
        }

        showdown();

        message.textContent =
            previousAction + " " + message.textContent;

        return;
    }

    stage++;

    let count = stage === 1 ? 3 : 1;

    for (let i = 0; i < count; i++) {
        communityCards.push(drawCard());
    }

    displayCards(false);
    startBetting();

    message.textContent =
        previousAction + " " + message.textContent;
}

function updateButtons() {
    dealButton.disabled =
        active || digitsToEnter > 0 || phoneNumber.length === 10;

    checkButton.disabled =
        !active || toCall !== 0;

    betButton.disabled =
        !active || toCall !== 0 ||
        chips === 0 || opponentChips === 0;

    callButton.disabled =
        !active || toCall === 0;

    raiseButton.disabled =
        !active || raised || toCall === 0 ||
        chips <= toCall || opponentChips === 0;

    foldButton.disabled = !active;

    if (active && toCall > 0) {
        callButton.textContent = "Call (" + toCall + ")";
    } else {
        callButton.textContent = "Call";
    }

    if (active) {
        betButton.textContent =
            "Bet (" + Math.min(10, chips, opponentChips) + ")";
    } else {
        betButton.textContent = "Bet";
    }

    if (!raiseButton.disabled) {
        let extra = Math.min(10, chips - toCall, opponentChips);

        raiseButton.textContent =
            "Raise (+" + extra + ")";
    } else {
        raiseButton.textContent = "Raise";
    }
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

    let playerScore =
        bestHand(playerHand.concat(communityCards));

    let opponentScore =
        bestHand(opponentHand.concat(communityCards));

    let result = compareHands(playerScore, opponentScore);

    let resultText =
        "You: " + handName(playerScore) +
        " | Opponent: " + handName(opponentScore);

    if (result === 1) {
        winRound(resultText);

    } else if (result === -1) {
        loseRound(resultText);

    } else {
        chips += pot / 2;
        opponentChips += pot / 2;

        finishHand();

        message.textContent =
            resultText + ". Tie! Pot split. Replay this level.";
    }
}

function finishHand() {
    active = false;
    pot = 0;
    toCall = 0;

    opponentClue();

    updateStats();
    updateButtons();
}

function winRound(resultText) {
    chips += pot;
    streak++;

    digitsToEnter = 1;

    if (streak % 2 === 0) {
        digitsToEnter = 2;
    }

    digitsToEnter = Math.min(
        digitsToEnter,
        10 - phoneNumber.length
    );

    finishHand();

    if (digitsToEnter === 2) {
        message.textContent =
            resultText +
            " You won! Two-win streak! Bonus number unlocked!";

    } else {
        message.textContent =
            resultText + " You won! Enter your next number.";
    }

    digitEntry.hidden = false;
    digitInput.value = "";
    digitInput.focus();
}

function resetGame() {
    chips = 100;
    opponentChips = 100;
    level = 1;
    streak = 0;
    phoneNumber = "";
    digitsToEnter = 0;

    digitEntry.hidden = true;
    digitInput.value = "";
    submitButton.disabled = true;
}

function loseRound(resultText, folded = false) {
    opponentChips += pot;
    streak = 0;

    if (chips === 0) {
        resetGame();

        message.textContent =
            resultText +
            " Out of chips! Your entire phone number has been erased. Restarting with 100 chips.";

    } else if (folded) {
        message.textContent =
            "You folded. You lose chips, but you keep your numbers.";

    } else if (level >= 5) {
        resetGame();

        message.textContent =
            resultText +
            ". You lost! Your entire phone number has been erased.";

    } else if (phoneNumber.length > 0) {
        phoneNumber = phoneNumber.slice(0, -1);
        level = phoneNumber.length + 1;

        message.textContent =
            resultText +
            ". You lost! Your last number has been erased.";

    } else {
        message.textContent =
            resultText + ". You lost! Try again.";
    }

    updatePhoneNumber();
    finishHand();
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

    level = Math.min(10, phoneNumber.length + 1);

    opponentClue();
    updateStats();

    if (phoneNumber.length === 10) {
        digitEntry.hidden = true;
        submitButton.disabled = false;

        message.textContent =
            "Congratsss! You can finally submit your phone number.";

        updateButtons();
        return;
    }

    if (digitsToEnter === 0) {
        digitEntry.hidden = true;

        updateButtons();

        message.textContent =
            "Number saved! Deal your next hand.";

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
    document.getElementById("chips").textContent = chips;

    document.getElementById("opponent-chips").textContent =
        opponentChips;

    document.getElementById("pot").textContent = pot;

    let stages = ["Pre-flop", "Flop", "Turn", "River"];

    document.getElementById("stage").textContent =
        active ? stages[stage] : "Waiting for deal";
}

function submitPhone() {
    if (phoneNumber.length === 10) {
        message.textContent =
            "Submitted! Thanks for playing.";

        submitButton.disabled = true;
    }
}

dealButton.addEventListener("click", dealCards);
foldButton.addEventListener("click", fold);
checkButton.addEventListener("click", check);
betButton.addEventListener("click", bet);
callButton.addEventListener("click", call);
raiseButton.addEventListener("click", raise);
saveButton.addEventListener("click", saveDigit);
submitButton.addEventListener("click", submitPhone);

digitInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        saveDigit();
    }
});

updateStats();
updatePhoneNumber();
updateButtons();
opponentClue();
