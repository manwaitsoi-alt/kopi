# kopi-loyalty

Bill calculator for Kopi Corner, a 3-outlet neighbourhood café in Singapore.
`billTotal(items, {member, serviceCharge})` returns subtotal, discount, service charge, GST and the final total.
Menu prices are in `menu.json` (SGD). No dependencies needed.

Run the tests with `npm test`.

## Show the cashier demo

From this folder, run `npm start` and open <http://127.0.0.1:3000>.
There are no packages to install. The demo runs on your computer.

1. In **Checkout**, add two Kopi O and one Kaya Toast Set.
2. Choose **Jamie Tan (demo)** to show the 10% discount, then try using 10 points for $1 off.
3. Toggle **Dine in** and **Cash** to show how the bill changes.
4. Select **Save order**, then show the saved receipt and **Print receipt**.
5. Open **Members** to show the updated balance or register a fictional member.

The demo stores receipts and members in this browser. It records the chosen payment method for the receipt and does not process a payment. Billing and rewards rules are listed in Checkout for review before real use.

For a portable copy, run `npm run build:demo` and open
`dist/Kopi-Corner-Demo.html` in a browser. The file includes the menu and
needs no server. If your browser restricts storage for local files, use
`npm start` instead.
