import type { Guide } from "./types";

// DRAFT. Facebook's and Nextdoor's own posting steps could not be read; the
// platform parts lean on HomeLight (2025 and 2019). The fair housing part is
// primary (statute, HUD, Meta policy). Platform claims are listed in
// GUIDE-STEPS-TO-CONFIRM.md for the owner.
export const marketFsboFacebookNextdoor: Guide = {
  slug: "market-fsbo-facebook-nextdoor",
  status: "draft",
  title: "How do I market my for-sale-by-owner home on Facebook and Nextdoor?",
  metaTitle: "Marketing a FSBO Home on Facebook and Nextdoor",
  description:
    "Where an owner can post a home on Facebook and Nextdoor, and the fair housing rules every ad must follow.",
  intro: [
    {
      text: "Post it where your neighbors already look: Facebook Marketplace and Nextdoor's For Sale and Free section both take posts from owners, according to HomeLight.",
      cites: ["homelight-facebook", "homelight-nextdoor"],
    },
    {
      text: "Whatever you post, the federal Fair Housing Act bars ad wording that shows a preference, limitation or discrimination based on race, color, religion, sex, handicap, familial status or national origin, and the law's owner exemption does not cover ads.",
      cites: ["usc-3604", "usc-3603"],
    },
  ],
  datePublished: "2026-12-01",
  dateModified: "2026-12-01",
  lastChecked: "December 1, 2026",
  llmsLine: "Draft: marketing a for-sale-by-owner home on Facebook and Nextdoor.",
  sections: [
    {
      id: "facebook",
      question: "Can I list my house on Facebook Marketplace?",
      answer:
        "HomeLight's June 2025 guide says there is no cost to list a home on Facebook Marketplace. Meta's commerce policy says Marketplace is intended for consumer-to-consumer sales and bars discrimination in housing listings. We could not find Meta's own steps for listing a home.",
      cites: ["homelight-facebook", "meta-commerce"],
    },
    {
      id: "nextdoor",
      question: "Can I post my house on Nextdoor?",
      answer:
        "A 2019 HomeLight article says a neighborhood resident may post a house in Nextdoor's For Sale and Free section and should not overpost, while the Real Estate section carries agents' paid sponsorships. Nextdoor's own help page could not be read, so check its current rules before you post.",
      cites: ["homelight-nextdoor"],
    },
    {
      id: "fair-housing",
      question: "What fair housing rules apply to my ad?",
      answer:
        "The Fair Housing Act makes it unlawful to make, print or publish any notice, statement or advertisement for the sale of a dwelling that indicates any preference, limitation or discrimination based on race, color, religion, sex, handicap, familial status or national origin.",
      cites: ["usc-3604"],
      blocks: [
        {
          kind: "p",
          text: "HUD lists the protected classes as race, color, national origin, religion, sex, familial status and disability.",
          cites: ["hud"],
        },
        {
          kind: "p",
          text: "Meta's commerce policy separately bars content that suggests a preference for or against people because of characteristics including age, marital status, sexual orientation and gender identity, and says this includes housing listings.",
          cites: ["meta-commerce"],
        },
        {
          kind: "p",
          text: "Describe the home, not the buyer you picture living in it.",
        },
      ],
    },
    {
      id: "owner-exemption",
      question: "Does the owner exemption cover my ad?",
      answer:
        "No. The exemption for an owner selling a single-family house applies only when the sale happens without publishing an advertisement that breaks the ad rule. It also applies only to an owner with no more than three such houses at a time, and if the owner does not live in the house at the time of sale, or was not its most recent resident, it covers only one such sale in any 24 month period.",
      cites: ["usc-3603"],
    },
  ],
};
