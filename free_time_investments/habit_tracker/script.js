
const habits = [
    { name: "Drink water", completed: true },
    { name: "Exercise", completed: false },
    { name: "Study JavaScript", completed: true },
    { name: "Sleep 8 hours", completed: true }
];

const habitList = document.getElementById("habit-list");
const progressText = document.getElementById("progress");
const progressFill = document.getElementById("progress-fill");
const habitCount = document.getElementById("habit-count");
const message = document.getElementById("message");
const resetButton = document.getElementById("reset-button");

const saveHabits = () => {
    localStorage.setItem("habits", JSON.stringify(habits));
};

const loadHabits = () => {
    const savedHabits = localStorage.getItem("habits");

    if (savedHabits !== null) {
        const parsedHabits = JSON.parse(savedHabits);

        for (let i = 0; i < habits.length; i++) {
            const savedHabit = parsedHabits.find(
                habit => habit.name === habits[i].name
            );

            if (savedHabit) {
                habits[i].completed = savedHabit.completed;
            }
        }
    }
};

const calculateProgress = (habits) => {
    let completedCount = 0;
    let uncompletedCount = 0;

    for (let i = 0; i < habits.length; i++) {
        if (habits[i].completed === true) {
            completedCount++;
        } else {
            uncompletedCount++;
        }
    }

    const result = habits.length === 0
        ? 0
        : Math.round((completedCount / habits.length) * 100);

    return {
        result,
        completedCount,
        uncompletedCount
    };
};

const renderHabits = () => {
    habitList.innerHTML = "";

    for (let i = 0; i < habits.length; i++) {
        const item = document.createElement("li");
        item.className = "habit-item";

        if (habits[i].completed) {
            item.classList.add("completed");
        }

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.id = `habit-${i}`;
        checkbox.checked = habits[i].completed;

        const label = document.createElement("label");
        label.htmlFor = checkbox.id;
        label.textContent = habits[i].name;

        checkbox.addEventListener("change", () => {
            habits[i].completed = checkbox.checked;

            saveHabits();
            renderHabits();
            updateProgress();
        });

        item.appendChild(checkbox);
        item.appendChild(label);
        habitList.appendChild(item);
    }
};

const updateProgress = () => {
    const progress = calculateProgress(habits);

    progressText.textContent = `${progress.result}%`;
    progressFill.style.width = `${progress.result}%`;

    habitCount.textContent =
        `${progress.completedCount} of ${habits.length} habits completed`;

    message.textContent =
        progress.uncompletedCount === 0
            ? "Amazing! All habits completed!"
            : "";
};

resetButton.addEventListener("click", () => {
    for (let i = 0; i < habits.length; i++) {
        habits[i].completed = false;
    }

    saveHabits();
    renderHabits();
    updateProgress();
});

loadHabits();
renderHabits();
updateProgress();
