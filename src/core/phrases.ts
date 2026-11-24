import { labelOf } from './landmarks'
import type { Depth, Hazard, Lang, PhraseKey } from './types'

const lines: Record<PhraseKey, Record<Lang, string>> = {
  greeting: {
    hi: 'पानी खबर में आपका स्वागत है। रिपोर्ट करनी है या रास्ता पूछना है?',
    gu: 'પાણી ખબરમાં આપનું સ્વાગત છે. જાણ કરવી છે કે રસ્તો પૂછવો છે?',
    en: 'Welcome to Paani Khabar. Would you like to report a hazard or ask about a route?',
  },
  didnt_catch: {
    hi: 'माफ़ कीजिए, समझ नहीं आया। लैंडमार्क फिर से बोलें।',
    gu: 'માફ કરશો, સમજાયું નહીં. સ્થળનું નામ ફરી કહો.',
    en: 'I missed that. Please repeat the landmark.',
  },
  ask_landmark: {
    hi: 'किस जगह पर?',
    gu: 'કઈ જગ્યાએ?',
    en: 'Which landmark is it near?',
  },
  ask_hazard: {
    hi: 'वहाँ क्या खतरा है?',
    gu: 'ત્યાં શું જોખમ છે?',
    en: 'What hazard did you see?',
  },
  ask_depth: {
    hi: 'पानी कितना गहरा है?',
    gu: 'પાણી કેટલું ઊંડું છે?',
    en: 'How deep is the water?',
  },
  read_back: {
    hi: '{landmark} के पास {hazard}। सही है?',
    gu: '{landmark} પાસે {hazard}. બરાબર છે?',
    en: 'Near {landmark}, {hazard}. Is that correct?',
  },
  thanks_logged: {
    hi: 'धन्यवाद। आपकी रिपोर्ट दर्ज हो गई।',
    gu: 'આભાર. તમારી જાણ નોંધાઈ ગઈ છે.',
    en: 'Thank you. Your report has been recorded.',
  },
  offer_callback: {
    hi: 'क्या मैं बीस मिनट बाद फिर पूछूँ?',
    gu: 'શું હું વીસ મિનિટ પછી ફરી પૂછું?',
    en: 'May I call back in twenty minutes to check?',
  },
  callback_prompt: {
    hi: 'क्या {landmark} पर अभी भी खतरा है? हाँ या ना बोलें।',
    gu: 'શું {landmark} પાસે હજી જોખમ છે? હા કે ના કહો.',
    en: 'Is the hazard still there near {landmark}? Say yes or no.',
  },
  ask_start: {
    hi: 'आप अभी कहाँ हैं?',
    gu: 'તમે અત્યારે ક્યાં છો?',
    en: 'Where are you starting from?',
  },
  ask_destination: {
    hi: 'आपको कहाँ जाना है?',
    gu: 'તમારે ક્યાં જવું છે?',
    en: 'Where are you heading?',
  },
  pick_candidate: {
    hi: 'कौन सी जगह? {options}',
    gu: 'કઈ જગ્યા? {options}',
    en: 'Which place did you mean? {options}',
  },
  silence_reprompt: {
    hi: 'क्या आप फिर बोल सकते हैं?',
    gu: 'તમે ફરી બોલી શકશો?',
    en: 'Could you say that again?',
  },
  wire_warning: {
    hi: 'दूर रहें, तार को हाथ मत लगाएँ।',
    gu: 'દૂર રહો, તારને હાથ ન લગાડશો.',
    en: 'Stay away. Do not touch the wire.',
  },
  answer: { hi: '{text}', gu: '{text}', en: '{text}' },
  goodbye: {
    hi: 'ध्यान से जाइए।',
    gu: 'ધ્યાનથી જજો.',
    en: 'Take care on your way.',
  },
}
const names: Record<Hazard | Depth, [string, string, string]> = {
  waterlogging: ['waterlogging', 'जलभराव', 'પાણી ભરાયું છે'],
  flooded_underpass: [
    'flooded underpass',
    'अंडरपास में पानी',
    'અંડરપાસમાં પાણી',
  ],
  open_manhole: ['open manhole', 'खुला मैनहोल', 'ખુલ્લું મેનહોલ'],
  fallen_wire: ['fallen wire', 'गिरा हुआ तार', 'પડેલો તાર'],
  blocked_drain: ['blocked drain', 'बंद नाली', 'બંધ ગટર'],
  ankle: ['ankle-deep', 'टखने तक', 'ઘૂંટી સુધી'],
  knee: ['knee-deep', 'घुटने तक', 'ઘૂંટણ સુધી'],
  waist: ['waist-deep', 'कमर तक', 'કમર સુધી'],
  vehicle_stuck: ['vehicle stuck', 'गाड़ी फँसी', 'વાહન ફસાયું'],
}
export function label(value: Hazard | Depth, lang: Lang = 'en') {
  return names[value][{ en: 0, hi: 1, gu: 2 }[lang]]
}
export function phrase(
  key: PhraseKey,
  lang: Lang,
  params: Record<string, string | number> = {},
) {
  if (key === 'answer') return String(params.text ?? '')
  return lines[key][lang]
    .replace(/\{(\w+)\}/g, (_, k: string) => {
      const v = String(params[k] ?? '')
      if (k === 'landmark') return labelOf(v, lang)
      return (k === 'depth' || k === 'hazard') && Object.hasOwn(names, v)
        ? label(v as Depth | Hazard, lang)
        : v
    })
    .replace(/ +([.।?])/g, '$1')
}
