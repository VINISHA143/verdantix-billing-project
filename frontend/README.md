# Verdantix Billing Frontend

React and Vite frontend for the Verdantix billing management demo.

## Run locally

1. Install Node.js (current LTS).
2. Open a terminal in the `frontend` folder.
3. Run `npm install` once.
4. Run `npm run dev` and open the local address printed by Vite.

Run `npm run build` to create a production build in `dist/`.

## Language support

English, Telugu, and Hindi can be selected from the workspace header or the language setup screen. The language choice is saved in this browser. The shared navigation, dashboard, customer directory, sales, and invoice screens have translations for these three languages. Other screens retain their existing English UI and need a translation pass before the whole application can be described as fully multilingual.

## API and demo data

The frontend signs in and registers through the FastAPI service. The billing store keeps a browser cache and syncs its supported collections to the API for the signed-in account. Existing sample data is used to seed an account's first workspace. Run the backend before registering or signing in; see the sibling `backend/README.md`.
