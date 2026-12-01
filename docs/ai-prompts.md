# AI prompts

The prompts you actually used, in the order you used them, grouped by what you were trying to achieve. For each significant one: what you asked, what you got back, and what you had to correct.

Include at least one prompt that produced something wrong, and what you did about it.

I used Claude as a step-by-step guide while building. This file lists the
major prompts, not every follow-up message or error I pasted back to debug.

## Understanding the brief and planning the build

### Prompt
"this is the project i got to complete as assessment round for BUSY Infotech
placement drive, so go through it deeply and make me understand then guide me to
complete this project. Then "first explain the project in simplest way", followed by a few
"next" prompts for each part.

### What I got
A breakdown of the ten goals, the hidden rules inside them, a suggested stack
(Node, Express, React, PostgreSQL), a six-session plan, and plain-language
explanations of the lifecycle, the SLA stopwatch and the alert acknowledgement.

### What I corrected
I did not accept the suggested numbers as they were. The SLA targets, the
reopen window and the question of what the clock measures are my own choices to
settle, and I am recording them in `decisions.md` as I make them.

 
## Database connection

### Prompt
I pasted my error ("password authentication failed for user "postgres"") and
asked about the `#` in my password and whether the square brackets should stay.

### What I got
An explanation that the session pooler string is needed for hosting on Render,
that `#` breaks both `.env` and the URL, and that the brackets in the
placeholder are not part of the value.

### What I corrected
My first attempts failed for three separate reasons. I reset the password to
letters and numbers, removed the brackets, and fixed the username to include the
project reference. I re-ran `test-db.js` after each change. 

## Designing the Login Page and Application Layout

### Prompt

"Help me improve the UI of my Support Ticketing application. I want a clean and professional interface suitable for a software company's internal support dashboard. Suggest a visual direction for the login page, sidebar navigation, header, dashboard cards, and ticket list. Use a consistent color palette, readable typography, proper spacing, and responsive layouts. Prefer plain CSS and reusable React components. Focus only on the frontend presentation and do not change the backend or database logic."

### What I Got

Suggestions for a consistent visual theme, a structured application layout, reusable UI components, and improved styling for the login page and dashboard.

The design suggestions gave me a starting point for making the application look more consistent.

### What I Corrected

I applied the suggestions selectively and adjusted the layout according to the actual features available in my application.

I kept the styling simple and avoided introducing a UI library that would add unnecessary complexity. 

### Prompt
I asked Claude to modify my `ticketAccess.js` using simpler and more readable syntaxes, and then asked
what can i add to make it more efficient.

### What I got
A rewrite of the file with plain `if` statements instead of shortcuts, a
walkthrough of each function, and an explanation of placeholders and SQL
injection.

### What I corrected
I replaced the compact version with the simple one so I could follow every
line. And modify the some statements for my own understandings