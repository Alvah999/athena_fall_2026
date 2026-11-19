
// =====================================
// API
// =====================================
const API = "https://bikereliability.co.uk/api/v1";

// =====================================
// DOM ELEMENTS
// =====================================

// Garage
const grid = document.getElementById("grid");
const searchInput = document.getElementById("search");
const sortSelect = document.getElementById("sort");
const statusEl = document.getElementById("status");
const loadMoreBtn = document.getElementById("load-more");

// Bike Battle
const bikeOne = document.getElementById("bike-one");
const bikeTwo = document.getElementById("bike-two");
const compareBtn = document.getElementById("compare-btn");
const compareResult = document.getElementById("compare-result");

// Roast Modal
const modal = document.getElementById("modal");
const modalBody = document.getElementById("modal-body");
const modalClose = document.getElementById("modal-close");
const modalOverlay = document.querySelector(".modal-overlay");

// =====================================
// APPLICATION STATE
// =====================================
let allBikes = [];
let visibleCount = 12;
let searchQuery = "";
let sortOrder = "default";

// =====================================
// FUNCTIONS
// =====================================

// TODO 1: Fetch motorcycle brands
async function getBikes() {
    try{
        const response = await fetch(API);

        const bikes = await response.json();
        console.log(bikes);


        
    }catch(error){
        console.log(error);
    }
}

// TODO 2: Display motorcycle cards
function renderBikes(bikes) {
    

}

// TODO 3: Update displayed bikes
function updateBikes() {

}

// TODO 4: Search motorcycles
function searchBikes() {

}

// TODO 5: Sort motorcycles
function sortBikes() {

}

// TODO 6: Load more motorcycles
function loadMore() {

}

// TODO 7: Generate a funny roast
function roastBike(rate) {

}

// TODO 8: Open motorcycle details
function openModal(bike) {

}

// TODO 9: Close modal
function closeModal() {

}

// TODO 10: Compare two motorcycles
function compareBikes() {

}

// =====================================
// START APPLICATION
// =====================================
getBikes();
