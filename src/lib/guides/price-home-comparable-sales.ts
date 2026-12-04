import { AR_TRANSFER_TAX_TEXT } from "../transfer-tax";
import type { Guide } from "./types";

// Fannie Mae sets 12 months, straight-line distance and similarity in site,
// room count, finished area, style and condition, with the appraiser deciding.
// Do not attribute "one mile", "three comps" or "within 10 or 20 percent" to
// Fannie Mae. The 6 month and 20 percent cues below are the calculator's own
// flags and are said to be ours.
export const priceHomeComparableSales: Guide = {
  slug: "price-home-comparable-sales",
  status: "published",
  title: "How do I price my home using comparable sales?",
  metaTitle: "How to Price Your Home With Comparable Sales",
  description:
    "What a comparable sale is, how appraisers choose them, where Arkansas property records are public, and how to run your own numbers with a free calculator.",
  intro: [
    {
      text: "Find recent sales of homes like yours nearby, divide each sale price by its square feet, and apply that range to your own square footage.",
      cites: ["ab-calculator"],
    },
    {
      text: "Fannie Mae's appraisal guide says comparable sales that closed within the last 12 months should be used, compared on characteristics including site, room count, finished area, style and condition.",
      cites: ["fannie"],
    },
    {
      text: "Our free calculator runs that math on nearby sales it looks up for your address, or on sales you enter yourself. It is not an appraisal.",
      cites: ["ab-calculator"],
    },
  ],
  datePublished: "2026-12-01",
  dateModified: "2026-12-01",
  lastChecked: "December 1, 2026",
  llmsLine:
    "Pricing a home with comparable sales: what counts as a comparable (per Fannie Mae's appraisal guide), where Pulaski County records are public, the Arkansas transfer tax, and a free calculator.",
  sections: [
    {
      id: "what-is-a-comp",
      question: "What is a comparable sale?",
      answer:
        "A recent sale of a home with similar physical and legal characteristics to yours. Fannie Mae's guide lists site, room count, finished area, style and condition among the characteristics to compare.",
      cites: ["fannie"],
    },
    {
      id: "how-recent",
      question: "How recent should a comparable sale be?",
      answer:
        "Fannie Mae says comparable sales that have closed within the last 12 months should be used. It also says the most recent sale is not always the best one, and that older sales can be used, for example in a rural area with few sales, if the appraiser explains why.",
      cites: ["fannie"],
      blocks: [
        {
          kind: "p",
          text: "Our calculator flags any sale you enter that is more than 6 months old, as a cue to look for something newer.",
          cites: ["ab-calculator"],
        },
      ],
    },
    {
      id: "how-close",
      question: "How close should comparable sales be?",
      answer:
        "Fannie Mae sets no fixed radius. It asks appraisers to state each sale's distance in miles, measured in a straight line, and to say when a sale comes from a competing neighborhood.",
      cites: ["fannie"],
      blocks: [
        {
          kind: "p",
          text: "Our calculator also flags any sale more than 20% bigger or smaller than your home, and any sale whose price per square foot sits far from the others.",
          cites: ["ab-calculator"],
        },
      ],
    },
    {
      id: "which-sales",
      question: "Which sales should I pick?",
      answer:
        "Our rule of thumb, not an appraisal standard: homes sold in the last 3 to 6 months, within about a mile, within about 20 percent of your home's size, with similar bedrooms and bathrooms. If you find fewer than three, widen the distance or the time window one step at a time, and note that you did.",
      cites: ["ab-calculator"],
      blocks: [
        {
          kind: "p",
          text: "The calculator's address lookup follows the same rule: about a mile and 6 months first, then up to 2 miles and 9 months, then up to 3 miles and 12 months, and it says on screen when it widened.",
          cites: ["ab-calculator"],
        },
      ],
    },
    {
      id: "records",
      question: "Where can I find sale records in Arkansas?",
      answer:
        "Start with your county assessor. The Pulaski County Assessor says all Pulaski County real estate records are available online for public viewing, with a Look Up Property search. We checked Pulaski County only; other counties run their own assessor sites.",
      cites: ["pulaski"],
    },
    {
      id: "appraisal",
      question: "How is an appraisal different from my own estimate?",
      answer:
        "An appraiser decides which sales are the best and most appropriate comparables and is expected to account for all factors that affect value. An estimate you run yourself is only math on the sales you picked.",
      cites: ["fannie", "ab-calculator"],
    },
    {
      id: "run-numbers",
      question: "How do I run my numbers?",
      answer:
        "Enter your square feet, then look up your address to find nearby sales or enter three to six recent sales yourself. The calculator shows each sale's price per square foot, a low, middle and high range for your home, and what you would walk away with after your payoff and costs. Your numbers stay in your browser; only an address you choose to look up is sent to our data providers, to find nearby sales.",
      cites: ["ab-calculator"],
      blocks: [
        {
          kind: "steps",
          items: [
            "Enter your home's square feet.",
            "Look up your address to find nearby sales, or enter three to six recent sales by hand: sold price and square feet for each.",
            "Choose a condition adjustment: needs work, about the same, or more updated.",
            "Read the low, middle and high figures and how they were worked out.",
            "Add your mortgage payoff and costs to see what you would walk away with.",
          ],
          cites: ["ab-calculator"],
        },
        { kind: "link", label: "Run your numbers", href: "/home-value-calculator" },
      ],
    },
    {
      id: "transfer-tax",
      question: "What is the Arkansas transfer tax on a home sale?",
      answer: AR_TRANSFER_TAX_TEXT,
      cites: ["dfa-transfer-tax", "ar-code-26-60-105", "dfa-2012-report"],
    },
  ],
};
