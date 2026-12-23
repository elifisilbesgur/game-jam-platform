// E-posta şablonları (saf fonksiyonlar, birim testli).
// - Şablonu organizatör düzenler; değişkenler {{ad}} biçimindedir.
// - Yalnızca listede olan değişkenler kabul edilir; bilinmeyen değişkenli şablon kaydedilmez.
// - Değerler metne olduğu gibi, HTML'e kaçışlanarak yazılır. Şablonun kendisi de HTML olarak
//   yorumlanmaz: organizatör ya da kullanıcı e-postaya etiket veya betik ekleyemez.

import { escapeHtml } from "@/lib/mail/mailer";

export const TEMPLATE_VARIABLES = {
  ad: "Alıcının adı",
  etkinlik: "Etkinlik adı",
  baslik: "Duyuru ya da hatırlatma başlığı",
  mesaj: "Duyuru metni",
  baglanti: "İlgili sayfanın bağlantısı",
  tarih: "İlgili tarih (son gün, oturum saati...)",
  belge_no: "Belge numarası",
} as const;

export type TemplateVariable = keyof typeof TEMPLATE_VARIABLES;
export type TemplateValues = Partial<Record<TemplateVariable, string>>;

export const TEMPLATE_DEFAULTS = {
  announcement: {
    label: "Duyuru",
    subject: "{{etkinlik}}: {{baslik}}",
    body: "Merhaba {{ad}},\n\n{{mesaj}}\n\nAyrıntılar: {{baglanti}}",
  },
  "reminder.application_deadline": {
    label: "Hatırlatma: başvurunun son günü",
    subject: "{{etkinlik}} başvuruları yakında kapanıyor",
    body: "Merhaba {{ad}},\n\n{{etkinlik}} başvuruları {{tarih}} tarihinde kapanıyor. Henüz başvurmadıysanız: {{baglanti}}",
  },
  "reminder.invite_expiring": {
    label: "Hatırlatma: kabul onayının son tarihi",
    subject: "{{etkinlik}}: katılımınızı onaylamayı unutmayın",
    body: "Merhaba {{ad}},\n\nKabul davetinizin süresi {{tarih}} tarihinde doluyor. Davet bağlantısı e-postanızdadır; panelden de durumunuzu görebilirsiniz: {{baglanti}}",
  },
  "reminder.training_upcoming": {
    label: "Hatırlatma: yaklaşan eğitim",
    subject: "{{etkinlik}}: yarın eğitim var — {{baslik}}",
    body: "Merhaba {{ad}},\n\n“{{baslik}}” oturumu {{tarih}} tarihinde başlıyor. Program: {{baglanti}}",
  },
  "reminder.submission_deadline": {
    label: "Hatırlatma: teslim son tarihi",
    subject: "{{etkinlik}}: oyun teslimine son 24 saat",
    body: "Merhaba {{ad}},\n\nOyun teslimi {{tarih}} tarihinde kapanıyor. Jüriye gidecek sürümü kesinleştirmeyi unutmayın: {{baglanti}}",
  },
  "reminder.jury_missing": {
    label: "Hatırlatma: eksik jüri değerlendirmesi",
    subject: "{{etkinlik}}: değerlendirmeniz bekleniyor",
    body: "Merhaba {{ad}},\n\nSize atanan oyunlardan onaylamadığınız değerlendirmeler var: {{baglanti}}",
  },
  "reminder.absence_warning": {
    label: "Uyarı: devamsızlık",
    subject: "{{etkinlik}}: devam durumunuz",
    body: "Merhaba {{ad}},\n\n{{mesaj}}\n\nDevam durumunuzu panelinizden takip edebilirsiniz: {{baglanti}}",
  },
  "application.received": {
    label: "Başvuru alındı",
    subject: "{{etkinlik}}: başvurunuz alındı",
    body: "Merhaba {{ad}},\n\n{{etkinlik}} için başvurunuz alındı. Başvuru süresi bitene kadar bilgilerinizi güncelleyebilirsiniz.\n\nBaşvurunuzun durumunu panelinizden takip edebilirsiniz: {{baglanti}}",
  },
  "application.accepted": {
    label: "Başvuru sonucu: kabul",
    subject: "{{etkinlik}}: kabul edildiniz",
    body: "Merhaba {{ad}},\n\nTebrikler! {{etkinlik}} etkinliğine kabul edildiniz. Katılımınızı {{tarih}} tarihine kadar onaylamanız gerekiyor; onaylanmayan yer yedek adaya verilir.\n\nCevabınızı buradan verin: {{baglanti}}",
  },
  "application.reserve": {
    label: "Başvuru sonucu: yedek",
    subject: "{{etkinlik}}: yedek listedesiniz",
    body: "Merhaba {{ad}},\n\n{{etkinlik}} için yedek listedesiniz. Bir yer boşalırsa size e-postayla haber verilecek.\n\nDurumunuz: {{baglanti}}",
  },
  "application.rejected": {
    label: "Başvuru sonucu: ret",
    subject: "{{etkinlik}}: başvuru sonucu",
    body: "Merhaba {{ad}},\n\n{{etkinlik}} için yaptığınız başvuru bu dönem kabul edilmedi. İlginiz için teşekkür ederiz; sonraki etkinliklerde başvurunuz öncelikli değerlendirilir.",
  },
  "training.changed": {
    label: "Eğitim programı değişti",
    subject: "{{etkinlik}}: eğitim programı değişti",
    body: "Merhaba {{ad}},\n\n“{{baslik}}” oturumunda değişiklik var: {{mesaj}}\n\nGüncel program: {{baglanti}}",
  },
  "jam.theme_revealed": {
    label: "Jam teması açıklandı",
    subject: "{{etkinlik}}: Jam teması açıklandı!",
    body: "Merhaba {{ad}},\n\nJam teması: {{baslik}}\n\nAyrıntılar ve geri sayım: {{baglanti}}",
  },
  "certificate.issued": {
    label: "Belge düzenlendi",
    subject: "{{etkinlik}}: belgeniz hazır",
    body: "Merhaba {{ad}},\n\n{{baslik}} belgeniz düzenlendi (No: {{belge_no}}). Belgelerinizi buradan indirebilirsiniz: {{baglanti}}",
  },
} as const;

export type TemplateKey = keyof typeof TEMPLATE_DEFAULTS;

export const TEMPLATE_KEYS = Object.keys(TEMPLATE_DEFAULTS) as TemplateKey[];

/** Bu şablonların metninde bulunması gereken değişkenler: kabul e-postasında davet bağlantısı olmazsa aday cevap veremez. */
export const REQUIRED_VARIABLES: Partial<Record<TemplateKey, readonly TemplateVariable[]>> = {
  "application.accepted": ["baglanti"],
};

/** Metinde eksik olan zorunlu değişkenler. */
export function missingVariables(key: TemplateKey, body: string): TemplateVariable[] {
  const used = new Set([...body.matchAll(PATTERN)].map((m) => m[1]));
  return (REQUIRED_VARIABLES[key] ?? []).filter((v) => !used.has(v));
}

const PATTERN = /\{\{\s*([a-zA-Z_]+)\s*\}\}/g;

/** "constructor" gibi nesne özellikleri değişken sayılmasın diye yalnızca kendi anahtarlarına bakılır. */
const isVariable = (name: string): name is TemplateVariable => Object.hasOwn(TEMPLATE_VARIABLES, name);

/** Şablonda kullanılmış ama izin verilmeyen değişkenler. */
export function unknownVariables(template: string): string[] {
  const found = new Set<string>();
  for (const match of template.matchAll(PATTERN)) {
    if (!isVariable(match[1])) found.add(match[1]);
  }
  return [...found];
}

/** Düz metin: değişkenler yerine konur, bilinmeyen ya da boş değişken boş metin olur. */
export function renderText(template: string, values: TemplateValues): string {
  return template.replace(PATTERN, (_, name: string) => (isVariable(name) ? (values[name] ?? "") : ""));
}

/** HTML: önce metin oluşturulur, sonra tamamı kaçışlanır; satır sonları <br> olur. */
export function renderHtml(template: string, values: TemplateValues): string {
  return escapeHtml(renderText(template, values)).replace(/\r?\n/g, "<br>");
}

/** Sistemin verdiği {{baglanti}} adresini tıklanabilir yapar. Yalnızca http(s) adresleri bağlantıya dönüşür. */
function linkify(html: string, url: string | undefined): string {
  if (!url || !/^https?:\/\//.test(url)) return html;
  const safe = escapeHtml(url);
  return html.split(safe).join(`<a href="${safe}">${safe}</a>`);
}

export function renderEmail(template: { subject: string; body: string }, values: TemplateValues) {
  return {
    // Konu satırına satır sonu girmesin (başlık enjeksiyonu).
    subject: renderText(template.subject, values).replace(/[\r\n]+/g, " ").slice(0, 200),
    text: renderText(template.body, values),
    html: linkify(renderHtml(template.body, values), values.baglanti),
  };
}
