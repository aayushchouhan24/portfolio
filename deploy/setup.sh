#!/bin/bash
# The first start of the main machine (Amazon Linux 2023, arm64), as its user data. Only 80 and 443 are open; commands come through SSM.
set -euxo pipefail
fallocate -l 1G /swap && chmod 600 /swap && mkswap /swap && swapon /swap && echo '/swap none swap sw 0 0' >> /etc/fstab
dnf install -y git-core nodejs24 nodejs24-npm

useradd --system --create-home --home-dir /srv/realm realm
curl -fsSL 'https://caddyserver.com/api/download?os=linux&arch=arm64' -o /usr/local/bin/caddy
chmod +x /usr/local/bin/caddy && setcap cap_net_bind_service=+ep /usr/local/bin/caddy
mkdir -p /etc/caddy
cat > /etc/caddy/Caddyfile <<'C'
realm.aayushchouhan.in {
	reverse_proxy 127.0.0.1:5230
}
C
cat > /etc/systemd/system/caddy.service <<'C'
[Unit]
After=network-online.target
Wants=network-online.target
[Service]
User=realm
Environment=XDG_DATA_HOME=/srv/realm/caddy XDG_CONFIG_HOME=/srv/realm/caddy
ExecStart=/usr/local/bin/caddy run --config /etc/caddy/Caddyfile
Restart=always
RestartSec=5
[Install]
WantedBy=multi-user.target
C
cat > /etc/systemd/system/realm.service <<'C'
[Unit]
After=network-online.target
Wants=network-online.target
[Service]
User=realm
WorkingDirectory=/srv/realm/app
EnvironmentFile=/etc/realm.env
ExecStart=/usr/bin/node --max-old-space-size=600 server/index.js
Restart=always
RestartSec=2
NoNewPrivileges=true
ProtectSystem=strict
PrivateTmp=true
[Install]
WantedBy=multi-user.target
C
cat > /usr/local/bin/realm-update <<'C'
#!/bin/bash
# realm-update <commit>: takes that commit from GitHub and the settings from Parameter Store, then starts anew
set -euo pipefail
commit=${1:-main}
[[ $commit =~ ^[0-9a-f]{40}$|^main$ ]]
app=/srv/realm/app
[ -d $app/.git ] || runuser -u realm -- git clone -q https://github.com/aayushchouhan24/portfolio $app
cd $app
runuser -u realm -- git fetch -q origin main
[ "$commit" = main ] && commit=$(git -c safe.directory=$app rev-parse origin/main)
runuser -u realm -- git checkout -qf "$commit"
runuser -u realm -- npm ci --omit=dev --no-audit --no-fund --silent
umask 077
aws ssm get-parameters-by-path --region ap-south-1 --path /portfolio/realm/ --with-decryption --output json |
  node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{for(const p of JSON.parse(s).Parameters)console.log(p.Name.split("/").pop()+"="+JSON.stringify(p.Value))})' > /etc/realm.env.new
printf 'PORT=5230\nHOST=127.0.0.1\nVERSION=%s\n' "${commit:0:7}" >> /etc/realm.env.new
mv /etc/realm.env.new /etc/realm.env
systemctl restart realm
for i in $(seq 20); do curl -fs localhost:5230 | grep -q "${commit:0:7}" && echo "runs ${commit:0:7}" && exit 0; sleep 1; done
journalctl -u realm -n 20 --no-pager; exit 1
C
chmod 755 /usr/local/bin/realm-update
systemctl daemon-reload
systemctl enable --now caddy
systemctl enable realm
realm-update main
