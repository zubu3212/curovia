const labels = {
  ACTIVE: ['সক্রিয়', 'Active'],
  INACTIVE: ['নিষ্ক্রিয়', 'Inactive'],
  DRAFT: ['খসড়া', 'Draft'],
  COMPLETED: ['সম্পন্ন', 'Completed'],
  SUPERSEDED: ['প্রতিস্থাপিত', 'Superseded'],
  CANCELLED: ['বাতিল', 'Cancelled'],
  PENDING: ['অপেক্ষমাণ', 'Pending'],
  IN_PROGRESS: ['চলমান', 'In progress'],
  BLOCKED: ['স্থগিত', 'Blocked'],
  NEEDS_CONFIRMATION: ['নিশ্চিত করা প্রয়োজন', 'Needs confirmation'],
  PATHOLOGY: ['প্যাথলজি', 'Pathology'],
  BIOCHEMISTRY: ['বায়োকেমিস্ট্রি', 'Biochemistry'],
  RADIOLOGY: ['রেডিওলজি', 'Radiology'],
  CARDIOLOGY: ['কার্ডিওলজি', 'Cardiology'],
  IMAGING: ['ইমেজিং', 'Imaging'],
  MICROBIOLOGY: ['মাইক্রোবায়োলজি', 'Microbiology'],
  DIAGNOSTIC_CENTER: ['ডায়াগনস্টিক সেন্টার', 'Diagnostic center'],
  HOSPITAL: ['হাসপাতাল', 'Hospital'],
  CLINIC: ['ক্লিনিক', 'Clinic'],
  Dhanmondi: ['ধানমন্ডি', 'Dhanmondi'],
  Mirpur: ['মিরপুর', 'Mirpur'],
  Panthapath: ['পান্থপথ', 'Panthapath'],
  Banani: ['বনানী', 'Banani'],
  Uttara: ['উত্তরা', 'Uttara'],
  Gulshan: ['গুলশান', 'Gulshan'],
  Dhaka: ['ঢাকা', 'Dhaka'],
  Bashundhara: ['বসুন্ধরা', 'Bashundhara'],
  BUDGET_OPTIMIZED: ['সাশ্রয়ী কেয়ার প্ল্যান', 'Lowest-cost care plan'],
  TRAVEL_OPTIMIZED: ['কম যাতায়াতের কেয়ার প্ল্যান', 'Shortest-travel care plan'],
  BALANCED: ['ভারসাম্যপূর্ণ কেয়ার প্ল্যান', 'Balanced care plan'],
  'Curovia Clinical Guide': ['কিউরোভিয়া নির্দেশিকা', 'Curovia Clinical Guide'],
  'Confirmed Care Plan Tasks': ['নিশ্চিত কেয়ার প্ল্যানের কাজ', 'Confirmed Care Plan Tasks'],
  'Provider Verified Tariffs': ['সেন্টারের যাচাই করা মূল্যতালিকা', 'Provider Verified Tariffs'],
  'Care Task Dependency Graph': ['কেয়ার প্ল্যানের কাজের ক্রম', 'Care Task Order'],
  'Care Plan Status': ['কেয়ার প্ল্যানের অবস্থা', 'Care Plan Status'],
  'Verified Diagnostic Provider Catalog': ['যাচাই করা ডায়াগনস্টিক সেন্টারের তালিকা', 'Verified Diagnostic Provider Catalog'],
  'Curovia Plan Summary': ['কিউরোভিয়া প্ল্যানের সারাংশ', 'Curovia Plan Summary'],
  'Medical Safety Protocol': ['চিকিৎসা-নিরাপত্তার নিয়ম', 'Medical Safety Protocol'],
  'Assistant unavailable': ['সহকারী এখন অনুপলব্ধ', 'Assistant unavailable'],
  'Error Handler': ['অ্যাপের বার্তা', 'App message'],
  'মেয়ে': ['মেয়ে', 'Daughter'],
  'ছেলে': ['ছেলে', 'Son'],
  'স্বামী/স্ত্রী': ['স্বামী/স্ত্রী', 'Spouse'],
  'ভাই/বোন': ['ভাই/বোন', 'Sibling'],
  'কেয়ারগিভার': ['কেয়ারগিভার', 'Caregiver'],
  'অন্যান্য': ['অন্যান্য', 'Other'],
  'সময়সূচি শনাক্ত হয়নি। প্রেসক্রিপশন দেখে যোগ করুন।': [
    'সময়সূচি শনাক্ত হয়নি। প্রেসক্রিপশন দেখে যোগ করুন।', 'Schedule not detected. Enter it from the prescription.',
  ],
  'শনাক্ত করা ডোজ প্রেসক্রিপশনের সঙ্গে মিলিয়ে নিন।': [
    'শনাক্ত করা ডোজ প্রেসক্রিপশনের সঙ্গে মিলিয়ে নিন।', 'Check the detected dose against the prescription.',
  ],
  'শনাক্ত করা ওষুধের নাম প্রেসক্রিপশনের সঙ্গে মিলিয়ে নিন।': [
    'শনাক্ত করা ওষুধের নাম প্রেসক্রিপশনের সঙ্গে মিলিয়ে নিন।', 'Check the detected medicine name against the prescription.',
  ],
  'প্রেসক্রিপশন দেখে ওষুধের নাম ও সময়সূচি যাচাই করুন।': [
    'প্রেসক্রিপশন দেখে ওষুধের নাম ও সময়সূচি যাচাই করুন।', 'Check the medicine name and schedule against the prescription.',
  ],
  'চিকিৎসক (প্রেসক্রিপশন অনুযায়ী)': ['চিকিৎসক (প্রেসক্রিপশন অনুযায়ী)', 'Prescribing doctor'],
  'মেডিকেল সেন্টার / হাসপাতাল': ['মেডিকেল সেন্টার / হাসপাতাল', 'Medical center / hospital'],
};

export function displayLabel(t, value) {
  return Object.hasOwn(labels, value) ? t(...labels[value]) : value;
}

export function displayPlanTitle(t, plan) {
  const title = displayLabel(t, plan.planCategory);
  if (!title || title === plan.planCategory) return plan.title;
  const provider = plan.title?.match(/\s+\(.+\)$/)?.[0] ?? '';
  return title + provider;
}

export function displayPlanReason(t, reason) {
  if (reason?.startsWith('Lowest cost option')) {
    return t('তুলনা করা বিকল্পগুলোর মধ্যে এই প্ল্যানে আনুমানিক খরচ সবচেয়ে কম।',
      'This plan has the lowest estimated cost among the options compared.');
  }
  if (reason?.startsWith('Shortest transit burden')) {
    return t('তুলনা করা বিকল্পগুলোর মধ্যে এই প্ল্যানে আনুমানিক যাতায়াতের সময় সবচেয়ে কম।',
      'This plan has the shortest estimated travel time among the options compared.');
  }
  if (reason?.startsWith('Highest overall index')) {
    return t('সেন্টারের রেটিং, খরচ ও যাতায়াত বিবেচনায় এই প্ল্যানের সামগ্রিক স্কোর সবচেয়ে বেশি।',
      'This plan has the highest overall score for center rating, cost, and travel.');
  }
  return reason;
}
