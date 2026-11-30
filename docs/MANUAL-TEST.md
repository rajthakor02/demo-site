# Manual end-to-end demo check

1. Configure `.env.local` with a dedicated MongoDB Atlas demo database. Run `npm run seed`, then `npm run dev` and open `http://localhost:3000`.
2. Browse the catalog. Confirm the discontinued harness is visible and marked `DISCONTINUED`, the safety net is marked `OUT OF STOCK`, and product cards show price and stock.
3. Search for `harness`; then filter by `Fall Arrest Harnesses`, certification `EN 361`, and a price range. Clear filters and search for a phrase that does not match; verify the empty state and reset link.
4. Open the Summit Full-Body Harness details. Review SKU, specifications, standards, and stock. Add two units to cart.
5. Open Cart. Increase/decrease quantity and remove/re-add the item. Verify subtotal changes. In another browser tab, use `/admin` to edit its price, return to Cart, and verify the displayed subtotal uses the current catalog price.
6. Try to add the out-of-stock net panel or discontinued harness. Confirm the action is unavailable. For quantity limits, use the cart quantity controls and try exceeding stock through the API: `PATCH /api/cart` with a quantity above available stock should return `409`.
7. Continue to checkout. Submit invalid email or incomplete shipping data and confirm browser/API validation blocks the order. Fill the required contact and shipping fields; check the acknowledgement under **MOCK PAYMENT · DEMO ONLY** and place the demo order.
8. Confirm the success screen says no charge was made. Open `/admin` and verify the order appears under Recent orders. Confirm stock decreased by the ordered amount.

Do not use personal information or production data in this unauthenticated demo.
