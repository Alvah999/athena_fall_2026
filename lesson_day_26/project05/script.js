
"use strict";

// =====================================
// PROJECT 01 — PASSWORD GENERATOR
// =====================================

// DOM ELEMENTS
const passwordEl = document.getElementById("password");
const lengthInput = document.getElementById("length");
const lengthValue = document.getElementById("lengthValue");
const generateBtn = document.getElementById("generateBtn");
const copyBtn = document.getElementById("copyBtn");
const statusEl = document.getElementById("status");

const uppercaseInput = document.getElementById("uppercase");
const numbersInput = document.getElementById("numbers");
const symbolsInput = document.getElementById("symbols");

// CHARACTER SETS
const lowercase = "abcdefghijklmnopqrstuvwxyz";
const uppercase = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const numbers = "0123456789";
const symbols = "!@#$%^&*";

// =====================================
// TODO 1 — LENGTH SLIDER
// =====================================
// Listen for the "input" event.
// Update lengthValue.textContent
// with the slider's current value.

// YOUR CODE HERE



// =====================================
// TODO 2 — RANDOM CHARACTER
// =====================================
// Create a function getRandomChar(chars)
//
// 1. Generate a random index.
// 2. Return the character at that index.
//
// HINT:
// Math.floor()
// Math.random()
// chars.length

function getRandomChar(chars) {

}



// =====================================
// TODO 3 — GENERATE PASSWORD
// =====================================
// Create generatePassword()
//
// 1. Read lengthInput.value.
// 2. Start with lowercase characters.
// 3. Check uppercaseInput.checked.
// 4. Check numbersInput.checked.
// 5. Check symbolsInput.checked.
// 6. Use a loop to build the password.
// 7. Display it in passwordEl.
//
// HINT:
// let characters = lowercase;
// let password = "";
// password += getRandomChar(characters);

function generatePassword() {

}



// =====================================
// TODO 4 — GENERATE BUTTON
// =====================================
// Add a click event listener.
// Call generatePassword().

// YOUR CODE HERE



// =====================================
// TODO 5 — COPY PASSWORD
// =====================================
// 1. Get passwordEl.textContent.
// 2. Copy it to clipboard.
// 3. Display "Copied!" in statusEl.
//
// HINT:
// await navigator.clipboard.writeText(...)
//
// Use try/catch to handle copy failures.
// Clipboard access usually requires HTTPS
// or localhost.

// YOUR CODE HERE



// =====================================
// BOSS CHALLENGE
// =====================================
// Make sure:
// - Uppercase checkbox changes output.
// - Numbers checkbox changes output.
// - Symbols checkbox changes output.
// - Password length is always correct.
// - Password is not empty.
// - Selected character types appear
//   at least once in the password.
