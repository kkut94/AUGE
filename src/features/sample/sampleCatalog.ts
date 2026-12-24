/**
 * SAMPLE DATA — stand-in for the list of installed apps that the Android
 * package manager will provide in Phase 5. Never shown without a SampleDataNotice.
 */
export type CatalogApp = { packageName: string; appName: string; category: 'Social' | 'Video' | 'Games' | 'News' | 'Messaging' };

export const sampleCatalog: CatalogApp[] = [
  { packageName: 'com.instagram.android', appName: 'Instagram', category: 'Social' },
  { packageName: 'com.zhiliaoapp.musically', appName: 'TikTok', category: 'Video' },
  { packageName: 'com.snapchat.android', appName: 'Snapchat', category: 'Social' },
  { packageName: 'com.google.android.youtube', appName: 'YouTube', category: 'Video' },
  { packageName: 'com.facebook.katana', appName: 'Facebook', category: 'Social' },
  { packageName: 'com.twitter.android', appName: 'X', category: 'Social' },
  { packageName: 'com.reddit.frontpage', appName: 'Reddit', category: 'News' },
  { packageName: 'com.netflix.mediaclient', appName: 'Netflix', category: 'Video' },
  { packageName: 'com.whatsapp', appName: 'WhatsApp', category: 'Messaging' },
  { packageName: 'com.pinterest', appName: 'Pinterest', category: 'Social' },
  { packageName: 'com.supercell.clashofclans', appName: 'Clash of Clans', category: 'Games' },
  { packageName: 'com.king.candycrushsaga', appName: 'Candy Crush Saga', category: 'Games' },
];
