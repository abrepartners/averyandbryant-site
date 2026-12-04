import type { Guide } from "./types";

// DRAFT. Zillow's own pages block automated reading, so every Zillow step and
// claim here is second-hand (HomeLight) or from search results. Each one is a
// numbered yes or no line in GUIDE-STEPS-TO-CONFIRM.md for the owner. Never
// mention Showcase, Media Advantage or free advertising on this page.
export const listFsboOnZillow: Guide = {
  slug: "list-fsbo-on-zillow",
  status: "draft",
  title: "How do I list my home on Zillow as for sale by owner?",
  metaTitle: "How to List Your Home on Zillow as For Sale By Owner",
  description:
    "The steps to post a for-sale-by-owner listing on Zillow, what review involves, and what to check first in Arkansas.",
  intro: [
    {
      text: "Zillow has offered a Post For Sale By Owner option: you claim your home, add the price, photos and facts, and submit it for review.",
      cites: ["homelight-zillow"],
    },
    {
      text: "Check that it works for your address first. Zillow's support page, as quoted in search results, says that to comply with local real estate rules Zillow can no longer assist in creating for-sale-by-owner listings in some areas.",
      cites: ["zillow-fsbo-support"],
    },
  ],
  datePublished: "2026-12-01",
  dateModified: "2026-12-01",
  lastChecked: "December 1, 2026",
  llmsLine: "Draft: listing a home on Zillow as for sale by owner.",
  sections: [
    {
      id: "arkansas",
      question: "Can I list my home on Zillow by owner in Arkansas?",
      answer:
        "Not confirmed. Zillow's support page, as quoted in search results, says Zillow can no longer assist in creating for-sale-by-owner listings in some areas. We could not read the page directly or confirm whether Arkansas is one of them.",
      cites: ["zillow-fsbo-support"],
    },
    {
      id: "steps",
      question: "What are the steps to post a for-sale-by-owner listing on Zillow?",
      answer:
        "As HomeLight described them in May 2026: create a Zillow account, find and claim your home, add your price, photos, home facts and contact details, agree to Zillow's Terms of Use, and submit the listing for review.",
      cites: ["homelight-zillow"],
      blocks: [
        {
          kind: "steps",
          items: [
            "Create a Zillow account or sign in.",
            "Search for your address and choose Claim ownership on your home's page. If your home has no page, choose Post For Sale By Owner from the Sell menu.",
            "Set your price and upload your photos.",
            "Enter or correct the home facts and add how buyers should contact you.",
            "Agree to Zillow's Terms of Use and select Post For Sale By Owner to submit.",
          ],
          cites: ["homelight-zillow"],
        },
      ],
    },
    {
      id: "review",
      question: "How long does Zillow take to approve a listing?",
      answer:
        "HomeLight says it typically takes about 72 hours. Zillow's support page, as quoted in search results, says review may take up to 72 hours and that an automated call goes to the phone number you provide.",
      cites: ["homelight-zillow", "zillow-fsbo-support"],
    },
    {
      id: "ownership",
      question: "Will Zillow ask me to prove I own the home?",
      answer:
        "It may. Zillow's support page, as quoted in search results, says Zillow may ask for a certificate of title or other documents that show you are the owner.",
      cites: ["zillow-fsbo-support"],
    },
    {
      id: "find-it",
      question: "How do buyers find an owner-posted listing?",
      answer:
        "HomeLight says to select the Owner Posted filter in Zillow's search to see your listing, and that free listings are not prioritized in Zillow's search results.",
      cites: ["homelight-zillow"],
    },
    {
      id: "mls",
      question: "Does a Zillow owner listing reach the MLS or Realtor.com?",
      answer:
        "No. HomeLight says free for-sale-by-owner listings do not appear on the MLS, and points to a flat-fee MLS service as a way onto the MLS and the sites it feeds.",
      cites: ["homelight-zillow"],
      blocks: [
        {
          kind: "link",
          label: "Read: getting on the MLS through a flat-fee service",
          href: "/guides/flat-fee-mls-arkansas",
        },
      ],
    },
  ],
};
