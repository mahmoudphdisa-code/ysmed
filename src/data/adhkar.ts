export interface DhikrRecord {
  id: string;
  text: string;
  source: string;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string | undefined;
}

export interface AdhkarSettings {
  enabled: boolean; // default: true
  intervalSeconds: number; // default: 30 (range: 5 - 3600)
  displaySeconds: number; // default: 20 (range: 3 - 300)
}

export const DEFAULT_ADHKAR_SETTINGS: AdhkarSettings = {
  enabled: true,
  intervalSeconds: 30,
  displaySeconds: 20,
};

export const FALLBACK_ADHKAR: DhikrRecord[] = [
  {
    id: "fallback-1",
    text: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ",
    source: "صحيح البخاري (6406) وصحيح مسلم (2694)",
    isActive: true,
    sortOrder: 1,
  },
  {
    id: "fallback-2",
    text: "سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ",
    source: "صحيح مسلم (2137)",
    isActive: true,
    sortOrder: 2,
  },
  {
    id: "fallback-3",
    text: "لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ",
    source: "صحيح البخاري (6403) وصحيح مسلم (2691)",
    isActive: true,
    sortOrder: 3,
  },
  {
    id: "fallback-4",
    text: "لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ",
    source: "صحيح البخاري (4205) وصحيح مسلم (2704)",
    isActive: true,
    sortOrder: 4,
  },
  {
    id: "fallback-5",
    text: "أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ",
    source: "صحيح البخاري (6307)",
    isActive: true,
    sortOrder: 5,
  },
  {
    id: "fallback-6",
    text: "اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ ﷺ",
    source: "صحيح مسلم (408)",
    isActive: true,
    sortOrder: 6,
  },
  {
    id: "fallback-7",
    text: "الْحَمْدُ لِلَّهِ حَمْدًا كَثِيرًا طَيِّبًا مُبَارَكًا فِيهِ",
    source: "صحيح البخاري (799) وصحيح مسلم (600)",
    isActive: true,
    sortOrder: 7,
  },
  {
    id: "fallback-8",
    text: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ",
    source: "صحيح البخاري (6405) وصحيح مسلم (2691)",
    isActive: true,
    sortOrder: 8,
  },
  {
    id: "fallback-9",
    text: "لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ",
    source: "سورة الأنبياء: 87",
    isActive: true,
    sortOrder: 9,
  },
  {
    id: "fallback-10",
    text: "حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ",
    source: "سورة آل عمران: 173 / صحيح البخاري (4563)",
    isActive: true,
    sortOrder: 10,
  },
  {
    id: "fallback-11",
    text: "اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا",
    source: "سنن ابن ماجه (925) — حصن المسلم",
    isActive: true,
    sortOrder: 11,
  },
  {
    id: "fallback-12",
    text: "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ",
    source: "سنن الترمذي (3524) — حصن المسلم",
    isActive: true,
    sortOrder: 12,
  },
  {
    id: "fallback-13",
    text: "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ، وَشُكْرِكَ، وَحُسْنِ عِبَادَتِكَ",
    source: "سنن أبي داود (1522) — حصن المسلم",
    isActive: true,
    sortOrder: 13,
  },
  {
    id: "fallback-14",
    text: "رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا",
    source: "صحيح مسلم (34)",
    isActive: true,
    sortOrder: 14,
  },
  {
    id: "fallback-15",
    text: "سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ",
    source: "صحيح مسلم (2726)",
    isActive: true,
    sortOrder: 15,
  },
  {
    id: "fallback-16",
    text: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ",
    source: "سورة البقرة: 201 / صحيح البخاري (6389)",
    isActive: true,
    sortOrder: 16,
  },
  {
    id: "fallback-17",
    text: "اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي",
    source: "سنن الترمذي (3513)",
    isActive: true,
    sortOrder: 17,
  },
  {
    id: "fallback-18",
    text: "لَا إِلَهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ",
    source: "صحيح البخاري (6346) وصحيح مسلم (2730)",
    isActive: true,
    sortOrder: 18,
  },
  {
    id: "fallback-19",
    text: "اللَّهُمَّ اغْفِرْ لِي، وَارْحَمْنِي، وَاهْدِنِي، وَعَافِنِي، وَارْزُقْنِي",
    source: "صحيح مسلم (2697)",
    isActive: true,
    sortOrder: 19,
  },
  {
    id: "fallback-20",
    text: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",
    source: "سورة الفاتحة: 2",
    isActive: true,
    sortOrder: 20,
  },
  {
    id: "fallback-21",
    text: "يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ",
    source: "سنن الترمذي (2140)",
    isActive: true,
    sortOrder: 21,
  },
  {
    id: "fallback-22",
    text: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى",
    source: "صحيح مسلم (2721)",
    isActive: true,
    sortOrder: 22,
  },
  {
    id: "fallback-23",
    text: "أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الْحَيَّ الْقَيُّومَ وَأَتُوبُ إِلَيْهِ",
    source: "سنن أبي داود (1517) والترمذي (3577)",
    isActive: true,
    sortOrder: 23,
  },
  {
    id: "fallback-24",
    text: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ",
    source: "صحيح البخاري (6369)",
    isActive: true,
    sortOrder: 24,
  },
  {
    id: "fallback-25",
    text: "اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ",
    source: "سنن الترمذي (3563)",
    isActive: true,
    sortOrder: 25,
  },
  {
    id: "fallback-26",
    text: "اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ",
    source: "سنن أبي داود (5090) — حصن المسلم",
    isActive: true,
    sortOrder: 26,
  },
  {
    id: "fallback-27",
    text: "بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ",
    source: "سنن أبي داود (5088) والترمذي (3388)",
    isActive: true,
    sortOrder: 27,
  },
  {
    id: "fallback-28",
    text: "رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي",
    source: "سورة طه: 25–26",
    isActive: true,
    sortOrder: 28,
  },
  {
    id: "fallback-29",
    text: "رَبِّ زِدْنِي عِلْمًا",
    source: "سورة طه: 114",
    isActive: true,
    sortOrder: 29,
  },
  {
    id: "fallback-30",
    text: "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً إِنَّكَ أَنْتَ الْوَهَّابُ",
    source: "سورة آل عمران: 8",
    isActive: true,
    sortOrder: 30,
  },
  {
    id: "fallback-31",
    text: "اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ",
    source: "سنن ابن ماجه (3871) — حصن المسلم",
    isActive: true,
    sortOrder: 31,
  },
  {
    id: "fallback-32",
    text: "اللَّهُمَّ مُصَرِّفَ الْقُلُوبِ صَرِّفْ قُلُوبَنَا عَلَى طَاعَتِكَ",
    source: "صحيح مسلم (2654)",
    isActive: true,
    sortOrder: 32,
  },
  {
    id: "fallback-33",
    text: "اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ زَوَالِ نِعْمَتِكَ، وَتَحَوُّلِ عَافِيَتِكَ، وَفُجَاءَةِ نِقْمَتِكَ، وَجَمِيعِ سَخَطِكَ",
    source: "صحيح مسلم (2739)",
    isActive: true,
    sortOrder: 33,
  },
  {
    id: "fallback-34",
    text: "اللَّهُمَّ أَصْلِحْ لِي دِينِي الَّذِي هُوَ عِصْمَةُ أَمْرِي، وَأَصْلِحْ لِي دُنْيَايَ الَّتِي فِيهَا مَعَاشِي",
    source: "صحيح مسلم (2720)",
    isActive: true,
    sortOrder: 34,
  },
  {
    id: "fallback-35",
    text: "سُبْحَانَ اللَّهِ الْعَظِيمِ وَبِحَمْدِهِ",
    source: "سنن الترمذي (3464)",
    isActive: true,
    sortOrder: 35,
  },
  {
    id: "fallback-36",
    text: "اللَّهُ أَكْبَرُ كَبِيرًا، وَالْحَمْدُ لِلَّهِ كَثِيرًا، وَسُبْحَانَ اللَّهِ بُكْرَةً وَأَصِيلًا",
    source: "صحيح مسلم (601)",
    isActive: true,
    sortOrder: 36,
  },
  {
    id: "fallback-37",
    text: "رَبِّ اغْفِرْ لِي وَتُبْ عَلَيَّ إِنَّكَ أَنْتَ التَّوَّابُ الرَّحِيمُ",
    source: "سنن أبي داود (1516) والترمذي (3434)",
    isActive: true,
    sortOrder: 37,
  },
  {
    id: "fallback-38",
    text: "اللَّهُمَّ إِنِّي أَسْأَلُكَ حُبَّكَ، وَحُبَّ مَنْ يُحِبُّكَ، وَالْعَمَلَ الَّذِي يُبَلِّغُنِي حُبَّكَ",
    source: "سنن الترمذي (3490)",
    isActive: true,
    sortOrder: 38,
  },
  {
    id: "fallback-39",
    text: "لَا إِلَهَ إِلَّا اللَّهُ الْمَلِكُ الْحَقُّ الْمُبِينُ",
    source: "صحيح البخاري (تفسير النمل) / حصن المسلم",
    isActive: true,
    sortOrder: 39,
  },
  {
    id: "fallback-40",
    text: "رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ",
    source: "سورة إبراهيم: 41",
    isActive: true,
    sortOrder: 40,
  },
];
