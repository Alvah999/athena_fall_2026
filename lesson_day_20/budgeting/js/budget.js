
let nameInput = document.getElementById("nameInput");
let amountInput = document.getElementById("amountInput");
let addBtn = document.getElementById("addBtn");
let total = document.getElementById("total");
let list = document.getElementById("list");

// 1. ADD ITEM
addBtn.addEventListener("click", function () {
    // Read current input values
    let name = nameInput.value.trim();
    let amount = Number(amountInput.value);

    // Validate inputs
    if (
        name === "" ||
        amountInput.value.trim() === "" ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {
        alert("Please enter a valid name and amount.");
        return;
    }

    // Create list item
    let li = document.createElement("li");

    // Create name span
    let nameSpan = document.createElement("span");
    nameSpan.textContent = name;

    // Create amount span
    let amountSpan = document.createElement("span");
    amountSpan.textContent = amount;
    amountSpan.classList.add("amount");

    // Create Delete button
    let deleteBtn = document.createElement("button");
    deleteBtn.textContent = "Delete";

    // Create Edit button
    let editBtn = document.createElement("button");
    editBtn.textContent = "Edit";

    // Store old values
    let oldName = "";
    let oldAmount = "";

    // 2. EDIT ITEM
    editBtn.addEventListener("click", function () {
        if (!nameSpan.isContentEditable) {
            // Enter edit mode
            oldName = nameSpan.textContent;
            oldAmount = amountSpan.textContent;

            nameSpan.contentEditable = true;
            amountSpan.contentEditable = true;

            nameSpan.focus();
            editBtn.textContent = "Save";
        } else {
            // Read new values
            let newName = nameSpan.textContent.trim();
            let newAmountText = amountSpan.textContent.trim();
            let newAmount = Number(newAmountText);

            // Validate edited values
            if (
                newName === "" ||
                newAmountText === "" ||
                !Number.isFinite(newAmount) ||
                newAmount <= 0
            ) {
                alert("Invalid values. Restoring previous values.");

                nameSpan.textContent = oldName;
                amountSpan.textContent = oldAmount;
            } else {
                // Save edited values
                nameSpan.textContent = newName;
                amountSpan.textContent = newAmount;
            }

            // Exit edit mode
            nameSpan.contentEditable = false;
            amountSpan.contentEditable = false;

            editBtn.textContent = "Edit";

            // Recalculate total
            updateTotal();
        }
    });

    // 3. DELETE ITEM
    deleteBtn.addEventListener("click", function () {
        li.remove();
        updateTotal();
    });

    // 4. ADD ELEMENTS TO THE LIST
    li.appendChild(nameSpan);
    li.appendChild(document.createTextNode(" - "));
    li.appendChild(amountSpan);
    li.appendChild(document.createTextNode(" "));
    li.appendChild(editBtn);
    li.appendChild(deleteBtn);

    list.appendChild(li);

    // 5. CLEAR INPUTS
    nameInput.value = "";
    amountInput.value = "";

    // 6. UPDATE TOTAL
    updateTotal();
});

// 7. CALCULATE TOTAL
function updateTotal() {
    let sum = 0;

    // Find all amount elements
    let amounts = list.querySelectorAll(".amount");

    // Add their values together
    for (let amount of amounts) {
        sum += Number(amount.textContent);
    }

    // Display total with two decimal places
    total.textContent = sum.toFixed(2);
}
