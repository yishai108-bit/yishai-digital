// ===== The one file to edit for the "is your business ready to sell?" quizzes =====
// Everything that is still a placeholder lives here. Empty string = not set yet.

export const CONFIG = {
  // Yishai's WhatsApp (international format, no +). Results are sent here only when the visitor taps send.
  whatsapp: "972506592011",

  // Quiz 1 (/sell/): the Israeli business broker. Leave name empty until a broker agrees in writing;
  // the page then says "a business broker I work with".
  broker: {
    name: "",
  },

  // Quiz 2 (/sell/online/): referral links. While a link is empty the button goes to the plain site
  // (it still works, but no referral is tracked, so no fee).
  links: {
    empireFlippers: "", // Empire Flippers referral link (application sent 30.12, they approve first)
    acquire: "", // Acquire.com has NO referral link (each founder is submitted on acquire.com/refer-a-business/). Empty = WhatsApp to Yishai, who introduces them.
    flippa: "", // Flippa referral link (Partnerstack; application sent 30.12)
    flippaValuation: "", // Flippa free valuation, with the referral code
    eightFig: "", // 8fig growth funding (only used if features.growOffer is true)
  },

  features: {
    // Not approved yet: adds "I want to grow, not sell" to the online quiz and shows 8fig funding.
    growOffer: false,
  },
};

// Plain fallbacks when a referral link above is empty.
export const FALLBACK = {
  empireFlippers: "https://empireflippers.com/sell-your-site",
  acquire: "https://acquire.com/",
  flippa: "https://flippa.com/",
  flippaValuation: "https://flippa.com/free-valuation",
  eightFig: "https://www.8fig.com/",
};

export function link(key) {
  return CONFIG.links[key] || FALLBACK[key];
}
