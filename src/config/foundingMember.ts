// Founding Member Offer Configuration
// Admin can easily modify these values without touching components

export const FOUNDING_MEMBER_CONFIG = {
  // Offer Status
  isActive: true,
  maxSlots: 500, // First 500 paid users
  
  // Pricing (in INR)
  foundingPrice: {
    monthly: 49,
    quarterly: 129, // ~₹43/month
    yearly: 499 // ~₹42/month
  },
  
  // Regular prices to show as strikethrough
  regularPrice: {
    monthly: 199,
    quarterly: 549,
    yearly: 1999
  },
  
  // Discount percentage labels
  discountPercent: {
    monthly: 75, // 75% off
    quarterly: 77, // 77% off  
    yearly: 75 // 75% off
  },
  
  // Offer expiry (optional - set to null for unlimited time)
  expiryDate: null as Date | null, // e.g., new Date('2024-12-31')
  
  // UI Text
  bannerText: {
    en: "🎉 Founding Member Offer - First 500 Students Only!",
    hi: "🎉 फाउंडिंग मेंबर ऑफर - सिर्फ पहले 500 छात्रों के लिए!"
  },
  
  badgeText: {
    en: "Limited Slots",
    hi: "सीमित स्लॉट"
  },
  
  ctaText: {
    en: "Claim Founding Member Price",
    hi: "फाउंडिंग मेंबर कीमत पाएं"
  }
};

// Referral Reward Configuration
export const REFERRAL_CONFIG = {
  // Reward rules
  rewardType: 'free_month', // 'free_month' or 'days'
  friendsRequired: 2, // 2 paid friends = 1 free month
  
  // If rewardType is 'days'
  daysPerReferral: 15, // Days awarded per successful paid referral
  
  // If rewardType is 'free_month'
  monthsPerReward: 1, // 1 free month after 2 paid referrals
  
  // Duplicate prevention
  preventSelfReferral: true,
  preventDuplicateDevice: true,
  minimumPaymentAmount: 49, // Minimum payment to count as valid referral
  
  // Reward unlock condition
  referralMustCompletePaidPlan: true, // Friend must pay first
  
  // Share message templates
  shareMessage: {
    whatsapp: {
      en: "I'm preparing for competitive exams with StudyPlanner+ 📚\n\nIt has AI study plans, daily quizzes, mock tests & instant doubt solving.\n\nJoin with my link and I'll get 1 free month! 🎁\n\n",
      hi: "मैं StudyPlanner+ से प्रतियोगी परीक्षाओं की तैयारी कर रहा हूँ 📚\n\nइसमें AI स्टडी प्लान, डेली क्विज़, मॉक टेस्ट और तुरंत डाउट सॉल्विंग है।\n\nमेरे लिंक से जुड़ें और मुझे 1 महीना फ्री मिलेगा! 🎁\n\n"
    },
    telegram: {
      en: "📚 Check out StudyPlanner+ for exam prep!\n\nAI-powered study plans + daily practice\nUse my referral link: ",
      hi: "📚 परीक्षा तैयारी के लिए StudyPlanner+ देखें!\n\nAI-पावर्ड स्टडी प्लान + दैनिक अभ्यास\nमेरा रेफरल लिंक: "
    }
  }
};

// Helper function to check if founding offer is still available
export function isFoundingOfferAvailable(currentPaidUsers: number): boolean {
  if (!FOUNDING_MEMBER_CONFIG.isActive) return false;
  if (currentPaidUsers >= FOUNDING_MEMBER_CONFIG.maxSlots) return false;
  
  if (FOUNDING_MEMBER_CONFIG.expiryDate) {
    if (new Date() > FOUNDING_MEMBER_CONFIG.expiryDate) return false;
  }
  
  return true;
}

// Helper to get remaining slots
export function getRemainingSlots(currentPaidUsers: number): number {
  return Math.max(0, FOUNDING_MEMBER_CONFIG.maxSlots - currentPaidUsers);
}

// Helper to calculate discount amount
export function getDiscountAmount(plan: 'monthly' | 'quarterly' | 'yearly'): number {
  return FOUNDING_MEMBER_CONFIG.regularPrice[plan] - FOUNDING_MEMBER_CONFIG.foundingPrice[plan];
}
