// v.taskflow dashboard: task storage, filters, statistics and daily streaks

let currentUser = localStorage.getItem("taskflowCurrentUser");

if (!currentUser) {
    window.location.href = "login.html";
}

let taskOwner = currentUser || "guest";
let taskStorageKey = "tasks_" + taskOwner;
let streakStorageKey = "taskflowStreak_" + taskOwner;
let notificationStorageKey = "taskflowNotifications_" + taskOwner;

const taskForm = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");
const currentFilterButtons = document.querySelectorAll("[data-filter]");

let currentFilter = "all";

const usernameForm = document.getElementById("usernameForm");
const passwordForm = document.getElementById("passwordForm");

function getAccounts() {
    try {
        const accounts = JSON.parse(localStorage.getItem("taskflowAccounts") || "[]");
        return Array.isArray(accounts)
            ? accounts.filter(account =>
                account &&
                typeof account.username === "string" &&
                typeof account.password === "string"
            )
            : [];
    } catch {
        return [];
    }
}

function getActiveAccountIndex(accounts) {
    const username = String(currentUser || "").toLowerCase();
    return accounts.findIndex(account => account.username.toLowerCase() === username);
}

function showProfileMessage(message, type = "info") {
    const profileMessage = document.getElementById("profileMessage");
    if (!profileMessage) return;
    profileMessage.textContent = message;
    profileMessage.className = "profile-message " + type;
}

function refreshActiveUser(username) {
    currentUser = username;
    taskOwner = username || "guest";
    taskStorageKey = "tasks_" + taskOwner;
    streakStorageKey = "taskflowStreak_" + taskOwner;
    notificationStorageKey = "taskflowNotifications_" + taskOwner;
}

function renderProfileInfo() {
    const username = currentUser || "Student";
    const studentName = document.getElementById("studentName");
    const currentUsername = document.getElementById("currentUsername");
    const profileUsername = document.getElementById("profileUsername");
    const userAvatar = document.getElementById("userAvatar");
    const profileTaskCount = document.getElementById("profileTaskCount");

    if (studentName) studentName.textContent = username;
    if (currentUsername) currentUsername.textContent = username;
    if (profileUsername) profileUsername.textContent = username;
    if (userAvatar) userAvatar.textContent = username.trim().charAt(0).toUpperCase() || "S";
    if (profileTaskCount) profileTaskCount.textContent = getTasks().length;
}

function localDateKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return year + "-" + month + "-" + day;
}

function dateKeyOffset(dateKey, offset) {
    const parts = dateKey.split("-").map(Number);
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    date.setDate(date.getDate() + offset);
    return localDateKey(date);
}

function updateCalendarLabels() {
    const now = new Date();
    const currentDate = document.getElementById("currentDate");
    const currentYear = document.getElementById("currentYear");

    if (currentDate) {
        currentDate.textContent = new Intl.DateTimeFormat(undefined, {
            weekday: "long",
            month: "short",
            day: "numeric"
        }).format(now);
    }

    if (currentYear) currentYear.textContent = now.getFullYear();
}

function getTasks() {
    try {
        const storedTasks = JSON.parse(localStorage.getItem(taskStorageKey) || "[]");
        return Array.isArray(storedTasks) ? storedTasks : [];
    } catch {
        return [];
    }
}

function saveTasks(tasks) {
    try {
        localStorage.setItem(taskStorageKey, JSON.stringify(tasks));
        return true;
    } catch {
        window.alert("Your browser could not save this change. Check that local storage is enabled.");
        return false;
    }
}

function getStreakData() {
    try {
        const parsed = JSON.parse(localStorage.getItem(streakStorageKey) || "{}");
        const saved = parsed && typeof parsed === "object" ? parsed : {};
        return {
            current: Number.isFinite(Number(saved.current)) ? Math.max(0, Number(saved.current)) : 0,
            best: Number.isFinite(Number(saved.best)) ? Math.max(0, Number(saved.best)) : 0,
            lastDate: typeof saved.lastDate === "string" ? saved.lastDate : ""
        };
    } catch {
        return { current: 0, best: 0, lastDate: "" };
    }
}

function getVisibleStreak(data = getStreakData()) {
    const today = localDateKey();
    const yesterday = dateKeyOffset(today, -1);
    return data.lastDate === today || data.lastDate === yesterday ? data.current : 0;
}

function renderStreak() {
    const data = getStreakData();
    const visibleStreak = getVisibleStreak(data);
    const streakCount = document.getElementById("streakCount");
    const streakUnit = document.getElementById("streakUnit");
    const bestStreakCount = document.getElementById("bestStreakCount");

    if (streakCount) streakCount.textContent = visibleStreak;
    if (streakUnit) streakUnit.textContent = visibleStreak === 1 ? "day" : "days";
    if (bestStreakCount) {
        bestStreakCount.textContent = data.best + (data.best === 1 ? " day" : " days");
    }
}

function recordCompletionDay() {
    const data = getStreakData();
    const today = localDateKey();

    if (data.lastDate !== today) {
        data.current = data.lastDate === dateKeyOffset(today, -1)
            ? data.current + 1
            : 1;
        data.lastDate = today;
        data.best = Math.max(data.best, data.current);

        try {
            localStorage.setItem(streakStorageKey, JSON.stringify(data));
        } catch {
            window.alert("Your task was completed, but the streak could not be saved in this browser.");
        }
    }

    renderStreak();
}

function updateStatistics() {
    const tasks = getTasks();
    const total = tasks.length;
    const completed = tasks.filter(task => Boolean(task.completed)).length;
    const pending = total - completed;
    const today = localDateKey();
    const overdue = tasks.filter(task =>
        !task.completed && task.dueDate && task.dueDate < today
    ).length;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

    const values = {
        totalTasks: total,
        completedTasks: completed,
        pendingTasks: pending,
        overdueTasks: overdue,
        progressPercentage: percentage + "%"
    };

    Object.entries(values).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
    });

    const progressBar = document.getElementById("progressBar");
    if (progressBar) {
        progressBar.style.width = percentage + "%";
        progressBar.setAttribute("aria-valuenow", percentage);
    }

    renderProfileInfo();
    renderDeadlineAlerts();
}

function showEmptyState(hasTasks) {
    if (!emptyState || !taskList) return;

    const heading = emptyState.querySelector("h3");
    const description = emptyState.querySelector("p");

    if (heading) heading.textContent = hasTasks ? "No matching tasks" : "No tasks yet";
    if (description) {
        description.textContent = hasTasks
            ? "Try changing your search or filters to find a task."
            : "Add your first task to start organizing your productivity.";
    }

    emptyState.hidden = false;
    taskList.replaceChildren(emptyState);
}

function makeBadge(text, className) {
    const badge = document.createElement("span");
    badge.className = className;
    badge.textContent = text;
    return badge;
}

function makeActionButton(label, className, handler) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.addEventListener("click", handler);
    return button;
}

function dueStatus(task) {
    if (!task.dueDate) return { label: "No deadline", className: "no-deadline" };
    if (task.completed) return { label: "Completed", className: "due-completed" };

    const today = localDateKey();
    if (task.dueDate < today) return { label: "Overdue", className: "overdue" };
    if (task.dueDate === today) return { label: "Due Today", className: "due-today" };
    return { label: "Upcoming", className: "upcoming" };
}

function getNotificationSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem(notificationStorageKey) || "{}");
        return {
            enabled: Boolean(saved && saved.enabled === true),
            lastNotifiedDate: saved && typeof saved.lastNotifiedDate === "string"
                ? saved.lastNotifiedDate
                : ""
        };
    } catch {
        return { enabled: false, lastNotifiedDate: "" };
    }
}

function saveNotificationSettings(settings) {
    try {
        localStorage.setItem(notificationStorageKey, JSON.stringify(settings));
        return true;
    } catch {
        const message = document.getElementById("notificationMessage");
        if (message) message.textContent = "Your browser could not save this notification setting.";
        return false;
    }
}

function getUpcomingDeadlineTasks() {
    const today = localDateKey();
    const endDate = dateKeyOffset(today, 3);
    return getTasks()
        .filter(task =>
            task &&
            !task.completed &&
            typeof task.dueDate === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(task.dueDate) &&
            task.dueDate <= endDate
        )
        .sort((first, second) =>
            first.dueDate.localeCompare(second.dueDate) ||
            String(first.title || "").localeCompare(String(second.title || ""))
        );
}

function formatDeadlineDate(dateKey) {
    const [year, month, day] = dateKey.split("-").map(Number);
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" })
        .format(new Date(year, month - 1, day));
}

function updateNotificationControl() {
    const button = document.getElementById("enableNotifications");
    const message = document.getElementById("notificationMessage");
    if (!button) return;

    const NotificationApi = window.Notification;
    if (typeof NotificationApi !== "function" || typeof NotificationApi.requestPermission !== "function" || window.isSecureContext === false) {
        button.disabled = true;
        button.textContent = "Browser alerts unavailable";
        if (message) message.textContent = "This browser cannot show desktop alerts here. In-app deadline reminders are still available.";
        return;
    }

    if (NotificationApi.permission === "denied") {
        button.disabled = true;
        button.textContent = "Browser alerts blocked";
        if (message) message.textContent = "Allow notifications for this site in your browser settings to turn on desktop alerts.";
        return;
    }

    const settings = getNotificationSettings();
    button.disabled = false;
    if (settings.enabled && NotificationApi.permission === "granted") {
        button.textContent = "Turn off browser alerts";
        button.classList.add("is-enabled");
        if (message) message.textContent = "Browser alerts are on. You’ll get at most one deadline summary per day while this dashboard is open.";
    } else {
        button.classList.remove("is-enabled");
        button.textContent = NotificationApi.permission === "granted"
            ? "Turn on browser alerts"
            : "Enable browser alerts";
        if (message) message.textContent = "Browser alerts are off. In-app deadline reminders remain available.";
    }
}

let lastDeadlineNotificationDate = "";

function sendDeadlineNotification(deadlines) {
    const NotificationApi = window.Notification;
    if (typeof NotificationApi !== "function" || NotificationApi.permission !== "granted") return;

    const settings = getNotificationSettings();
    const today = localDateKey();
    if (!settings.enabled || !deadlines.length || settings.lastNotifiedDate === today || lastDeadlineNotificationDate === today) return;

    const overdueCount = deadlines.filter(task => task.dueDate < today).length;
    const upcomingCount = deadlines.length - overdueCount;
    const summary = [];
    if (overdueCount) summary.push(overdueCount + (overdueCount === 1 ? " overdue task" : " overdue tasks"));
    if (upcomingCount) summary.push(upcomingCount + (upcomingCount === 1 ? " task due within 3 days" : " tasks due within 3 days"));

    try {
        const notification = new NotificationApi("v.taskflow deadline reminder", {
            body: summary.join(" · ") + ". Open your dashboard to review them.",
            tag: "taskflow-deadlines-" + today
        });
        notification.onclick = () => {
            window.focus();
            window.location.hash = "#tasks";
        };
        lastDeadlineNotificationDate = today;
        saveNotificationSettings({ enabled: true, lastNotifiedDate: today });
    } catch {
        const message = document.getElementById("notificationMessage");
        if (message) message.textContent = "Your browser could not show a desktop alert. In-app reminders are still available.";
    }
}

function renderDeadlineAlerts() {
    const summary = document.getElementById("deadlineSummary");
    const list = document.getElementById("deadlineList");
    if (!summary || !list) return;

    const deadlines = getUpcomingDeadlineTasks();
    const today = localDateKey();
    const overdueCount = deadlines.filter(task => task.dueDate < today).length;
    const dueTodayCount = deadlines.filter(task => task.dueDate === today).length;
    const nextThreeDaysCount = deadlines.filter(task => task.dueDate > today).length;

    if (deadlines.length === 0) {
        summary.textContent = "You’re all caught up. No deadlines in the next 3 days.";
        list.replaceChildren();
    } else {
        const parts = [];
        if (overdueCount) parts.push(overdueCount + (overdueCount === 1 ? " overdue task" : " overdue tasks"));
        if (dueTodayCount) parts.push(dueTodayCount + (dueTodayCount === 1 ? " task due today" : " tasks due today"));
        if (nextThreeDaysCount) parts.push(nextThreeDaysCount + (nextThreeDaysCount === 1 ? " task due soon" : " tasks due soon"));
        summary.textContent = parts.join(" · ");

        const items = deadlines.slice(0, 5).map(task => {
            const item = document.createElement("li");
            item.className = "deadline-item";

            const copy = document.createElement("div");
            copy.className = "deadline-task-copy";
            const title = document.createElement("strong");
            title.textContent = task.title || "Untitled task";
            const date = document.createElement("small");
            date.textContent = (task.category || "Task") + " · " + formatDeadlineDate(task.dueDate);
            copy.append(title, date);

            const status = dueStatus(task);
            const badge = makeBadge(status.label, "due-badge " + status.className);
            item.append(copy, badge);
            return item;
        });

        if (deadlines.length > items.length) {
            const more = document.createElement("li");
            more.className = "deadline-more";
            more.textContent = "And " + (deadlines.length - items.length) + " more deadline" + (deadlines.length - items.length === 1 ? "" : "s");
            items.push(more);
        }
        list.replaceChildren(...items);
    }

    updateNotificationControl();
    sendDeadlineNotification(deadlines);
}

function editTask(task) {
    const updatedTitle = window.prompt("Edit task title:", task.title);
    if (updatedTitle === null) return;

    const updatedCategory = window.prompt(
        "Edit category (Assignment, Study, Personal, Project, Exam):",
        task.category
    );
    if (updatedCategory === null) return;

    const updatedPriority = window.prompt("Edit priority (Low, Medium, High):", task.priority);
    if (updatedPriority === null) return;

    const updatedDueDate = window.prompt("Edit due date (YYYY-MM-DD):", task.dueDate || "");
    if (updatedDueDate === null) return;

    const categories = ["Assignment", "Study", "Personal", "Project", "Exam"];
    const priorities = ["Low", "Medium", "High"];
    const category = categories.find(value => value.toLowerCase() === updatedCategory.trim().toLowerCase());
    const priority = priorities.find(value => value.toLowerCase() === updatedPriority.trim().toLowerCase());

    if (!updatedTitle.trim() || !category || !priority) {
        window.alert("Enter a task title and choose one of the listed categories and priorities.");
        return;
    }

    const tasks = getTasks();
    const selectedTask = tasks.find(item => item.id === task.id);
    if (!selectedTask) return;

    selectedTask.title = updatedTitle.trim();
    selectedTask.category = category;
    selectedTask.priority = priority;
    selectedTask.dueDate = updatedDueDate.trim();

    if (saveTasks(tasks)) {
        filterTasks();
        updateStatistics();
    }
}

function toggleTaskCompletion(task) {
    const tasks = getTasks();
    const selectedTask = tasks.find(item => item.id === task.id);
    if (!selectedTask) return;

    const isNewlyCompleted = !selectedTask.completed;
    selectedTask.completed = isNewlyCompleted;

    if (saveTasks(tasks)) {
        if (isNewlyCompleted) recordCompletionDay();
        filterTasks();
        updateStatistics();
    }
}

function deleteTask(task) {
    const tasks = getTasks().filter(item => item.id !== task.id);
    if (saveTasks(tasks)) {
        filterTasks();
        updateStatistics();
    }
}

function renderTask(task) {
    const taskItem = document.createElement("article");
    taskItem.className = "task-item";

    const title = document.createElement("h3");
    title.textContent = task.title;
    if (task.completed) title.classList.add("task-title-completed");

    const details = document.createElement("p");
    details.className = "task-details";
    details.textContent = task.category + " · " + task.priority + " · " + (task.dueDate || "No due date");

    const status = dueStatus(task);
    const priorityBadge = makeBadge(
        task.priority,
        "priority-badge " + String(task.priority).toLowerCase()
    );
    const dueBadge = makeBadge(status.label, "due-badge " + status.className);

    const actions = document.createElement("div");
    actions.className = "task-actions";
    actions.append(
        makeActionButton("Edit", "task-action-edit", () => editTask(task)),
        makeActionButton(
            task.completed ? "Undo" : "Complete",
            "task-action-complete",
            () => toggleTaskCompletion(task)
        ),
        makeActionButton("Delete", "task-action-delete", () => deleteTask(task))
    );

    taskItem.append(title, details, priorityBadge, dueBadge, actions);
    return taskItem;
}

function filterTasks() {
    if (!taskList || !emptyState) return;

    const tasks = getTasks();
    const searchTerm = (searchInput?.value || "").toLowerCase().trim();
    const selectedCategory = categoryFilter?.value || "all";

    const filteredTasks = tasks.filter(task => {
        const matchesSearch = String(task.title || "").toLowerCase().includes(searchTerm);
        const matchesCategory = selectedCategory === "all" || task.category === selectedCategory;
        const matchesStatus =
            currentFilter === "all" ||
            (currentFilter === "pending" && !task.completed) ||
            (currentFilter === "completed" && Boolean(task.completed));

        return matchesSearch && matchesCategory && matchesStatus;
    });

    if (filteredTasks.length === 0) {
        showEmptyState(tasks.length > 0);
        return;
    }

    emptyState.hidden = true;
    taskList.replaceChildren(...filteredTasks.map(renderTask));
}

function setSidebarOpen(open) {
    const sidebar = document.getElementById("sidebar");
    const menuToggle = document.getElementById("menuToggle");
    if (!sidebar || !menuToggle) return;

    sidebar.classList.toggle("open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
}

function initializeNavigation() {
    const sidebar = document.getElementById("sidebar");
    const menuToggle = document.getElementById("menuToggle");
    if (!sidebar || !menuToggle) return;

    menuToggle.addEventListener("click", () => {
        setSidebarOpen(!sidebar.classList.contains("open"));
    });

    sidebar.querySelectorAll(".nav-link").forEach(link => {
        link.addEventListener("click", () => {
            sidebar.querySelectorAll(".nav-link").forEach(item => {
                item.classList.remove("active");
                item.removeAttribute("aria-current");
            });
            link.classList.add("active");
            link.setAttribute("aria-current", "page");
            setSidebarOpen(false);
        });
    });

    document.addEventListener("click", event => {
        if (
            sidebar.classList.contains("open") &&
            !sidebar.contains(event.target) &&
            !menuToggle.contains(event.target)
        ) {
            setSidebarOpen(false);
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") setSidebarOpen(false);
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > 768) setSidebarOpen(false);
    });
}

if (taskForm) {
    taskForm.addEventListener("submit", event => {
        event.preventDefault();

        const title = document.getElementById("taskTitle").value.trim();
        const category = document.getElementById("taskCategory").value;
        const priority = document.getElementById("taskPriority").value;
        const dueDate = document.getElementById("taskDueDate").value;

        if (!title) {
            window.alert("Please enter a task title.");
            return;
        }

        const tasks = getTasks();
        tasks.push({
            id: Date.now(),
            title,
            category,
            priority,
            dueDate,
            completed: false
        });

        if (saveTasks(tasks)) {
            taskForm.reset();
            filterTasks();
            updateStatistics();
        }
    });
}

if (searchInput) searchInput.addEventListener("input", filterTasks);
if (categoryFilter) categoryFilter.addEventListener("change", filterTasks);

currentFilterButtons.forEach(button => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter || "all";

        currentFilterButtons.forEach(item => {
            const isActive = item === button;
            item.classList.toggle("active", isActive);
            item.setAttribute("aria-pressed", String(isActive));
        });

        filterTasks();
    });
});

const logoutButton = document.getElementById("logoutBtn");
if (logoutButton) {
    logoutButton.addEventListener("click", () => {
        localStorage.removeItem("taskflowCurrentUser");
        window.location.href = "login.html";
    });
}

const enableNotificationsButton = document.getElementById("enableNotifications");
if (enableNotificationsButton) {
    enableNotificationsButton.addEventListener("click", async () => {
        const NotificationApi = window.Notification;
        if (typeof NotificationApi !== "function" || typeof NotificationApi.requestPermission !== "function") {
            updateNotificationControl();
            return;
        }

        const settings = getNotificationSettings();
        if (settings.enabled && NotificationApi.permission === "granted") {
            if (!saveNotificationSettings({ enabled: false, lastNotifiedDate: settings.lastNotifiedDate })) return;
            lastDeadlineNotificationDate = "";
            updateNotificationControl();
            return;
        }

        let permission = NotificationApi.permission;
        try {
            if (permission === "default") permission = await NotificationApi.requestPermission();
        } catch {
            const message = document.getElementById("notificationMessage");
            if (message) message.textContent = "Your browser could not request notification permission.";
            return;
        }

        if (permission !== "granted") {
            updateNotificationControl();
            const message = document.getElementById("notificationMessage");
            if (message) message.textContent = permission === "denied"
                ? "Browser alerts were denied. In-app deadline reminders are still available."
                : "Browser alerts were not enabled. In-app deadline reminders are still available.";
            return;
        }

        if (!saveNotificationSettings({ enabled: true, lastNotifiedDate: settings.lastNotifiedDate })) return;
        updateNotificationControl();
        renderDeadlineAlerts();
    });
}

if (usernameForm) {
    usernameForm.addEventListener("submit", event => {
        event.preventDefault();

        const newUsername = document.getElementById("newUsername").value.trim();
        const currentPassword = document.getElementById("usernameCurrentPassword").value;
        if (!newUsername) {
            showProfileMessage("Enter a username to continue.", "error");
            return;
        }
        if (newUsername.length > 40) {
            showProfileMessage("Usernames can be up to 40 characters.", "error");
            return;
        }

        const accounts = getAccounts();
        const accountIndex = getActiveAccountIndex(accounts);
        if (accountIndex < 0) {
            showProfileMessage("Your account could not be found. Please log out and sign in again.", "error");
            return;
        }

        const account = accounts[accountIndex];
        if (currentPassword !== account.password) {
            showProfileMessage("Your current password is incorrect.", "error");
            return;
        }

        const nameIsTaken = accounts.some((item, index) =>
            index !== accountIndex && item.username.toLowerCase() === newUsername.toLowerCase()
        );
        if (nameIsTaken) {
            showProfileMessage("That username is already in use. Try another one.", "error");
            return;
        }

        if (newUsername === currentUser) {
            showProfileMessage("Your username is already set to that value.");
            return;
        }

        const previousAccounts = localStorage.getItem("taskflowAccounts");
        const previousSession = localStorage.getItem("taskflowCurrentUser");
        const oldTaskKey = taskStorageKey;
        const oldStreakKey = streakStorageKey;
        const oldNotificationKey = notificationStorageKey;
        const newTaskKey = "tasks_" + newUsername;
        const newStreakKey = "taskflowStreak_" + newUsername;
        const newNotificationKey = "taskflowNotifications_" + newUsername;
        let copiedTasks = false;
        let copiedStreak = false;
        let copiedNotifications = false;
        let oldTasks = null;
        let oldStreak = null;
        let oldNotifications = null;

        try {
            if (newTaskKey !== oldTaskKey && localStorage.getItem(newTaskKey) !== null) {
                showProfileMessage("Saved task data already exists for that username. Choose another one.", "error");
                return;
            }
            if (newStreakKey !== oldStreakKey && localStorage.getItem(newStreakKey) !== null) {
                showProfileMessage("Saved streak data already exists for that username. Choose another one.", "error");
                return;
            }
            if (newNotificationKey !== oldNotificationKey && localStorage.getItem(newNotificationKey) !== null) {
                showProfileMessage("Notification settings already exist for that username. Choose another one.", "error");
                return;
            }

            oldTasks = localStorage.getItem(oldTaskKey);
            oldStreak = localStorage.getItem(oldStreakKey);
            oldNotifications = localStorage.getItem(oldNotificationKey);
            if (newTaskKey !== oldTaskKey && oldTasks !== null) {
                localStorage.setItem(newTaskKey, oldTasks);
                copiedTasks = true;
            }
            if (newStreakKey !== oldStreakKey && oldStreak !== null) {
                localStorage.setItem(newStreakKey, oldStreak);
                copiedStreak = true;
            }
            if (newNotificationKey !== oldNotificationKey && oldNotifications !== null) {
                localStorage.setItem(newNotificationKey, oldNotifications);
                copiedNotifications = true;
            }

            accounts[accountIndex] = { ...account, username: newUsername };
            localStorage.setItem("taskflowAccounts", JSON.stringify(accounts));
            localStorage.setItem("taskflowCurrentUser", newUsername);
            if (newTaskKey !== oldTaskKey) localStorage.removeItem(oldTaskKey);
            if (newStreakKey !== oldStreakKey) localStorage.removeItem(oldStreakKey);
            if (newNotificationKey !== oldNotificationKey) localStorage.removeItem(oldNotificationKey);
        } catch {
            try {
                if (previousAccounts === null) localStorage.removeItem("taskflowAccounts");
                else localStorage.setItem("taskflowAccounts", previousAccounts);
                if (previousSession === null) localStorage.removeItem("taskflowCurrentUser");
                else localStorage.setItem("taskflowCurrentUser", previousSession);
                if (newTaskKey !== oldTaskKey) {
                    if (oldTasks === null) localStorage.removeItem(oldTaskKey);
                    else localStorage.setItem(oldTaskKey, oldTasks);
                }
                if (newStreakKey !== oldStreakKey) {
                    if (oldStreak === null) localStorage.removeItem(oldStreakKey);
                    else localStorage.setItem(oldStreakKey, oldStreak);
                }
                if (newNotificationKey !== oldNotificationKey) {
                    if (oldNotifications === null) localStorage.removeItem(oldNotificationKey);
                    else localStorage.setItem(oldNotificationKey, oldNotifications);
                }
                if (copiedTasks) localStorage.removeItem(newTaskKey);
                if (copiedStreak) localStorage.removeItem(newStreakKey);
                if (copiedNotifications) localStorage.removeItem(newNotificationKey);
            } catch {
                // The original keys remain available even if browser storage blocks rollback.
            }
            showProfileMessage("Your browser could not save this change. Check that local storage is enabled and has space.", "error");
            return;
        }

        refreshActiveUser(newUsername);
        usernameForm.reset();
        updateStatistics();
        filterTasks();
        renderStreak();
        showProfileMessage("Username updated. Your login, tasks, and streak now use the new username.", "success");
    });
}

if (passwordForm) {
    passwordForm.addEventListener("submit", event => {
        event.preventDefault();

        const currentPassword = document.getElementById("passwordCurrentPassword").value;
        const newPassword = document.getElementById("newPassword").value;
        const confirmPassword = document.getElementById("confirmNewPassword").value;
        const accounts = getAccounts();
        const accountIndex = getActiveAccountIndex(accounts);

        if (accountIndex < 0) {
            showProfileMessage("Your account could not be found. Please log out and sign in again.", "error");
            return;
        }
        if (currentPassword !== accounts[accountIndex].password) {
            showProfileMessage("Your current password is incorrect.", "error");
            return;
        }
        if (newPassword.length < 8) {
            showProfileMessage("Use a new password with at least 8 characters.", "error");
            return;
        }
        if (newPassword !== confirmPassword) {
            showProfileMessage("The new password and confirmation do not match.", "error");
            return;
        }
        if (newPassword === currentPassword) {
            showProfileMessage("Choose a password different from your current one.", "error");
            return;
        }

        const previousAccounts = localStorage.getItem("taskflowAccounts");
        accounts[accountIndex] = { ...accounts[accountIndex], password: newPassword };
        try {
            localStorage.setItem("taskflowAccounts", JSON.stringify(accounts));
        } catch {
            if (previousAccounts !== null) {
                try {
                    localStorage.setItem("taskflowAccounts", previousAccounts);
                } catch {
                    // Keep the current session active if storage cannot be restored.
                }
            }
            showProfileMessage("Your browser could not save the new password. Check that local storage is enabled.", "error");
            return;
        }

        passwordForm.reset();
        showProfileMessage("Password updated. Use the new password next time you log in.", "success");
    });
}

updateCalendarLabels();
renderStreak();
updateStatistics();
filterTasks();
initializeNavigation();

window.setInterval(renderStreak, 60_000);
window.setInterval(renderDeadlineAlerts, 60_000);

