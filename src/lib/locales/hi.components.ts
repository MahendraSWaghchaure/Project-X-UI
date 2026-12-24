import type { enComponents } from './en.components';
import type { Translations } from './types';

/** Hindi strings: components area. Typed against the English tree so a missing key fails the build. */
export const hiComponents: Translations<typeof enComponents> = {
  ui: {
    dismiss: 'हटाएँ',
  },
  shell: {
    language: 'भाषा',
    closeMenu: 'मेनू बंद करें',
    openMenu: 'मेनू खोलें',
    trackBusLive: 'बस को लाइव ट्रैक करें',
    trackBus: 'बस ट्रैक करें',
    accountMenu: 'खाता मेनू',
    offline: 'आप ऑफ़लाइन हैं। आखिरी बार लोड की गई जानकारी दिखाई जा रही है।',
    more: 'और',
    pullToRefresh: 'रीफ़्रेश करने के लिए नीचे खींचें',
    releaseToRefresh: 'रीफ़्रेश करने के लिए छोड़ें',
    refreshing: 'रीफ़्रेश हो रहा है…',
    primaryTabs: 'मुख्य भाग',
  },
  geo: {
    country: 'देश',
    state: 'राज्य',
    region: 'क्षेत्र',
    district: 'ज़िला',
    allCountries: 'सभी देश',
    allStates: 'सभी राज्य',
    allRegions: 'सभी क्षेत्र',
    allDistricts: 'सभी ज़िले',
    allCustom: 'सभी {{label}}',
    searchInstead: 'खोजें',
    searchPlaceholder: 'जैसे पुणे',
    noMatch: '"{{query}}" से मेल खाता कोई {{label}} नहीं मिला',
    searchFailed: 'खोज विफल रही',
    clearFilters: 'फ़िल्टर हटाएँ',
    filterByRoute: 'रूट के अनुसार फ़िल्टर करें',
    allRoutes: 'सभी रूट',
    location: 'स्थान',
    pinned: '{{lat}}, {{lng}} पर पिन किया गया - बदलने के लिए क्लिक करें।',
    clickToPin: 'पिन लगाने के लिए नक्शे पर क्लिक करें।',
  },
  photoUpload: {
    addPhoto: 'फ़ोटो जोड़ें',
    changePhoto: 'फ़ोटो बदलें',
    removePhoto: 'फ़ोटो हटाएँ',
    invalidType: 'केवल JPEG, PNG, या WebP इमेज की अनुमति है',
    tooLarge: 'फ़ोटो 3MB या उससे छोटी होनी चाहिए',
    uploadFailed: 'फ़ोटो अपलोड नहीं हो सकी',
    removeFailed: 'फ़ोटो हटाई नहीं जा सकी',
    loadFailed: 'फ़ोटो लोड नहीं हो सकी',
  },
};
