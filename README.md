# Shop Ledger

## Campus canteen counter

A phone-friendly udhaar ledger for a college canteen. Record a meal and a partial payment, look up the student's balance, and see today's sales and collections. Entries stay in the current browser's IndexedDB. Use a roll number alongside a name to distinguish students with the same name.

### Run the hackathon demo

From the repository root, run `python3 -m http.server 8000 --directory public` and open http://localhost:8000/canteen/. No dependencies or API keys are required for the canteen screen. The existing retail billing app also links to the counter when run with `npm install` and `npm start`.

1. Enter Ravi, Dosa + chai, an ₹80 bill and ₹50 paid. Save the order.
2. Open Student accounts and select Ravi. The history explains the ₹30 balance.
3. Record a ₹30 repayment. Today now shows ₹80 sold, ₹80 received and ₹0 outstanding on a fresh ledger.
4. Once “Ready for offline use” appears, disconnect and reload the canteen page. The account and counter still work.

Offline loading requires localhost or HTTPS. Clearing browser site data removes that device's records. The canteen ledger is separate from the retail inventory and billing database.
