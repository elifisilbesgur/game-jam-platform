// İşlem kayıtlarının okunur adları ve filtre grupları (saf fonksiyonlar).

/** Filtre: seçilen konunun kayıtları, işlem kodunun başındaki bu öneklerle bulunur. */
export const AUDIT_GROUPS = {
  etkinlik: { label: "Etkinlik, ayar ve roller", prefixes: ["event."] },
  basvuru: { label: "Başvuru ve kabul", prefixes: ["application.", "application_form."] },
  egitim: { label: "Eğitim ve yoklama", prefixes: ["training.", "attendance."] },
  hakedis: { label: "Hakediş ve bütçe", prefixes: ["payout.", "budget.", "equipment.", "catering.", "tasks."] },
  takim: { label: "Takım ve Game Jam", prefixes: ["teams.", "workspace.", "creative.", "jam.", "support."] },
  oyun: { label: "Oyun, jüri ve oylama", prefixes: ["game.", "jury.", "awards.", "vote."] },
  iletisim: { label: "Duyuru, şablon ve galeri", prefixes: ["announcement.", "email.", "gallery."] },
  belge: { label: "Belgeler", prefixes: ["certificates."] },
  hesap: { label: "Hesap ve sistem", prefixes: ["user.", "catalog.", "retention."] },
} as const;

export type AuditGroup = keyof typeof AUDIT_GROUPS;

export function parseAuditGroup(value: unknown): AuditGroup | null {
  return typeof value === "string" && Object.hasOwn(AUDIT_GROUPS, value) ? (value as AuditGroup) : null;
}

const LABELS: Record<string, string> = {
  "event.created": "Etkinlik oluşturuldu",
  "event.copied": "Etkinlik kopyalandı",
  "event.updated": "Etkinlik bilgileri değişti",
  "event.status_changed": "Etkinliğin durumu değişti",
  "event.settings_updated": "Ayarlar değişti",
  "event.scoring_updated": "Aday puanlama ayarları değişti",
  "event.phases_updated": "Takvim değişti",
  "event.role_assigned": "Rol verildi",
  "event.role_removed": "Rol kaldırıldı",
  "event.theme_saved": "Tema taslağı kaydedildi",
  "event.theme_published": "Tema yayınlandı",
  "application.submitted": "Başvuru yapıldı",
  "application.updated": "Başvuru güncellendi",
  "application.reviewed": "Aday puanlandı",
  "application.accept": "Aday kabul edildi",
  "application.reserve": "Aday yedeğe alındı",
  "application.reject": "Aday reddedildi",
  "application.confirmed": "Katılım onaylandı",
  "application.declined": "Davet reddedildi",
  "application.expired": "Davetin süresi doldu",
  "application.withdrawn": "Kişi ayrıldı",
  "application.participant_removed": "Katılımcı çıkarıldı",
  "application.student_verified": "Öğrencilik onaylandı",
  "application.student_unverified": "Öğrencilik onayı kaldırıldı",
  "application_form.required_updated": "Zorunlu alanlar değişti",
  "training.created": "Eğitim oturumu eklendi",
  "training.updated": "Eğitim oturumu değişti",
  "training.deleted": "Eğitim oturumu silindi",
  "payout.actual_recorded": "Gerçekleşen süre girildi",
  "payout.approved": "Hakediş onaylandı",
  "payout.adjusted": "Hakediş düzeltildi",
  "payout.paid": "Hakediş ödendi",
  "payout.rate_added": "Ücret tarifesi eklendi",
  "teams.applied": "Takımlar kuruldu",
  "teams.member_added": "Takıma üye eklendi",
  "teams.member_moved": "Üye takım değiştirdi",
  "teams.member_removed": "Üye takımdan çıkarıldı",
  "jam.theme_saved": "Jam teması kaydedildi",
  "jam.deadline_extended": "Teslim süresi uzatıldı",
  "game.finalized": "Oyun kesin teslim edildi",
  "game.published": "Oyun yayınlandı",
  "game.version_added": "Oyuna sürüm eklendi",
  "jury.criteria_saved": "Jüri kriterleri değişti",
  "jury.evaluation_submitted": "Jüri değerlendirmesi onaylandı",
  "awards.winner_set": "Ödül sahibi seçildi",
  "announcement.created": "Duyuru oluşturuldu",
  "announcement.cancelled": "Duyuru iptal edildi",
  "email.template_saved": "E-posta metni değişti",
  "email.template_reset": "E-posta metni varsayılana döndü",
  "certificates.defined": "Belgeler tanımlandı",
  "certificates.revoked": "Belge iptal edildi",
  "user.create": "Hesap açıldı",
  "user.activated_by_link": "Hesap etkinleştirildi",
  "user.activation_resent": "Etkinleştirme bağlantısı yenilendi",
  "user.activate": "Hesap yeniden etkinleştirildi",
  "user.deactivate": "Hesap pasifleştirildi",
  "user.password_changed": "Şifre değiştirildi",
  "user.password_reset": "Şifre sıfırlandı",
  "user.password_reset_requested": "Şifre sıfırlama istendi",
  "user.profile.update": "Profil güncellendi",
  "retention.purged": "Süresi dolan veriler silindi",
};

/** Adı tanımlı olmayan işlem, koduyla gösterilir (kayıt gizlenmez). */
export function auditLabel(action: string): string {
  return Object.hasOwn(LABELS, action) ? LABELS[action] : action;
}
