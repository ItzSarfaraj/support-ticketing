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

# Additional AI Prompts

## Database Schema and Backend Architecture

### Prompt

"Based on the requirements of my Support Ticketing application, help me design a PostgreSQL database schema. Identify the necessary tables, their relationships, primary keys, foreign keys, and important constraints. Explain why each table is required and how the tables will work together during the ticket lifecycle. Keep the design simple enough for a fresher to understand and implement."

### What I Got

A proposed database structure with separate tables for users, tickets, ticket status history, comments, and other supporting information. I also got explanations of relationships and how foreign keys maintain data consistency.

### What I Corrected

I reviewed the proposed structure against the actual project requirements and avoided adding unnecessary tables or fields. I made sure the schema supported the required ticket lifecycle and reporting functionality.

---

## Implementing Backend APIs

### Prompt

"Help me implement REST APIs for my Support Ticketing application using Node.js and Express. Start with the ticket creation API. Explain the request body, validation, database query, response structure, and error handling. Keep the code readable and follow a simple controller-route structure."

### What I Got

A step-by-step implementation of backend routes and controllers, including request validation, PostgreSQL queries, HTTP status codes, and error handling.

### What I Corrected

I checked the generated API logic against my database schema and adjusted the queries and field names to match the actual tables. I also made sure the API returned meaningful responses instead of generic success messages.

---

## Implementing Ticket Lifecycle and Status Management

### Prompt

"Help me implement the ticket lifecycle for my application. Explain how a ticket should move through different statuses, who is allowed to change its status, and how to maintain a history of status changes. Consider ticket creation, assignment, acknowledgement, resolution, closure, and reopening. Do not allow invalid status transitions."

### What I Got

An explanation of ticket lifecycle management, possible status transitions, and backend logic for validating status changes and recording their history.

### What I Corrected

I compared the suggested transitions with the assessment requirements and adjusted the allowed transitions. I kept the lifecycle rules in the backend so that invalid transitions could not be performed simply by changing frontend values.

---

## Implementing SLA Stopwatch and Alert Acknowledgement

### Prompt

"Help me understand and implement the SLA stopwatch in my ticketing application. Explain when the timer should start, when it should stop, how acknowledgement affects the timer, and how overdue tickets should be identified. Give me a simple implementation using Node.js and PostgreSQL. Also explain how to handle edge cases."

### What I Got

An explanation of SLA tracking, time calculations, acknowledgement timestamps, overdue conditions, and how to calculate elapsed time using database timestamps.

### What I Corrected

I reviewed the suggested timer logic against my own SLA decisions. I made sure the timer followed the actual assessment rules instead of blindly accepting the suggested implementation.

---

## Frontend and Backend Integration

### Prompt

"Help me connect my React frontend with my Express backend. Explain how to call the ticket APIs using Axios, send the required request data, handle loading and error states, and update the UI after successful operations. Keep the implementation simple and use reusable functions where possible."

### What I Got

Examples of Axios API calls, frontend state management, API response handling, and integration between React components and backend endpoints.

### What I Corrected

I adjusted the API URLs and request fields to match my actual backend implementation. I also checked that the frontend displayed appropriate messages when an API request failed.

---

## Debugging and Error Handling

### Prompt

"I am facing an issue in my Support Ticketing application. I will share the relevant code and error message. First explain what the error means, identify its possible root cause, and then guide me through fixing it step by step. Do not rewrite the entire file unless necessary. Preserve the existing application structure."

### What I Got

Help identifying errors, understanding their causes, and debugging database queries, backend APIs, and frontend integration issues.

### What I Corrected

I did not apply every suggested fix immediately. I tested the changes individually, checked the actual error messages, and verified whether the issue was resolved before moving to the next part.

---

## Testing and Validation

### Prompt

"Help me prepare test cases for my Support Ticketing application based on the assessment requirements. Include positive test cases, negative test cases, invalid status transitions, SLA violations, unauthorized access, and database validation. Explain the expected result of each test case."

### What I Got

A collection of test scenarios covering normal application operations, invalid inputs, authorization, ticket lifecycle rules, and edge cases.

### What I Corrected

I prioritized the test cases according to the assessment requirements and manually verified important scenarios instead of relying only on the generated test cases.

---

## README and Project Documentation

### Prompt

"Help me prepare professional documentation for my Support Ticketing application. Explain the project overview, technology stack, application architecture, database structure, important features, API endpoints, environment variables, and setup instructions. Write the documentation in simple and understandable language suitable for a technical assessment."

### What I Got

A structured README with project information, installation instructions, configuration details, and explanations of the main application features.

### What I Corrected

I verified the commands, API endpoints, environment variable names, and setup instructions against my actual project. I removed explanations of features that were not implemented and updated the documentation to reflect the final application.