import type { Source } from "./types";

/**
 * Every source a guide may cite. Research file:
 * ~/ab/notes/fsbo-calculator-2026-12-01/GUIDE-RESEARCH.md. Wording on the
 * pages was re-read from each live page on 2026-12-01, except where `note`
 * says otherwise.
 */
export const SOURCES: Record<string, Source> = {
  carmls: {
    title: "Cooperative Arkansas Realtors Multiple Listings Services, Inc. (home page)",
    publisher: "CARMLS",
    url: "https://www.carmls.com/",
    read: "2026-12-01",
  },
  "arec-flat-fee": {
    title: "Flat Fee Brokers Owe More Than Advertising",
    publisher: "Arkansas Real Estate Commission",
    url: "https://arec.arkansas.gov/news_post/flat-fee-brokers-owe-more-than-advertising/",
    read: "2026-12-01",
    note: "Undated column by the Commission's executive director.",
  },
  buyself: {
    title: "Arkansas Flat Fee MLS Listing",
    publisher: "BuySelf Realty",
    url: "https://buyselfrealty.com/listingservices/arkansas-flat-fee-mls-listing",
    read: "2026-12-01",
    note: "Prices as published on the read date; the page shows no pricing date.",
  },
  drs: {
    title: "Flat Fee MLS Arkansas",
    publisher: "Discount Realty Solution",
    url: "https://www.discountrealtysolution.com/flat-fee-mls-arkansas",
    read: "2026-12-01",
    note: "Prices as published on the read date; the page shows no pricing date.",
  },
  homerise: {
    title: "Flat Fee MLS Little Rock",
    publisher: "HomeRise",
    url: "https://homerise.com/flat-fee-mls-arkansas/little-rock/",
    read: "2026-12-01",
    note: "Prices as published on the read date; the page shows no pricing date.",
  },
  lwf: {
    title: "Sell Your Arkansas Home for Less",
    publisher: "List With Freedom",
    url: "https://listwithfreedom.com/list-on-mls/arkansas/",
    read: "2026-12-01",
    note: "Prices as published on the read date; the page shows no pricing date.",
  },
  nar: {
    title: "What the NAR Settlement Means for Home Buyers and Sellers",
    publisher: "National Association of REALTORS",
    url: "https://www.nar.realtor/competition-in-real-estate/what-the-nar-settlement-means-for-home-buyers-and-sellers",
    read: "2026-12-01",
    dated: "Updated May 24, 2024",
  },
  fannie: {
    title: "B4-1.3-08, Comparable Sales",
    publisher: "Fannie Mae Selling Guide",
    url: "https://selling-guide.fanniemae.com/sel/b4-1.3-08/comparable-sales",
    read: "2026-12-01",
    dated: "June 4, 2025",
  },
  pulaski: {
    title: "Pulaski County Assessor (home page)",
    publisher: "Pulaski County Assessor",
    url: "https://www.pulaskicountyassessor.net/",
    read: "2026-12-01",
  },
  "dfa-transfer-tax": {
    title: "Real Property Transfer Tax",
    publisher: "Arkansas Department of Finance and Administration",
    url: "https://www.dfa.arkansas.gov/office/taxes/excise-tax-administration/miscellaneous-tax/arkansas-miscellaneous-tax-laws/real-property-transfer/",
    read: "2026-12-01",
  },
  "dfa-2012-report": {
    title: "Report on the Real Estate Transfer Tax",
    publisher: "Arkansas Department of Finance and Administration, to the Arkansas Legislative Council",
    url: "https://www.arkleg.state.ar.us/Home/FTPDocument?path=%2FAssembly%2FMeeting+Attachments%2F000%2FI10394%2FExhibit+H.16b+-+DFA+-+Report+on+the+Real+Estate+Transfer+Tax.pdf",
    read: "2026-12-01",
    dated: "June 21, 2012",
  },
  "ar-code-26-60-105": {
    title: "Arkansas Code 26-60-105, Levy on deeds, instruments, and writings",
    publisher: "FindLaw (copy of the Arkansas Code)",
    url: "https://codes.findlaw.com/ar/title-26-taxation/ar-code-sect-26-60-105/",
    read: "2026-12-01",
    dated: "Current as of March 28, 2024",
    note: "Read through a page-reading tool; the site blocks direct downloads.",
  },
  "usc-3604": {
    title: "42 U.S. Code 3604, Discrimination in the sale or rental of housing",
    publisher: "Legal Information Institute, Cornell Law School",
    url: "https://www.law.cornell.edu/uscode/text/42/3604",
    read: "2026-12-01",
  },
  "usc-3603": {
    title: "42 U.S. Code 3603, Effective dates of certain prohibitions",
    publisher: "Legal Information Institute, Cornell Law School",
    url: "https://www.law.cornell.edu/uscode/text/42/3603",
    read: "2026-12-01",
  },
  hud: {
    title: "Housing Discrimination Under the Fair Housing Act",
    publisher: "U.S. Department of Housing and Urban Development",
    url: "https://www.hud.gov/helping-americans/fair-housing-act-overview",
    read: "2026-12-01",
  },
  "meta-commerce": {
    title: "Commerce Policies",
    publisher: "Meta",
    url: "https://www.facebook.com/policies_center/commerce/",
    read: "2026-12-01",
  },
  "homelight-zillow": {
    title: "How Do I List My Home on Zillow When Selling FSBO?",
    publisher: "HomeLight",
    url: "https://www.homelight.com/blog/how-to-list-my-home-on-zillow/",
    read: "2026-12-01",
    dated: "May 21, 2026",
  },
  "homelight-facebook": {
    title: "Should I List My House For Sale on Facebook Marketplace?",
    publisher: "HomeLight",
    url: "https://www.homelight.com/blog/house-for-sale-facebook-marketplace/",
    read: "2026-12-01",
    dated: "June 25, 2025",
  },
  "homelight-nextdoor": {
    title: "Selling Your House on Nextdoor: What You Need to Know",
    publisher: "HomeLight",
    url: "https://www.homelight.com/blog/selling-a-house-on-nextdoor/",
    read: "2026-12-01",
    dated: "August 29, 2019",
  },
  "zillow-fsbo-support": {
    title: "For Sale By Owner support",
    publisher: "Zillow",
    url: "https://www.zillow.com/posting/for-sale-by-owner-support",
    read: "2026-12-01",
    note: "Zillow blocks automated reading. Wording comes from search results, not the page itself.",
  },
  "ab-fsbo": {
    title: "For Sale By Owner",
    publisher: "Avery & Bryant",
    url: "https://www.averyandbryant.com/fsbo",
    read: "2026-12-01",
  },
  "ab-calculator": {
    title: "Home Value and Net Proceeds Calculator",
    publisher: "Avery & Bryant",
    url: "https://www.averyandbryant.com/home-value-calculator",
    read: "2026-12-01",
  },
};
