#  #!/usr/bin/env bash
# # -----------------------------------------------------------------
# # ssl-create.sh – Obtain a Let’s Encrypt certificate for Nginx via Certbot
# # Uses absolute paths for this project (no dummy variables).
# # -----------------------------------------------------------------

# set -e

# # -----------------------------------------------------------------
# # 1️⃣  Absolute paths – adjust only if you move the repository.
# # -----------------------------------------------------------------
# # Project root (where this script lives)
# PROJECT_ROOT="B:/new_projects/home_server"
# # Where the generated certs will be stored (mounted into the Nginx container)
# CERT_DIR="${PROJECT_ROOT}/certs"
# # Android app raw‑resource directory – where the cert is bundled for the TV app
# ANDROID_RAW_DIR="${PROJECT_ROOT}/frontend_tv/android/app/src/main/res/raw"

# mkdir -p "$CERT_DIR"
# mkdir -p "$ANDROID_RAW_DIR"

# # -----------------------------------------------------------------
# # 2️⃣  Parameters – domain to request a certificate for.
# # -----------------------------------------------------------------
# # Provide the public DNS name that resolves to this host (e.g. tv.example.com)
# # The script will exit if no domain is supplied.
# DOMAIN="$1"
# if [ -z "$DOMAIN" ]; then
#   echo "❌  No domain supplied. Usage: $0 <DOMAIN> [EMAIL]"
#   exit 1
# fi
# # Optional email for Let’s Encrypt notifications (defaults to a placeholder)
# EMAIL="${2:-admin@example.com}"

# # -----------------------------------------------------------------
# # 3️⃣  Ensure certbot is installed (Debian/Ubuntu only).
# # -----------------------------------------------------------------
# if ! command -v certbot >/dev/null 2>&1; then
#   echo "⚠️  certbot not found – installing via apt"
#   sudo apt-get update && sudo apt-get install -y certbot
# fi

# # -----------------------------------------------------------------
# # 4️⃣  Obtain / renew the certificate using the standalone HTTP‑01 challenge.
# # -----------------------------------------------------------------
# # This will temporarily bind to port 80, so make sure nothing else is listening.
# echo "🔐 Requesting Let’s Encrypt certificate for ${DOMAIN}"
# sudo certbot certonly --non-interactive --agree-tos \
#   --email "$EMAIL" --standalone -d "$DOMAIN"

# # -----------------------------------------------------------------
# # 5️⃣  Verify the certificate was created.
# # -----------------------------------------------------------------
# CERT_SOURCE="/etc/letsencrypt/live/${DOMAIN}"
# if [ ! -d "$CERT_SOURCE" ]; then
#   echo "❌  Certificate directory $CERT_SOURCE does not exist. Certbot may have failed."
#   exit 1
# fi

# echo "✅  Let’s Encrypt certificates are in $CERT_SOURCE"

# # -----------------------------------------------------------------
# # 6️⃣  Copy the certificate and key into the project’s cert directory.
# # -----------------------------------------------------------------
# cp "$CERT_SOURCE/fullchain.pem" "$CERT_DIR/server.crt"
# cp "$CERT_SOURCE/privkey.pem"   "$CERT_DIR/server.key"

# echo "✅  Copied cert and key to $CERT_DIR"

# # -----------------------------------------------------------------
# # 7️⃣  Also copy the public certificate into Android raw resources so the
# #     TV app can trust the Let’s Encrypt CA at runtime (optional but handy).
# # -----------------------------------------------------------------
# cp "$CERT_SOURCE/fullchain.pem" "$ANDROID_RAW_DIR/home_server_cert.crt"

# echo "✅  Copied public certificate to Android raw resources: $ANDROID_RAW_DIR/home_server_cert.crt"

# # -----------------------------------------------------------------
# # 8️⃣  Done.
# # -----------------------------------------------------------------
# echo "✅  SSL setup complete. Restart your Nginx container to use the new certs."

#!/usr/bin/env bash
# -----------------------------------------------------------------
# ssl-create.sh – generate a self‑signed certificate that includes a SAN
# -----------------------------------------------------------------

# ---- 1️⃣ Where the certs live (relative to this script) ----
CERT_DIR="$(dirname "$(realpath "$0")")/certs"
mkdir -p "$CERT_DIR"

# ---- 2️⃣ Private key ----
openssl genrsa -out "$CERT_DIR/server.key" 2048

# ---- 3️⃣ Build an OpenSSL config that adds the SAN ----
# Replace the value with your PC's LAN IP (the address the TV will use)
LAN_IP="10.142.91.184"   # <<=== UPDATE THIS TO YOUR ACTUAL LAN IP
cat > "$CERT_DIR/openssl.cnf" <<EOF
[ req ]
# No interactive prompts
prompt = no
# DN fields
distinguished_name = req_distinguished_name
# Extensions for the certificate
x509_extensions = v3_req

[ req_distinguished_name ]
C  = US
ST = State
L  = City
O  = HomeServer
OU = Dev
CN = $LAN_IP

[ v3_req ]
subjectAltName = @alt_names

[ alt_names ]
IP.1 = $LAN_IP
EOF

# ---- 4️⃣ Self‑signed cert with SAN ----
openssl req -new -x509 -days 365 \
  -key "$CERT_DIR/server.key" \
  -out "$CERT_DIR/server.crt" \
  -config "$CERT_DIR/openssl.cnf" \
  -extensions v3_req

# ---- 5️⃣ Copy the generated certificate into the Android app resources
# This allows the app to trust the self‑signed CA at runtime.
ANDROID_RAW_DIR="$(dirname "$(realpath "$0")")/frontend_tv/android/app/src/main/res/raw"
mkdir -p "$ANDROID_RAW_DIR"
cp "$CERT_DIR/server.crt" "$ANDROID_RAW_DIR/home_server_cert.crt"

echo "✅ Certificate and key created in $CERT_DIR"
echo "✅ Copied server.crt to Android raw resources: $ANDROID_RAW_DIR/home_server_cert.crt"
