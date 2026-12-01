import type { Guide } from "./types";

// Prices re-read from each service's own page on 2026-12-01. Services are
// listed alphabetically: no ranking, no recommendation. Never add a "standard"
// or "typical" buyer agent rate to this page. List With Freedom was removed
// (owner ruling, Dec 1): its page told our reader it could not serve listings
// in the visitor's state, so we cannot back that it serves Arkansas.
export const flatFeeMlsArkansas: Guide = {
  slug: "flat-fee-mls-arkansas",
  status: "published",
  title:
    "How do I get my for-sale-by-owner home on the MLS and Realtor.com in Arkansas?",
  metaTitle: "Flat-Fee MLS in Arkansas: Getting a FSBO Home on the MLS",
  description:
    "How a for-sale-by-owner home gets on the Central Arkansas MLS and Realtor.com through a flat-fee MLS service, with three services' published prices and closing fees as of December 1, 2026.",
  intro: [
    {
      text: "Pay a flat-fee MLS service. A licensed broker enters your home in the MLS for a set fee while you handle the sale, and Discount Realty Solution says the listings it places are syndicated to Realtor.com, Zillow and more than 140 other sites.",
      cites: ["arec-flat-fee", "drs"],
    },
    {
      text: "In Central Arkansas the MLS is Cooperative Arkansas Realtors® Multiple Listing Services, Inc., known as CARMLS.",
      cites: ["carmls", "homerise"],
    },
    {
      text: "On December 1, 2026, three services that list on CARMLS published upfront prices from $95 to $495, and two of them charge a fee at closing on some or all plans.",
      cites: ["buyself", "drs", "homerise"],
    },
  ],
  datePublished: "2026-12-01",
  dateModified: "2026-12-01",
  lastChecked: "December 1, 2026",
  llmsLine:
    "Getting a for-sale-by-owner home on the Central Arkansas MLS (CARMLS) and Realtor.com through a flat-fee MLS service, with three services' published prices and closing fees as of December 1, 2026.",
  sections: [
    {
      id: "what-is-flat-fee-mls",
      question: "What is a flat-fee MLS listing?",
      answer:
        "You pay a set fee to have your home entered in the MLS, and you still handle pricing, showings, offers and negotiations. The Arkansas Real Estate Commission says a real estate license is required to list property in Arkansas for compensation, and that a broker who lists your property must treat your interest as his own, whatever the fee.",
      cites: ["homerise", "arec-flat-fee"],
      blocks: [
        {
          kind: "p",
          text: "The Commission also says some duties can be waived with your written consent. For example, a flat-fee broker may have other brokers present offers directly to you.",
          cites: ["arec-flat-fee"],
        },
      ],
    },
    {
      id: "which-mls",
      question: "Which MLS covers Central Arkansas?",
      answer:
        "Cooperative Arkansas Realtors® Multiple Listing Services, Inc., known as CARMLS. CARMLS's site says it represents listings in every county in Arkansas, and flat-fee services name CARMLS as the MLS for Little Rock and Central Arkansas.",
      cites: ["carmls", "homerise", "buyself"],
    },
    {
      id: "realtor-com",
      question: "How does a flat-fee listing reach Realtor.com?",
      answer:
        "Through the MLS. Discount Realty Solution says homes it lists on CARMLS are syndicated to Realtor.com, Zillow and more than 140 sites. This guide does not cover Realtor.com's own rules for listings posted by owners.",
      cites: ["drs"],
    },
    {
      id: "cost",
      question: "What does a flat-fee MLS listing cost in Arkansas?",
      answer:
        "On December 1, 2026, three services that list on CARMLS published upfront prices from $95 to $495, and five of their eight plans add a fee at closing. Prices change, so check the service's own page before you sign up.",
      cites: ["buyself", "drs", "homerise"],
      blocks: [
        {
          kind: "table",
          caption:
            "Price as published on December 1, 2026. Services in alphabetical order; not a ranking or a recommendation. Prices change, check the service's page.",
          head: ["Service and plan", "Upfront", "Due at closing", "Includes, as published"],
          cites: ["buyself", "drs", "homerise"],
          rows: [
            {
              cells: ["BuySelf Realty, Arkansas Economy Package", "$299.00", "None listed", "6 month MLS listing, 6 color photos, seller's disclosure and lead paint disclosure forms"],
              cites: ["buyself"],
            },
            {
              cells: ["BuySelf Realty, Arkansas Standard Package", "$399.00", "None listed", "Everything in Economy, 25 color photos, lockbox, yard sign, purchase agreements and standard addenda"],
              cites: ["buyself"],
            },
            {
              cells: ["Discount Realty Solution, Basic", "$149", "None listed", "6 month MLS listing, 25 photos, unlimited MLS edits"],
              cites: ["drs"],
            },
            {
              cells: ["Discount Realty Solution, Agent Assist", "$249", "0.1%", "Basic plus phone and email broker support, calls forwarded to you, sign on request, ShowingTime"],
              cites: ["drs"],
            },
            {
              cells: ["Discount Realty Solution, Full Service", "$349", "0.5%", "Agent Assist plus maximum MLS photos, documents prepared for e-signature, closing coordination"],
              cites: ["drs"],
            },
            {
              cells: ["HomeRise, Essentials", "$95", "$495, only if you close", "Local MLS listing and online distribution, unlimited listing updates, ShowingTime, call forwarding"],
              cites: ["homerise"],
            },
            {
              cells: ["HomeRise, Advanced", "$495", "$995, only if you close", "Essentials plus professional photography, yard sign and lockbox"],
              cites: ["homerise"],
            },
            {
              cells: ["HomeRise, Full Service", "None", "1% listing fee", "Connects you with a licensed agent for representation"],
              cites: ["homerise"],
            },
          ],
        },
        {
          kind: "note",
          text: "Read each page before you sign up. Discount Realty Solution's page lists 0.1% and 0.5% at closing on two plans and also says \"No percentage-based listing commission\", so ask which applies.",
          cites: ["drs"],
        },
      ],
    },
    {
      id: "buyer-agent-included",
      question: "Does the flat fee cover a buyer's agent?",
      answer:
        "No. Each service says buyer agent pay is separate: HomeRise says buyer-agent compensation, taxes and title charges are not included, Discount Realty Solution says savings depend on the buyer's-agent commission you choose to offer, and BuySelf Realty says you pay a buyer's agent who brings a buyer.",
      cites: ["homerise", "drs", "buyself"],
    },
    {
      id: "pay-buyer-agent",
      question: "Do I have to offer to pay a buyer's agent?",
      answer:
        "You decide whether to offer anything and how much; it is a negotiation. Under practice changes that took effect August 17, 2024, offers of compensation are no longer allowed on MLS platforms, but sellers can still offer compensation off an MLS. Agents who use an MLS must now sign a written agreement with a buyer before touring a home.",
      cites: ["homerise", "nar"],
      blocks: [
        {
          kind: "p",
          text: "Sellers can still offer buyer concessions on an MLS, for example toward the buyer's closing costs.",
          cites: ["nar"],
        },
      ],
    },
    {
      id: "steps",
      question: "How do I list with a flat-fee MLS service?",
      answer:
        "HomeRise describes three steps: enter your address, choose a plan and add your photos, price and property details; complete a compliance call and the listing requirements; then go live and manage showings and offers yourself.",
      cites: ["homerise"],
      blocks: [
        {
          kind: "steps",
          items: [
            "Compare plans, photo counts and closing fees on each service's own page.",
            "Enter your address, choose your plan, and add your photos, price and property details.",
            "Complete the compliance call and listing requirements; the service confirms your address and MLS eligibility.",
            "Go live, then handle pricing, showings, offers and negotiations.",
          ],
          cites: ["homerise"],
        },
      ],
    },
  ],
  mediaLead: {
    text: "Flat-fee plans include different numbers of photos: the plans above range from 6 photos to the MLS maximum.",
    cites: ["buyself", "drs"],
  },
};
