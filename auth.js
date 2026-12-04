// v.taskflow account creation and sign-in for this browser

const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const loginTab = document.getElementById("loginTab");
const signupTab = document.getElementById("signupTab");
const authMessage = document.getElementById("authMessage");

const authYear = document.getElementById("authYear");
if (authYear) authYear.textContent = new Date().getFullYear();

function showMessage(message, type = "info") {
    if (!authMessage) return;
    authMessage.textContent = message;
    authMessage.className = "auth-message " + type;
}

function setAuthMode(mode, clearMessage = true) {
    const showLogin = mode === "login";

    loginForm.hidden = !showLogin;
    signupForm.hidden = showLogin;
    loginTab.classList.toggle("active", showLogin);
    signupTab.classList.toggle("active", !showLogin);
    loginTab.setAttribute("aria-selected", String(showLogin));
    signupTab.setAttribute("aria-selected", String(!showLogin));

    if (clearMessage) showMessage("");
}

loginTab.addEventListener("click", () => setAuthMode("login"));
signupTab.addEventListener("click", () => setAuthMode("signup"));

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

function saveAccounts(accounts) {
    try {
        localStorage.setItem("taskflowAccounts", JSON.stringify(accounts));
        return true;
    } catch {
        showMessage("This browser could not save your account. Check that local storage is enabled.", "error");
        return false;
    }
}

signupForm.addEventListener("submit", event => {
    event.preventDefault();

    const username = document.getElementById("signupUsername").value.trim();
    const password = document.getElementById("signupPassword").value;

    if (!username) {
        showMessage("Choose a username to continue.", "error");
        return;
    }

    if (password.length < 8) {
        showMessage("Use a password with at least 8 characters.", "error");
        return;
    }

    const accounts = getAccounts();
    const existingUser = accounts.find(
        account => account.username.toLowerCase() === username.toLowerCase()
    );

    if (existingUser) {
        showMessage("That username is already in use. Try another one.", "error");
        return;
    }

    accounts.push({ username, password });
    if (!saveAccounts(accounts)) return;

    signupForm.reset();
    setAuthMode("login", false);
    document.getElementById("loginUsername").value = username;
    document.getElementById("loginPassword").focus();
    showMessage("Account created. Log in to open your dashboard.", "success");
});

loginForm.addEventListener("submit", event => {
    event.preventDefault();

    const username = document.getElementById("loginUsername").value.trim();
    const password = document.getElementById("loginPassword").value;
    const user = getAccounts().find(
        account =>
            account.username.toLowerCase() === username.toLowerCase() &&
            account.password === password
    );

    if (!user) {
        showMessage("That username and password do not match.", "error");
        return;
    }

    try {
        localStorage.setItem("taskflowCurrentUser", user.username);
        window.location.href = "index.html";
    } catch {
        showMessage("This browser could not start your session. Check that local storage is enabled.", "error");
    }
});

