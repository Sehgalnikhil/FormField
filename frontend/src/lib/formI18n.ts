export interface FormLocaleOption {
  value: string;
  label: string;
  nativeLabel: string;
}

export const FORM_LANGUAGES: FormLocaleOption[] = [
  { value: "English", label: "English", nativeLabel: "English" },
  { value: "Spanish", label: "Spanish", nativeLabel: "Español" },
  { value: "French", label: "French", nativeLabel: "Français" },
  { value: "German", label: "German", nativeLabel: "Deutsch" },
  { value: "Portuguese", label: "Portuguese", nativeLabel: "Português" },
  { value: "Japanese", label: "Japanese", nativeLabel: "日本語" },
  { value: "Hindi", label: "Hindi", nativeLabel: "हिन्दी" },
];

export interface FormStrings {
  ok: string;
  submit: string;
  submitting: string;
  pressEnter: string;
  start: string;
  of: string;
  yes: string;
  no: string;
  selectOption: string;
  typeAnswer: string;
  longAnswer: string;
  requiredError: string;
  invalidEmail: string;
  invalidNumber: string;
  invalidUrl: string;
  invalidPhone: string;
  poweredBy: string;
  submitAnother: string;
  defaultEndingTitle: string;
  defaultEndingDesc: string;
  acceptLegal: string;
  declineLegal: string;
  uploadPrompt: string;
}

const LOCALE_MAP: Record<string, FormStrings> = {
  english: {
    ok: "OK",
    submit: "Submit",
    submitting: "Submitting...",
    pressEnter: "press Enter ↵",
    start: "Start",
    of: "of",
    yes: "Yes",
    no: "No",
    selectOption: "Select an option...",
    typeAnswer: "Type your answer here...",
    longAnswer: "Type your detailed answer here...",
    requiredError: "This field is required.",
    invalidEmail: "Please enter a valid email address.",
    invalidNumber: "Please enter a valid number.",
    invalidUrl: "Please enter a valid URL.",
    invalidPhone: "Please enter a valid phone number.",
    poweredBy: "Powered by",
    submitAnother: "Submit another",
    defaultEndingTitle: "Thanks for completing this form!",
    defaultEndingDesc: "Your response has been saved.",
    acceptLegal: "I accept",
    declineLegal: "I don't accept",
    uploadPrompt: "Click to upload a file (max 5 MB)",
  },
  spanish: {
    ok: "Aceptar",
    submit: "Enviar",
    submitting: "Enviando...",
    pressEnter: "pulsa Enter ↵",
    start: "Comenzar",
    of: "de",
    yes: "Sí",
    no: "No",
    selectOption: "Elige una opción...",
    typeAnswer: "Escribe tu respuesta aquí...",
    longAnswer: "Escribe tu respuesta detallada aquí...",
    requiredError: "Este campo es obligatorio.",
    invalidEmail: "Por favor, introduce un correo válido.",
    invalidNumber: "Por favor, introduce un número válido.",
    invalidUrl: "Por favor, introduce una URL válida.",
    invalidPhone: "Por favor, introduce un número de teléfono válido.",
    poweredBy: "Desarrollado por",
    submitAnother: "Enviar otra respuesta",
    defaultEndingTitle: "¡Gracias por completar este formulario!",
    defaultEndingDesc: "Tu respuesta ha sido guardada.",
    acceptLegal: "Acepto",
    declineLegal: "No acepto",
    uploadPrompt: "Haz clic para subir un archivo (máx. 5 MB)",
  },
  french: {
    ok: "Valider",
    submit: "Envoyer",
    submitting: "Envoi...",
    pressEnter: "appuyez sur Entrée ↵",
    start: "Commencer",
    of: "sur",
    yes: "Oui",
    no: "Non",
    selectOption: "Choisissez une option...",
    typeAnswer: "Tapez votre réponse ici...",
    longAnswer: "Tapez votre réponse détaillée ici...",
    requiredError: "Ce champ est obligatoire.",
    invalidEmail: "Veuillez saisir une adresse e-mail valide.",
    invalidNumber: "Veuillez saisir un nombre valide.",
    invalidUrl: "Veuillez saisir une URL valide.",
    invalidPhone: "Veuillez saisir un numéro de téléphone valide.",
    poweredBy: "Propulsé par",
    submitAnother: "Envoyer une autre réponse",
    defaultEndingTitle: "Merci d'avoir rempli ce formulaire !",
    defaultEndingDesc: "Votre réponse a bien été enregistrée.",
    acceptLegal: "J'accepte",
    declineLegal: "Je refuse",
    uploadPrompt: "Cliquez pour importer un fichier (max 5 Mo)",
  },
  german: {
    ok: "OK",
    submit: "Absenden",
    submitting: "Wird gesendet...",
    pressEnter: "drücke Enter ↵",
    start: "Starten",
    of: "von",
    yes: "Ja",
    no: "Nein",
    selectOption: "Option auswählen...",
    typeAnswer: "Geben Sie hier Ihre Antwort ein...",
    longAnswer: "Geben Sie hier Ihre ausführliche Antwort ein...",
    requiredError: "Dieses Feld ist erforderlich.",
    invalidEmail: "Bitte geben Sie eine gültige E-Mail-Adresse ein.",
    invalidNumber: "Bitte geben Sie eine gültige Zahl ein.",
    invalidUrl: "Bitte geben Sie eine gültige URL ein.",
    invalidPhone: "Bitte geben Sie eine gültige Telefonnummer ein.",
    poweredBy: "Bereitgestellt von",
    submitAnother: "Weitere Antwort senden",
    defaultEndingTitle: "Vielen Dank für das Ausfüllen!",
    defaultEndingDesc: "Ihre Antwort wurde gespeichert.",
    acceptLegal: "Ich akzeptiere",
    declineLegal: "Ich lehne ab",
    uploadPrompt: "Klicken zum Hochladen (max. 5 MB)",
  },
  portuguese: {
    ok: "OK",
    submit: "Enviar",
    submitting: "Enviando...",
    pressEnter: "pressione Enter ↵",
    start: "Começar",
    of: "de",
    yes: "Sim",
    no: "Não",
    selectOption: "Escolha uma opção...",
    typeAnswer: "Digite sua resposta aqui...",
    longAnswer: "Digite sua resposta detalhada aqui...",
    requiredError: "Este campo é obrigatório.",
    invalidEmail: "Por favor, insira um e-mail válido.",
    invalidNumber: "Por favor, insira um número válido.",
    invalidUrl: "Por favor, insira um URL válido.",
    invalidPhone: "Por favor, insira um número de telefone válido.",
    poweredBy: "Desenvolvido por",
    submitAnother: "Enviar outra resposta",
    defaultEndingTitle: "Obrigado por preencher este formulário!",
    defaultEndingDesc: "Sua resposta foi salva.",
    acceptLegal: "Aceito",
    declineLegal: "Não aceito",
    uploadPrompt: "Clique para enviar um arquivo (máx. 5 MB)",
  },
  japanese: {
    ok: "OK",
    submit: "送信",
    submitting: "送信中...",
    pressEnter: "Enter ↵ を押す",
    start: "開始",
    of: "/",
    yes: "はい",
    no: "いいえ",
    selectOption: "選択肢を選んでください...",
    typeAnswer: "ここに回答を入力...",
    longAnswer: "詳しい回答を入力してください...",
    requiredError: "この項目は必須です。",
    invalidEmail: "有効なメールアドレスを入力してください。",
    invalidNumber: "有効な数値を入力してください。",
    invalidUrl: "有効なURLを入力してください。",
    invalidPhone: "有効な電話番号を入力してください。",
    poweredBy: "提供:",
    submitAnother: "別の回答を送信",
    defaultEndingTitle: "ご回答ありがとうございました！",
    defaultEndingDesc: "回答が保存されました。",
    acceptLegal: "同意する",
    declineLegal: "同意しない",
    uploadPrompt: "クリックしてファイルをアップロード（最大5MB）",
  },
  hindi: {
    ok: "ठीक है",
    submit: "सबमिट करें",
    submitting: "सबमिट हो रहा है...",
    pressEnter: "Enter ↵ दबाएं",
    start: "शुरू करें",
    of: "में से",
    yes: "हाँ",
    no: "नहीं",
    selectOption: "एक विकल्प चुनें...",
    typeAnswer: "अपना उत्तर यहाँ लिखें...",
    longAnswer: "अपना विस्तृत उत्तर यहाँ लिखें...",
    requiredError: "यह फ़ील्ड आवश्यक है।",
    invalidEmail: "कृपया एक मान्य ईमेल पता दर्ज करें।",
    invalidNumber: "कृपया एक मान्य संख्या दर्ज करें।",
    invalidUrl: "कृपया एक मान्य URL दर्ज करें।",
    invalidPhone: "कृपया एक मान्य फ़ोन नंबर दर्ज करें।",
    poweredBy: "द्वारा संचालित",
    submitAnother: "एक और उत्तर सबमिट करें",
    defaultEndingTitle: "इस फ़ॉर्म को भरने के लिए धन्यवाद!",
    defaultEndingDesc: "आपका उत्तर सहेज लिया गया है।",
    acceptLegal: "मैं सहमत हूँ",
    declineLegal: "मैं असहमत हूँ",
    uploadPrompt: "फ़ाइल अपलोड करने के लिए क्लिक करें (अधिकतम 5 MB)",
  },
};

const ALIAS_MAP: Record<string, string> = {
  english: "english",
  en: "english",
  spanish: "spanish",
  español: "spanish",
  es: "spanish",
  french: "french",
  français: "french",
  fr: "french",
  german: "german",
  deutsch: "german",
  de: "german",
  portuguese: "portuguese",
  português: "portuguese",
  pt: "portuguese",
  japanese: "japanese",
  日本語: "japanese",
  ja: "japanese",
  hindi: "hindi",
  हिन्दी: "hindi",
  hi: "hindi",
};

export function normalizeFormLanguage(lang?: string): string {
  const key = (lang || "English").trim().toLowerCase();
  const canonical = ALIAS_MAP[key] || "english";
  const match = FORM_LANGUAGES.find(
    (l) => l.value.toLowerCase() === canonical
  );
  return match ? match.value : "English";
}

export function getFormStrings(lang?: string): FormStrings {
  const key = (lang || "English").trim().toLowerCase();
  const canonical = ALIAS_MAP[key] || "english";
  return LOCALE_MAP[canonical] || LOCALE_MAP.english;
}
