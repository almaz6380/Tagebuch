// „Mehr von WellApps“: die anderen Apps desselben Studios (Einstellungen, über
// „Über die App“). Reine Eigenwerbung: kein Werbenetz, kein Tracking, nichts wird
// nachgeladen – die Symbole liegen in assets/wellapps/.
// ⚠ Die Liste wird in allen Apps gleich gepflegt (Reihenfolge, Store-IDs, Texte).
// Neue App: Zeile hier, Symbol <id>.webp (144×144), Kurzzeile `moreApps.lines.<id>`
// in allen 14 Sprachdateien.
import { Platform } from 'react-native';

export const OWN_APP = 'tagebuch';

export type WellApp = {
  id: string;
  /** Anzeigename; `nameKey` = übersetzter Name aus `moreApps`. */
  name: string;
  nameKey?: 'schachName' | 'weltgeschichteName';
  /** App-Store-ID; leer = auf iOS (noch) nicht im Store, wird dort ausgeblendet. */
  ios: string;
  android: string;
  /** Fester Link statt Store (Webportal), gilt für alle. */
  url?: string;
  icon: number;
};

export const WELLAPPS: WellApp[] = [
  { id: 'wellapps', name: 'WELLapps', ios: '', android: '', url: 'https://wellapps.app/', icon: require('../../assets/wellapps/wellapps.webp') },
  { id: 'mahjong', name: 'Mahjong Royale', ios: '6787721454', android: 'com.mahjongroyale.app', icon: require('../../assets/wellapps/mahjong.webp') },
  { id: 'fixthemix', name: 'FixTheMix', ios: '6818787934', android: 'at.gallab.fixthemix', icon: require('../../assets/wellapps/fixthemix.webp') },
  { id: 'anigosha', name: 'Anigosha', ios: '6797757350', android: 'at.gallab.animequiz', icon: require('../../assets/wellapps/anigosha.webp') },
  { id: 'swaply', name: 'Swaply', ios: '6787695557', android: 'at.gallab.swaply', icon: require('../../assets/wellapps/swaply.webp') },
  { id: 'weltgeschichte', name: 'World History', nameKey: 'weltgeschichteName', ios: '6811862606', android: 'de.almaz.weltgeschichte', icon: require('../../assets/wellapps/weltgeschichte.webp') },
  { id: 'watten', name: 'Watten & Schnapsen', ios: '6800774882', android: 'at.doppeldeutsch.karten', icon: require('../../assets/wellapps/watten.webp') },
  { id: 'fullrep', name: 'FullRep', ios: '6788461300', android: 'at.gallab.mypeak', icon: require('../../assets/wellapps/fullrep.webp') },
  { id: 'batak', name: 'Kahvehane Batak', ios: '6845198319', android: 'com.kahvehanebatak.app', icon: require('../../assets/wellapps/batak.webp') },
  { id: 'schach', name: 'Chess University', nameKey: 'schachName', ios: '6846095638', android: 'at.gallab.schach', icon: require('../../assets/wellapps/schach.webp') },
  { id: 'wormattack', name: 'Worm Attack', ios: '6842128809', android: 'io.github.almaz6380.wormattack', icon: require('../../assets/wellapps/wormattack.webp') },
  { id: 'loonpop', name: 'LoonPop', ios: '6818854983', android: 'at.gallab.loonpop', icon: require('../../assets/wellapps/loonpop.webp') },
  { id: 'calcumeter', name: 'Calcumeter', ios: '6821628971', android: 'com.almaz6380.calcumeter', icon: require('../../assets/wellapps/calcumeter.webp') },
];

/** iOS: App oder iPhone/iPad-Browser (iPadOS meldet sich als „MacIntel“ mit Touch). */
export function isIos(): boolean {
  if (Platform.OS === 'ios') return true;
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return false;
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function shownApps(): WellApp[] {
  const ios = isIos();
  return WELLAPPS.filter((a) => a.id !== OWN_APP && (a.url || (ios ? a.ios : a.android)));
}

export function storeUrl(app: WellApp): string {
  if (app.url) return app.url;
  return isIos() ? `https://apps.apple.com/app/id${app.ios}` : `https://play.google.com/store/apps/details?id=${app.android}`;
}
