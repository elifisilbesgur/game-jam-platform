#!/usr/bin/env bash
# Google Cloud Run kurulumu. Cloud Shell'de (https://shell.cloud.google.com) depo klasöründen çalıştırılır.
#
#   bash scripts/google-cloud.sh hazirla      servisleri açar, site adreslerini yazar
#   bash scripts/google-cloud.sh ayarla       veritabanı, depo ve e-posta bilgilerini sorar, Secret Manager'a koyar
#   bash scripts/google-cloud.sh yayinla      imajı derler, migrasyonları uygular, siteyi ve zamanlayıcıyı kurar
#   bash scripts/google-cloud.sh ornek-veri   demo hesapları ve örnek etkinlikleri yükler (ilk kurulumda bir kez)
#   bash scripts/google-cloud.sh butce        bütçe uyarısı kurar
#   bash scripts/google-cloud.sh hep-acik     en az bir sunucu hep açık kalır
#   bash scripts/google-cloud.sh uyuyan       boşken kapanır (deneme kredisi bitmeden önce)
#   bash scripts/google-cloud.sh durum        adresleri ve sağlık kontrolünü gösterir
#
# Her adım yeniden çalıştırılabilir. Gizli değerler ekrana ya da dosyaya yazılmaz.
set -euo pipefail
cd "$(dirname "$0")/.."

REGION=europe-west1
APP=gamejam
GAMES=gamejam-oyun
REPO=gamejam
# Tek özel kova yeter: anahtarlar türe göre ayrı ön ek ve rastgele ad taşır, erişimi uygulama denetler.
BUCKET=gamejam-dosyalar
RUNTIME=gamejam-calisma
BUILDER=gamejam-derleme
SECRETS=(DATABASE_URL S3_ACCESS_KEY S3_SECRET_KEY SMTP_PASS QR_SECRET GAME_TOKEN_SECRET CRON_SECRET DEMO_PASSWORD)

fail() { echo "HATA: $*" >&2; exit 1; }

PROJECT=$(gcloud config get-value project 2>/dev/null || true)
[ -n "$PROJECT" ] && [ "$PROJECT" != "(unset)" ] || fail "Proje seçili değil. Önce: gcloud config set project PROJE_KIMLIGI"
NUMBER=$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')
APP_URL="https://$APP-$NUMBER.$REGION.run.app"
GAMES_ORIGIN="https://$GAMES-$NUMBER.$REGION.run.app"
RUNTIME_SA="$RUNTIME@$PROJECT.iam.gserviceaccount.com"
BUILDER_SA="$BUILDER@$PROJECT.iam.gserviceaccount.com"
IMAGE_BASE="$REGION-docker.pkg.dev/$PROJECT/$REPO/uygulama"

secret_name() { echo "gamejam-$(echo "$1" | tr 'A-Z_' 'a-z-')"; }
has_secret() { [ -n "$(gcloud secrets versions list "$(secret_name "$1")" --filter='state=ENABLED' --limit=1 --format='value(name)' 2>/dev/null)" ]; }

# Değer standart girdiden okunur, komut satırında görünmez.
put_secret() {
  local name; name=$(secret_name "$1")
  gcloud secrets describe "$name" >/dev/null 2>&1 || gcloud secrets create "$name" --replication-policy=automatic --quiet
  printf '%s' "$2" | gcloud secrets versions add "$name" --data-file=- --quiet >/dev/null
}

# Gizli olmayan ayarlar da yeniden kurulumda sorulmasın diye Secret Manager'daki tek kayıtta durur.
CONFIG_KEYS=(S3_ENDPOINT SMTP_HOST SMTP_PORT SMTP_USER MAIL_FROM)
load_config() {
  has_secret CONFIG || fail "Önce şunu çalıştır: bash scripts/google-cloud.sh ayarla"
  local line key
  while IFS= read -r line; do
    key=${line%%=*}
    case " ${CONFIG_KEYS[*]} " in *" $key "*) printf -v "$key" '%s' "${line#*=}" ;; esac
  done < <(gcloud secrets versions access latest --secret="$(secret_name CONFIG)"; echo)
}

ask() { # ask DEĞİŞKEN "soru" [varsayılan]
  local answer
  read -r -p "$2${3:+ [$3]}: " answer
  printf -v "$1" '%s' "$(printf '%s' "${answer:-${3:-}}" | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
}
ask_hidden() { # Yazılan görünmez; kayıtlı değer varsa Enter onu korur.
  local answer hint=""
  has_secret "$1" && hint=" (Enter: kayıtlı değer kalsın)"
  read -r -s -p "$2$hint: " answer; echo
  printf -v "$1" '%s' "$(printf '%s' "$answer" | tr -d '\r\n' | sed 's/^[[:space:]]*//;s/[[:space:]]*$//')"
  [ -n "${!1}" ] || [ -n "$hint" ] || fail "Bu değer boş bırakılamaz. Komutu yeniden çalıştır."
}

hazirla() {
  [ "$(gcloud billing projects describe "$PROJECT" --format='value(billingEnabled)')" = "True" ] || fail "Bu projeye faturalandırma hesabı bağlı değil."
  echo "Servisler açılıyor (1-2 dakika)..."
  gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
    secretmanager.googleapis.com cloudscheduler.googleapis.com iam.googleapis.com billingbudgets.googleapis.com --quiet
  gcloud artifacts repositories describe "$REPO" --location="$REGION" >/dev/null 2>&1 ||
    gcloud artifacts repositories create "$REPO" --repository-format=docker --location="$REGION" --quiet
  local sa
  for sa in "$RUNTIME" "$BUILDER"; do
    gcloud iam service-accounts describe "$sa@$PROJECT.iam.gserviceaccount.com" >/dev/null 2>&1 ||
      gcloud iam service-accounts create "$sa" --quiet
  done
  # Yeni hesabın görünür olması birkaç saniye sürebilir.
  local i
  for i in 1 2 3 4 5 6; do
    gcloud projects add-iam-policy-binding "$PROJECT" --member="serviceAccount:$BUILDER_SA" \
      --role=roles/cloudbuild.builds.builder --condition=None --quiet >/dev/null 2>&1 && break
    [ "$i" = 6 ] && fail "Derleme hesabına izin verilemedi. Bir dakika sonra yeniden dene."
    sleep 10
  done
  echo
  echo "Hazır. Site adresin:  $APP_URL"
  echo "Oyun adresin:         $GAMES_ORIGIN"
}

ayarla() {
  echo "Gizli değerleri yapıştırdığında ekranda görünmez; yapıştırıp Enter'a bas."
  ask_hidden DATABASE_URL "Neon bağlantı adresi (postgresql://...)"
  if [ -n "$DATABASE_URL" ]; then
    case "$DATABASE_URL" in
      postgresql://*sslmode=*|postgres://*sslmode=*) ;;
      *) fail "Adres postgresql:// ile başlamalı ve sslmode içermeli. Neon'daki adresin tamamını kopyala." ;;
    esac
  fi
  # Daha önce girilen ve gizli olmayan ayarlar varsayılan olarak önerilir.
  local S3_ENDPOINT="" SMTP_HOST="" SMTP_PORT="" SMTP_USER="" MAIL_FROM="" sender
  if has_secret CONFIG; then load_config; fi
  sender=$(printf '%s' "$MAIL_FROM" | sed -E 's/.*<(.*)>.*/\1/')
  ask S3_ENDPOINT "R2 uç adresi (https://....r2.cloudflarestorage.com)" "$S3_ENDPOINT"
  S3_ENDPOINT=$(printf '%s' "$S3_ENDPOINT" | sed -E 's#^(https://[^/]+).*#\1#')
  case "$S3_ENDPOINT" in https://*) ;; *) fail "R2 uç adresi https:// ile başlamalı." ;; esac
  ask_hidden S3_ACCESS_KEY "R2 Access Key ID"
  ask_hidden S3_SECRET_KEY "R2 Secret Access Key"
  ask SMTP_HOST "SMTP sunucusu (Gmail: smtp.gmail.com, Brevo: smtp-relay.brevo.com)" "${SMTP_HOST:-smtp.gmail.com}"
  ask SMTP_PORT "SMTP kapısı" "${SMTP_PORT:-587}"
  ask SMTP_USER "SMTP kullanıcı adı (Gmail'de adresin tamamı, Brevo'da Login değeri)" "$SMTP_USER"
  ask_hidden SMTP_PASS "SMTP şifresi (Gmail'de uygulama şifresi, Brevo'da SMTP anahtarı)"
  # Google uygulama şifresini dörtlü gruplar hâlinde, boşluklu gösterir.
  [ "$SMTP_HOST" != smtp.gmail.com ] || SMTP_PASS=${SMTP_PASS//[[:space:]]/}
  [ -n "$sender" ] || [ "$SMTP_HOST" != smtp.gmail.com ] || sender=$SMTP_USER
  ask sender "Gönderen e-posta adresi" "$sender"
  case "$sender" in *@*.*) ;; *) fail "Gönderen adresi geçerli değil." ;; esac
  [ -n "$SMTP_USER" ] || fail "SMTP kullanıcı adı boş bırakılamaz."
  MAIL_FROM="BAÜN Game Jam <$sender>"
  ask_hidden DEMO_PASSWORD "Demo hesaplar için belirlediğin şifre (en az 12 karakter)"
  [ -z "$DEMO_PASSWORD" ] || [ "${#DEMO_PASSWORD}" -ge 12 ] || fail "Demo şifresi en az 12 karakter olmalı."

  echo "Kaydediliyor..."
  local key
  for key in DATABASE_URL S3_ACCESS_KEY S3_SECRET_KEY SMTP_PASS DEMO_PASSWORD; do
    [ -z "${!key}" ] || put_secret "$key" "${!key}"
  done
  # Bu üçü rastgele üretilir ve değişmez; değişirse eski bağlantılar geçersiz olur.
  for key in QR_SECRET GAME_TOKEN_SECRET CRON_SECRET; do
    has_secret "$key" || put_secret "$key" "$(openssl rand -hex 32)"
  done
  local config=""
  for key in "${CONFIG_KEYS[@]}"; do config+="$key=${!key}"$'\n'; done
  put_secret CONFIG "$config"
  for key in "${SECRETS[@]}"; do
    gcloud secrets add-iam-policy-binding "$(secret_name "$key")" --member="serviceAccount:$RUNTIME_SA" \
      --role=roles/secretmanager.secretAccessor --quiet >/dev/null
  done
  echo "Ayarlar kaydedildi. Sıradaki: bash scripts/google-cloud.sh yayinla"
}

env_flags() {
  ENV_VARS="^##^NODE_ENV=production##APP_URL=$APP_URL##GAMES_ORIGIN=$GAMES_ORIGIN##S3_REGION=auto##S3_BUCKET_PUBLIC=$BUCKET##S3_BUCKET_PRIVATE=$BUCKET##S3_BUCKET_GAMES=$BUCKET"
  local key
  for key in "${CONFIG_KEYS[@]}"; do ENV_VARS+="##$key=${!key}"; done
  SECRET_VARS=""
  for key in "${SECRETS[@]}"; do
    [ "$key" = DEMO_PASSWORD ] || SECRET_VARS+="${SECRET_VARS:+,}$key=$(secret_name "$key"):latest"
  done
}

run_job() { # run_job AD "npm/npx komutu" [ek gizli değerler]
  gcloud run jobs deploy "$1" --image="$IMAGE" --region="$REGION" --service-account="$RUNTIME_SA" \
    --command=sh --args="^##^-c##$2" --set-env-vars="$ENV_VARS" --set-secrets="$SECRET_VARS${3:+,$3}" \
    --cpu=1 --memory=1Gi --max-retries=0 --task-timeout=900 --quiet
  gcloud run jobs execute "$1" --region="$REGION" --wait --quiet
}

deploy_service() { # deploy_service AD EN_AZ
  # Migrasyonları ayrı bir iş uyguladığı için sunucu doğrudan açılır; ilk istek daha az bekler.
  gcloud run deploy "$1" --image="$IMAGE" --region="$REGION" --service-account="$RUNTIME_SA" \
    --command=sh --args="^##^-c##exec node_modules/.bin/next start -p \$PORT" --port=3000 --allow-unauthenticated \
    --set-env-vars="$ENV_VARS" --set-secrets="$SECRET_VARS" \
    --cpu=1 --memory=1Gi --min-instances="$2" --max-instances=2 --concurrency=80 --timeout=300 --no-cpu-throttling --quiet
}

current_min() {
  local min
  min=$(gcloud run services describe "$APP" --region="$REGION" \
    --format="value(spec.template.metadata.annotations['autoscaling.knative.dev/minScale'])" 2>/dev/null) || { echo 1; return; }
  echo "${min:-0}"
}

schedule_jobs() { # schedule_jobs "cron ifadesi"
  local secret verb=create header=--headers
  secret=$(gcloud secrets versions access latest --secret="$(secret_name CRON_SECRET)")
  if gcloud scheduler jobs describe gamejam-isler --location="$REGION" >/dev/null 2>&1; then verb=update; header=--update-headers; fi
  gcloud scheduler jobs "$verb" http gamejam-isler --location="$REGION" --schedule="$1" --time-zone=Europe/Istanbul \
    --uri="$APP_URL/api/cron/jobs" --http-method=POST "$header=Authorization=Bearer $secret" \
    --attempt-deadline=300s --quiet >/dev/null
}

yayinla() {
  load_config
  env_flags
  local version min
  min=$(current_min)
  version=$(git rev-parse --short HEAD 2>/dev/null || date +%Y%m%d%H%M%S)
  IMAGE="$IMAGE_BASE:$version"
  echo "1/4 İmaj derleniyor (5-10 dakika)..."
  gcloud builds submit --config=cloudbuild.yaml --substitutions="_APP_URL=$APP_URL,_IMAGE=$IMAGE" \
    --service-account="projects/$PROJECT/serviceAccounts/$BUILDER_SA" --quiet
  echo "2/4 Veritabanı tabloları hazırlanıyor..."
  run_job gamejam-migrasyon "npx prisma migrate deploy"
  echo "3/4 Site yayına alınıyor..."
  deploy_service "$APP" "$min"
  deploy_service "$GAMES" 0
  echo "4/4 Zamanlayıcı kuruluyor..."
  if [ "$min" = 0 ]; then schedule_jobs "0 */6 * * *"; else schedule_jobs "*/20 * * * *"; fi
  durum
}

ornek_veri() {
  load_config
  env_flags
  IMAGE=$(gcloud run services describe "$APP" --region="$REGION" --format='value(spec.template.spec.containers[0].image)' 2>/dev/null) ||
    fail "Önce şunu çalıştır: bash scripts/google-cloud.sh yayinla"
  ENV_VARS+="##SEED_STUDENT_DOMAINS=ogr.balikesir.edu.tr, ogr.gamejam.local"
  run_job gamejam-ornek-veri "npm run db:seed" "DEMO_PASSWORD=$(secret_name DEMO_PASSWORD):latest"
  echo "Örnek veri yüklendi."
}

butce() {
  local account
  account=$(gcloud billing projects describe "$PROJECT" --format='value(billingAccountName)')
  account=${account#billingAccounts/}
  [ -n "$account" ] || fail "Faturalandırma hesabı bulunamadı."
  if [ -n "$(gcloud billing budgets list --billing-account="$account" --filter='displayName=gamejam-uyari' --format='value(name)' 2>/dev/null)" ]; then
    echo "Bütçe uyarısı zaten kurulu."
    return
  fi
  # Tutar hesabın kendi para birimindedir. Krediler düşülmeden sayılır; yoksa deneme süresince harcama hep 0 görünürdü.
  local amount
  ask amount "Aylık bütçe (faturalandırma hesabının para birimiyle, yalnızca sayı)"
  case "$amount" in ''|*[!0-9]*) fail "Yalnızca sayı yaz." ;; esac
  gcloud billing budgets create --billing-account="$account" --display-name=gamejam-uyari --budget-amount="$amount" \
    --filter-projects="projects/$PROJECT" --credit-types-treatment=exclude-all-credits \
    --threshold-rule=percent=0.5 --threshold-rule=percent=0.9 --threshold-rule=percent=1.0 --quiet
  echo "Bütçe uyarısı kuruldu. Uyarı e-postayla gelir; harcamayı kendisi durdurmaz."
}

hep_acik() {
  gcloud run services update "$APP" --region="$REGION" --min-instances=1 --quiet
  schedule_jobs "*/20 * * * *"
}

uyuyan() {
  # Sunucu her istekten sonra 15 dakikaya kadar açık kalır; sık çalışan iş onu hiç uyutmazdı.
  gcloud run services update "$APP" --region="$REGION" --min-instances=0 --quiet
  schedule_jobs "0 */6 * * *"
}

durum() {
  echo
  echo "Site: $APP_URL"
  echo "Oyun: $GAMES_ORIGIN"
  echo "Sağlık kontrolü: $(curl -s --max-time 60 "$APP_URL/api/health" || echo yanıt yok)"
}

case "${1:-}" in
  hazirla|ayarla|yayinla|butce|uyuyan|durum) "$1" ;;
  ornek-veri) ornek_veri ;;
  hep-acik) hep_acik ;;
  *) sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
