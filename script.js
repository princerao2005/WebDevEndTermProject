/**
 * Personal Fitness & Workout Planner
 * Vanilla JS Implementation
 */

// --- State Management ---
const state = {
    exercises: [], // { id, name, muscleGroup, sets, reps, completed, day }
    filter: 'All',
    lastWorkoutDate: null,
    streakCount: 0,
    currentDay: new Date().toLocaleDateString('en-US', { weekday: 'short' }), // Default to today
    completedDays: {}, // { "Mon": true, "Tue": false } - tracks if streak already counted
    weeklyPlan: {
        Mon: 'Rest', Tue: 'Rest', Wed: 'Rest', Thu: 'Rest', Fri: 'Rest', Sat: 'Rest', Sun: 'Rest'
    }
};

// --- Constants ---
const STORAGE_KEY = 'fitness_planner_data';
const STREAK_KEY = 'fitness_planner_streak';
const PLAN_KEY = 'fitness_planner_week';
const COMPLETED_DAYS_KEY = 'fitness_planner_completed_days';

const QUOTES = [
    { text: "Look at you! One step closer to becoming a beast (or at least less like a potato).", type: "funny" },
    { text: "Sweat is just fat crying. Keep making it sob!", type: "motivating" },
    { text: "You did it! Now you can eat that pizza... just kidding. Or am I?", type: "funny" },
    { text: "Pain is weakness leaving the body. Or just pain. Probably just pain.", type: "funny" },
    { text: "Don't stop when you're tired. Stop when you're done.", type: "motivating" },
    { text: "Your legs are not giving out. Your head is giving up. Keep going.", type: "motivating" }
];

const EXERCISE_DB = {
    Chest: ["Bench Press", "Push Ups", "Incline Dumbbell Press", "Chest Fly", "Dips"],
    Back: ["Pull Ups", "Deadlift", "Lat Pulldown", "Bent Over Row", "Seated Row"],
    Legs: ["Squats", "Lunges", "Leg Press", "Calf Raises", "Romanian Deadlift"],
    Cardio: ["Running", "Cycling", "Jump Rope", "Burpees", "Rowing Machine"],
    Arms: ["Bicep Curls", "Tricep Dips", "Hammer Curls", "Skullcrushers", "Chin Ups"],
    Shoulders: ["Overhead Press", "Lateral Raises", "Front Raises", "Face Pulls", "Shrugs"],
    Core: ["Plank", "Crunches", "Leg Raises", "Russian Twists", "Mountain Climbers"]
};

// --- DOM Elements ---
const exerciseForm = document.getElementById('exercise-form');
const exerciseNameInput = document.getElementById('exercise-name'); // Now a select
const muscleGroupInput = document.getElementById('muscle-group');
const setsInput = document.getElementById('sets');
const repsInput = document.getElementById('reps');
const workoutContainer = document.getElementById('workout-container');
const errorMessage = document.getElementById('error-message');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const streakBadge = document.getElementById('streak-badge');
const streakWrapper = document.getElementById('streak-wrapper');
const resetStreakBtn = document.getElementById('reset-streak-btn');
const filterButtons = document.querySelectorAll('.filter-btn');
const toastContainer = document.getElementById('toast-container');
const weeklyPlannerContainer = document.getElementById('weekly-planner');
const celebrationModal = document.getElementById('celebration-modal');
const closeModalBtn = document.getElementById('close-modal-btn');
const welcomeOverlay = document.getElementById('welcome-overlay');

// --- Initialization ---
function init() {
    setupWelcomeOverlay();
    loadState();
    renderWeeklyPlanner();
    renderAllExercises();
    updateProgressBar();
    updateStreakDisplay();
    setupEventListeners();
}

function setupWelcomeOverlay() {
    if (welcomeOverlay) {
        welcomeOverlay.addEventListener('click', () => {
            welcomeOverlay.classList.add('hidden');
        });
    }
}

// ... (loadState, saveState, etc. remain unchanged) ...

// --- Streak Logic ---
function checkStreakReset() {
    if (!state.lastWorkoutDate) return;

    const lastDate = new Date(state.lastWorkoutDate);
    const today = new Date();

    // Reset time to midnight for comparison
    lastDate.setHours(0, 0, 0, 0);
    today.setHours(0, 0, 0, 0);

    const diffTime = Math.abs(today - lastDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 1) {
        state.streakCount = 0;
        saveStreak();
    }
}

function updateStreakDisplay() {
    streakBadge.textContent = `🔥 ${state.streakCount} Day Streak`;
    streakWrapper.classList.remove('hidden'); // Always show streak
}

function resetStreak() {
    console.log('Reset streak clicked');
    if (confirm('Are you sure you want to reset your streak to 0?')) {
        state.streakCount = 0;
        state.lastWorkoutDate = null;
        state.completedDays = {};
        saveStreak();
        saveCompletedDays();
        updateStreakDisplay();
        console.log('Streak reset to 0');
    }
}

// Expose to window for inline onclick
window.resetStreak = resetStreak;

// ... (render functions) ...

// --- Event Listeners ---
function setupEventListeners() {
    exerciseForm.addEventListener('submit', handleFormSubmit);
    workoutContainer.addEventListener('click', handleContainerClick);
    weeklyPlannerContainer.addEventListener('click', handleWeeklyPlannerClick);

    filterButtons.forEach(btn => {
        btn.addEventListener('click', handleFilterClick);
    });

    muscleGroupInput.addEventListener('change', handleMuscleGroupChange);

    // robust modal listeners
    const modal = document.getElementById('celebration-modal');
    const closeBtn = document.getElementById('close-modal-btn');

    if (closeBtn) {
        closeBtn.addEventListener('click', handleModalClose);
    }

    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                handleModalClose();
            }
        });
    }

    const resetBtn = document.getElementById('reset-streak-btn');
    if (resetBtn) {
        resetBtn.addEventListener('click', resetStreak);
        console.log('Reset streak button listener attached');
    } else {
        console.error('Reset streak button not found');
    }
}

// --- LocalStorage Logic ---
function loadState() {
    const storedData = localStorage.getItem(STORAGE_KEY);
    const storedStreak = localStorage.getItem(STREAK_KEY);
    const storedPlan = localStorage.getItem(PLAN_KEY);
    const storedCompletedDays = localStorage.getItem(COMPLETED_DAYS_KEY);

    if (storedData) {
        try {
            state.exercises = JSON.parse(storedData);
        } catch (e) {
            console.error('Failed to parse local storage data', e);
            state.exercises = [];
        }
    }

    if (storedStreak) {
        try {
            const streakData = JSON.parse(storedStreak);
            state.lastWorkoutDate = streakData.lastWorkoutDate;
            state.streakCount = streakData.streakCount || 0;
            checkStreakReset(); // Restore reset check
        } catch (e) {
            console.error('Failed to parse streak data', e);
        }
    }

    if (storedPlan) {
        try {
            state.weeklyPlan = JSON.parse(storedPlan);
        } catch (e) {
            console.error('Failed to parse weekly plan', e);
        }
    }

    if (storedCompletedDays) {
        try {
            state.completedDays = JSON.parse(storedCompletedDays);
        } catch (e) {
            console.error('Failed to parse completed days', e);
        }
    }
}

function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.exercises));
}

function saveStreak() {
    localStorage.setItem(STREAK_KEY, JSON.stringify({
        lastWorkoutDate: state.lastWorkoutDate,
        streakCount: state.streakCount
    }));
}

function savePlan() {
    localStorage.setItem(PLAN_KEY, JSON.stringify(state.weeklyPlan));
}

function saveCompletedDays() {
    localStorage.setItem(COMPLETED_DAYS_KEY, JSON.stringify(state.completedDays));
}

// ... (render functions) ...

function checkDayCompletion() {
    const dayExercises = state.exercises.filter(e => e.day === state.currentDay);
    if (dayExercises.length === 0) return;

    const allCompleted = dayExercises.every(e => e.completed);

    // Only count streak if not already counted for this day
    if (allCompleted && !state.completedDays[state.currentDay]) {
        state.streakCount++;
        state.completedDays[state.currentDay] = true;

        // Update last workout date to today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        state.lastWorkoutDate = today.toISOString();

        saveStreak();
        saveCompletedDays();
        updateStreakDisplay();
        showCelebrationModal();
    }
}

// --- Weekly Planner Logic ---
function renderWeeklyPlanner() {
    weeklyPlannerContainer.innerHTML = '';
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const today = new Date().toLocaleDateString('en-US', { weekday: 'short' });

    days.forEach(day => {
        const card = document.createElement('div');
        // Add active-day class if it matches state.currentDay
        card.className = `day-card ${day === today ? 'today' : ''} ${day === state.currentDay ? 'active-day' : ''}`;
        card.dataset.day = day; // Store day in dataset for delegation

        const currentPlan = state.weeklyPlan[day] || 'Rest';
        const isRest = currentPlan === 'Rest';

        card.innerHTML = `
            <div class="day-name">${day}</div>
            <select class="day-select ${isRest ? 'rest-day' : ''}" data-day="${day}">
                <option value="Rest" ${currentPlan === 'Rest' ? 'selected' : ''}>Rest</option>
                <option value="Chest" ${currentPlan === 'Chest' ? 'selected' : ''}>Chest</option>
                <option value="Back" ${currentPlan === 'Back' ? 'selected' : ''}>Back</option>
                <option value="Legs" ${currentPlan === 'Legs' ? 'selected' : ''}>Legs</option>
                <option value="Cardio" ${currentPlan === 'Cardio' ? 'selected' : ''}>Cardio</option>
                <option value="Arms" ${currentPlan === 'Arms' ? 'selected' : ''}>Arms</option>
                <option value="Shoulders" ${currentPlan === 'Shoulders' ? 'selected' : ''}>Shoulders</option>
                <option value="Core" ${currentPlan === 'Core' ? 'selected' : ''}>Core</option>
            </select>
        `;

        weeklyPlannerContainer.appendChild(card);
    });

    // Add event listeners for selects (prevent bubbling to card click)
    weeklyPlannerContainer.querySelectorAll('select').forEach(select => {
        select.addEventListener('change', handlePlanChange);
        select.addEventListener('click', (e) => e.stopPropagation());
    });
}

function selectDay(day) {
    state.currentDay = day;
    renderWeeklyPlanner(); // Re-render to update active class
    renderAllExercises(); // Filter exercises by new day
    updateProgressBar();

    // Auto-fill form based on plan
    const plannedGroup = state.weeklyPlan[day];
    if (plannedGroup && plannedGroup !== 'Rest') {
        muscleGroupInput.value = plannedGroup;
        // Trigger change event to update exercise dropdown
        muscleGroupInput.dispatchEvent(new Event('change'));
    }
}

// Removed window.selectDay assignment as we use delegation now

function handleWeeklyPlannerClick(e) {
    const card = e.target.closest('.day-card');
    if (card) {
        const day = card.dataset.day;
        selectDay(day);
    }
}

function handlePlanChange(e) {
    const day = e.target.dataset.day;
    const value = e.target.value;

    state.weeklyPlan[day] = value;
    savePlan();

    // Update style
    if (value === 'Rest') {
        e.target.classList.add('rest-day');
    } else {
        e.target.classList.remove('rest-day');
    }
}

// --- DOM Manipulation ---
function renderAllExercises() {
    workoutContainer.innerHTML = '';

    // Filter by Day AND Muscle Group
    let filteredExercises = state.exercises.filter(e => e.day === state.currentDay);

    if (state.filter !== 'All') {
        filteredExercises = filteredExercises.filter(e => e.muscleGroup === state.filter);
    }

    if (filteredExercises.length === 0) {
        workoutContainer.innerHTML = `<p style="text-align:center; color: #666; margin-top: 20px;">No exercises planned for ${state.currentDay}. Add one above!</p>`;
    }

    filteredExercises.forEach(exercise => {
        const card = createExerciseCard(exercise);
        workoutContainer.appendChild(card);
    });
}

function createExerciseCard(exercise) {
    const card = document.createElement('div');
    card.className = `workout-card ${exercise.completed ? 'completed' : ''}`;
    card.dataset.id = exercise.id;

    card.innerHTML = `
        <div class="card-header">
            <span class="exercise-title">${escapeHtml(exercise.name)}</span>
            <span style="font-size: 0.8rem; color: var(--primary-color); border: 1px solid var(--primary-color); padding: 2px 6px; border-radius: 4px;">${exercise.muscleGroup || 'General'}</span>
        </div>
        <div class="card-details">
            <span>Sets: ${exercise.sets}</span>
            <span>Reps: ${exercise.reps}</span>
        </div>
        <div class="card-actions">
            <button class="btn btn-complete" data-action="complete">
                ${exercise.completed ? 'Undo' : 'Complete'}
            </button>
            <div class="timer-controls">
                <input type="number" class="timer-input" value="60" min="1" placeholder="s">
                <button class="btn btn-timer" data-action="timer">
                    Start Rest <span class="timer-display"></span>
                </button>
                <button class="btn btn-reset hidden" data-action="reset-timer">X</button>
            </div>
            <button class="btn btn-delete" data-action="delete">Delete</button>
        </div>
    `;

    return card;
}

function addExerciseToDOM(exercise) {
    // Only add if it matches current filter and day
    if (exercise.day !== state.currentDay) return;
    if (state.filter !== 'All' && exercise.muscleGroup !== state.filter) return;

    // Remove "No exercises" message if present
    if (workoutContainer.querySelector('p')) {
        workoutContainer.innerHTML = '';
    }

    const card = createExerciseCard(exercise);
    workoutContainer.insertBefore(card, workoutContainer.firstChild);
}

function removeExerciseFromDOM(id) {
    const card = workoutContainer.querySelector(`.workout-card[data-id="${id}"]`);
    if (card) {
        card.style.opacity = '0';
        card.style.transform = 'translateX(20px)';
        setTimeout(() => {
            card.remove();
            // Show message if empty
            if (workoutContainer.children.length === 0) {
                workoutContainer.innerHTML = `<p style="text-align:center; color: #666; margin-top: 20px;">No exercises planned for ${state.currentDay}. Add one above!</p>`;
            }
        }, 300);
    }
}

function updateExerciseInDOM(id) {
    const card = workoutContainer.querySelector(`.workout-card[data-id="${id}"]`);
    if (card) {
        const exercise = state.exercises.find(e => e.id === id);
        if (exercise) {
            if (exercise.completed) {
                card.classList.add('completed');
            } else {
                card.classList.remove('completed');
            }
            const completeBtn = card.querySelector('[data-action="complete"]');
            completeBtn.textContent = exercise.completed ? 'Undo' : 'Complete';
        }
    }
}

function updateProgressBar() {
    const dayExercises = state.exercises.filter(e => e.day === state.currentDay);
    const total = dayExercises.length;
    const completed = dayExercises.filter(e => e.completed).length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

    progressBar.style.width = `${percentage}%`;
    progressText.textContent = `${percentage}% Complete (${state.currentDay})`;
}

// --- Toast Notification ---
function showToast() {
    // Clear existing toasts to prevent piling up
    toastContainer.innerHTML = '';

    const quote = QUOTES[Math.floor(Math.random() * QUOTES.length)];

    const toast = document.createElement('div');
    toast.className = `toast ${quote.type}`;
    toast.textContent = quote.text;

    toastContainer.appendChild(toast);

    // Function to dismiss toast
    function dismissToast(e) {
        // If the click is ON the toast, maybe we still want to dismiss it?
        // User said "click any where esle", but usually clicking the notification also dismisses it.
        // Let's allow clicking anywhere to dismiss.

        toast.style.animation = 'slideOutRight 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards';
        setTimeout(() => {
            toast.remove();
        }, 400);
        document.removeEventListener('click', dismissToast);
    }

    // Add listener with slight delay to prevent immediate dismissal from the triggering click
    setTimeout(() => {
        document.addEventListener('click', dismissToast);
    }, 100);
}

function showCelebrationModal() {
    const modal = document.getElementById('celebration-modal');
    if (modal) modal.classList.remove('hidden');
}

// --- Event Listeners ---
function setupEventListeners() {
    exerciseForm.addEventListener('submit', handleFormSubmit);
    workoutContainer.addEventListener('click', handleContainerClick);
    weeklyPlannerContainer.addEventListener('click', handleWeeklyPlannerClick);

    filterButtons.forEach(btn => {
        btn.addEventListener('click', handleFilterClick);
    });

    muscleGroupInput.addEventListener('change', handleMuscleGroupChange);

    // robust modal listeners
    const modal = document.getElementById('celebration-modal');
    const closeBtn = document.getElementById('close-modal-btn');

    if (closeBtn) {
        closeBtn.addEventListener('click', handleModalClose);
    }

    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                handleModalClose();
            }
        });
    }
}

function handleMuscleGroupChange(e) {
    const group = e.target.value;
    const exercises = EXERCISE_DB[group] || [];

    // Clear existing options
    exerciseNameInput.innerHTML = '<option value="" disabled selected>Select Exercise</option>';

    // Populate new options
    exercises.forEach(exercise => {
        const option = document.createElement('option');
        option.value = exercise;
        option.textContent = exercise;
        exerciseNameInput.appendChild(option);
    });
}

function handleFilterClick(e) {
    const target = e.target;
    const filter = target.dataset.filter;

    // Update UI
    filterButtons.forEach(btn => btn.classList.remove('active'));
    target.classList.add('active');

    // Update State
    state.filter = filter;
    renderAllExercises();
}

function handleFormSubmit(e) {
    e.preventDefault();

    const name = exerciseNameInput.value.trim();
    const muscleGroup = muscleGroupInput.value;
    const sets = parseInt(setsInput.value);
    const reps = parseInt(repsInput.value);

    if (!name) {
        showError('Please enter an exercise name.');
        return;
    }
    if (!muscleGroup) {
        showError('Please select a muscle group.');
        return;
    }
    if (isNaN(sets) || sets <= 0) {
        showError('Sets must be a positive number.');
        return;
    }
    if (isNaN(reps) || reps <= 0) {
        showError('Reps must be a positive number.');
        return;
    }

    hideError();

    const newExercise = {
        id: Date.now().toString(),
        name,
        muscleGroup,
        sets,
        reps,
        completed: false,
        day: state.currentDay // Add current day
    };

    state.exercises.unshift(newExercise);
    saveState();
    addExerciseToDOM(newExercise);
    updateProgressBar();

    exerciseForm.reset();
    exerciseNameInput.focus();
}

function handleContainerClick(e) {
    const btn = e.target.closest('button');
    if (!btn) return;

    const action = btn.dataset.action;
    const card = btn.closest('.workout-card');

    if (!action || !card) return;

    const id = card.dataset.id;

    if (action === 'delete') {
        deleteExercise(id);
    } else if (action === 'complete') {
        toggleComplete(id);
    } else if (action === 'timer') {
        startTimer(btn, card);
    } else if (action === 'reset-timer') {
        resetTimer(card);
    }
}

function handleModalClose() {
    celebrationModal.classList.add('hidden');

    // Move to next day
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const currentIndex = days.indexOf(state.currentDay);
    const nextIndex = (currentIndex + 1) % 7;
    const nextDay = days[nextIndex];

    selectDay(nextDay);
}

// --- Logic Handlers ---
function deleteExercise(id) {
    state.exercises = state.exercises.filter(e => e.id !== id);
    saveState();
    removeExerciseFromDOM(id);
    updateProgressBar();
}

function toggleComplete(id) {
    const exercise = state.exercises.find(e => e.id === id);
    if (exercise) {
        exercise.completed = !exercise.completed;
        saveState();
        updateExerciseInDOM(id);
        updateProgressBar();

        if (exercise.completed) {
            showToast();
            checkDayCompletion(); // Check if all tasks for the day are done
        }
    }
}

function checkDayCompletion() {
    const dayExercises = state.exercises.filter(e => e.day === state.currentDay);
    if (dayExercises.length === 0) return;

    const allCompleted = dayExercises.every(e => e.completed);

    // Only count streak if not already counted for this day
    if (allCompleted && !state.completedDays[state.currentDay]) {
        state.streakCount++;
        state.completedDays[state.currentDay] = true;

        // Update last workout date to today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        state.lastWorkoutDate = today.toISOString();

        saveStreak();
        saveCompletedDays();
        updateStreakDisplay();
        showCelebrationModal();
    }
}

function showCelebrationModal() {
    celebrationModal.classList.remove('hidden');
}

// --- Timer Logic ---
const activeTimers = {}; // Store intervals by card ID

function startTimer(buttonElement, card) {
    const id = card.dataset.id;

    // If timer already running, do nothing
    if (activeTimers[id]) return;

    const input = card.querySelector('.timer-input');
    const displaySpan = card.querySelector('.timer-display');
    const resetBtn = card.querySelector('.btn-reset');

    let timeLeft = parseInt(input.value) || 60;

    buttonElement.classList.add('active-timer');
    input.disabled = true;
    resetBtn.classList.remove('hidden');
    displaySpan.textContent = `(${timeLeft}s)`;

    activeTimers[id] = setInterval(() => {
        timeLeft--;
        displaySpan.textContent = `(${timeLeft}s)`;

        if (timeLeft <= 0) {
            clearInterval(activeTimers[id]);
            delete activeTimers[id];

            buttonElement.classList.remove('active-timer');
            input.disabled = false;
            resetBtn.classList.add('hidden');
            displaySpan.textContent = 'Done!';

            if (navigator.vibrate) navigator.vibrate([200, 100, 200]);

            setTimeout(() => {
                displaySpan.textContent = '';
            }, 2000);
        }
    }, 1000);
}

function resetTimer(card) {
    const id = card.dataset.id;
    if (activeTimers[id]) {
        clearInterval(activeTimers[id]);
        delete activeTimers[id];
    }

    const buttonElement = card.querySelector('.btn-timer');
    const input = card.querySelector('.timer-input');
    const displaySpan = card.querySelector('.timer-display');
    const resetBtn = card.querySelector('.btn-reset');

    buttonElement.classList.remove('active-timer');
    input.disabled = false;
    resetBtn.classList.add('hidden');
    displaySpan.textContent = '';
}

// --- Helpers ---
function showError(msg) {
    errorMessage.textContent = msg;
    errorMessage.classList.remove('hidden');
}

function hideError() {
    errorMessage.classList.add('hidden');
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Run Init
document.addEventListener('DOMContentLoaded', init);
