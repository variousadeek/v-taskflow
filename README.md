# v.taskflow

A lightweight, offline student task dashboard built with HTML, CSS, and vanilla JavaScript.

## Run it
https://variousadeek.github.io/v-taskflow/
Keep these files together in one folder:

- index.html — task dashboard
- login.html — sign-in and account creation
- style.css — dashboard and sign-in styles
- script.js — tasks, filters, statistics, and daily streaks
- auth.js — local account flow

Open login.html in a modern browser. No package installation or network connection is required.

## Features

- Create an account and sign in locally
- View account details and change the username or password from Profile Settings
- Keep the same tasks and streak after changing a username
- See overdue tasks and deadlines due within the next 3 days
- Optionally enable browser alerts for one daily deadline summary while the dashboard is open
- Add, edit, complete, undo, and delete tasks
- Search tasks and filter by category or completion status
- Track totals, overdue tasks, and completion progress
- See a daily completion streak and personal best
- Use the dashboard on desktop and mobile

A streak increases the first time you complete a task on a local calendar day. Completing more tasks that same day does not add extra days. Missing a calendar day resets the active streak; the personal best is kept. Completion history from before streak tracking was added is not reconstructed.

## Local data

Accounts, the current session, tasks, streaks, and notification preferences are stored in this browser's localStorage. Data stays in the browser profile and is not synchronized between devices. Clearing the browser's site data removes it.

In-app deadline reminders are always shown on the dashboard for overdue tasks and tasks due within 3 days. Optional browser alerts ask for permission only after you select **Enable browser alerts**. The app can show alerts while the dashboard is open; it does not run in the background when the page is closed.

This is a local learning project, not production authentication. Passwords are stored in browser `localStorage`, so account authentication is demo-only and is not secure for production. Do not reuse a password from another service or enter sensitive information.

To change a username, open **Profile Settings**, enter the new username and current password, then save. The app moves that account's task and streak records to the new username key so they remain available at the next login. To change a password, enter the current password and confirm a new password of at least 8 characters.

## Check Profile Settings

1. Open `login.html`, create a test account, and sign in.
2. Add a task, then open **Profile Settings** and confirm the username and task count are shown.
3. Change the username using the current password. Confirm the dashboard greeting changes and the task is still listed.
4. Log out and sign in with the new username and the existing password. Confirm the task remains.
5. Change the password with the current password, log out, and sign in with the new password. Confirm the old password no longer works.
6. Create a second test account and confirm it has a separate, empty task list.
7. Add tasks due today and within 3 days; confirm they appear in **Deadline reminders**. Complete one and confirm it leaves the reminder list.
8. Select **Enable browser alerts** and allow the browser permission. Confirm a deadline summary appears; use the button again to turn alerts off.
9. Check the dashboard on a narrow phone viewport. Confirm navigation, task buttons, forms, reminders, and profile settings fit without horizontal scrolling.

