/**
 * The one statement of the Arkansas real property transfer tax. The
 * calculator and the pricing guide both render this text, so they can never
 * say different things.
 *
 * Sources, read 2026-12-01:
 *   Rate: Arkansas DFA, "Real Property Transfer Tax": "$3.30 per $1,000 of
 *     actual consideration on transactions that exceed $100." The page does
 *     not say who pays.
 *   Statute: Ark. Code 26-60-105 (FindLaw copy, current as of 2024-03-28):
 *     $1.10 per $1,000 with no payer named, plus $2.20 per $1,000 "to be paid
 *     by the purchaser."
 *   DFA report to the Legislative Council (2012-06-21): "Unless agreed upon
 *     otherwise, the tax is to be paid one-half by the grantor or seller of
 *     the property and one-half by the grantee or purchaser."
 * The statute and the 2012 report do not agree, so this states both and picks
 * neither. The calculator leaves "your share" empty for the seller to fill in.
 */
export const AR_TRANSFER_TAX_RATE_PER_THOUSAND = 3.3;

export const AR_TRANSFER_TAX_TEXT =
  "Arkansas taxes the deed at $3.30 per $1,000 of the sale price on sales over $100 (Arkansas DFA). Who pays is not settled by one source: the statute, Ark. Code Ann. § 26-60-105 (read on FindLaw, December 1, 2026), assigns $2.20 per $1,000 to the purchaser and does not name a payer for the other $1.10, while a 2012 Arkansas DFA report says the tax is paid half by the seller and half by the buyer unless agreed otherwise. Your sale contract decides, so ask your title company.";
