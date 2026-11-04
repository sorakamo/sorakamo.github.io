
const newQuoteButton = document.querySelector("#js-new-quote");
const answerButton = document.querySelector("#js-tweet");

const endpoint = "https://trivia.cyberwisp.com/getrandomchristmasquestion";

let currentAnswer = "";

newQuoteButton.addEventListener("click", getQuote);

answerButton.addEventListener("click", function() {
    document.querySelector("#js-answer-text").textContent = currentAnswer;
});

function getQuote() {
    console.log("Button clicked!");

    fetch(endpoint)
        .then(function(response) {
            if (!response.ok) {
                throw new Error("Error fetching trivia");
            }
            return response.json();
        })
        .then(function(data) {
            console.log(data);

            displayQuote(data.question);
            currentAnswer = data.answer;

            document.querySelector("#js-answer-text").textContent = "";
        })
        .catch(function(error) {
            console.log(error);
            alert("Error getting trivia!");
        });
}

function displayQuote(quote) {
    document.querySelector("#js-quote-text").textContent = quote;
}

getQuote();
