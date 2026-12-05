/* Course metadata and study notes.
 * All content is taken from the ITP 141 laboratory worksheets (Labs 2–6). */
window.COURSE = {
  code: "ITP 141",
  title: "Systems Administration and Maintenance",
  exam: { date: "2026-12-10", label: "Final Examination · December 10, 2026 (during your lab schedule)" },
  coverage: "Modules 1–6 (excluding Bash Intermediate) and all previous laboratory exercises",
};

window.MODULES = [
  {
    id: 1, title: "Module 1", subtitle: "Shell tools applied in the labs",
    note: "Only the Module 1 tools the lab worksheets use: pipes, redirection, grep/awk/sed/tr, tee, strict mode, traps, cron syntax and permissions. Upload the Module 1 handout to extend this set.",
    available: true,
  },
  { id: 2, title: "Module 2", subtitle: "Topic 8 · OS Maintenance, Updates & Service Management", note: "Built from Lab 2 and the Module 2 figures it cites (2.4, 2.6, 2.9).", available: true },
  { id: 3, title: "Module 3", subtitle: "Topic 9 · Application Management & Server Application Deployment", note: "Built from Lab 3 and the Module 3 figures it cites (3.5, 3.7, 3.8, 3.10).", available: true },
  { id: 4, title: "Module 4", subtitle: "Topics 10–12 · Identity, Storage & Backup, Security Hardening", note: "Built from Labs 4, 5 and 6 and the Module 4 figures they cite (4.1b–e, 4.2–4.2b, 4.3b–e).", available: true },
  { id: 5, title: "Module 5", subtitle: "Materials not yet loaded", note: "The Module 5 handout hasn't been provided yet, so there are no questions. None are invented.", available: false },
  { id: 6, title: "Module 6", subtitle: "Materials not yet loaded", note: "The Module 6 handout hasn't been provided yet, so there are no questions. None are invented.", available: false },
];

window.CATEGORIES = {
  roles: "Roles",
  commands: "Commands",
  functions: "Command functions",
  syntax: "Syntax",
  procedure: "Procedure",
  concepts: "Concepts",
  troubleshooting: "Troubleshooting",
};

window.LABS = [
  {
    id: "lab2", num: 2, module: 2, week: "Week 9–11", points: 60,
    title: "OS Maintenance, Updates, Service Management, and the Four-Step SOP",
    topic: "Module 2, Topic 8: OS Maintenance, Updates, and Service Management",
    platform: "Windows Server 2022 (Lab 1B) + Ubuntu Server 24.04 LTS (Lab 1C) · sconfig & Windows Update · apt & systemctl",
    purpose: "Patch both servers, prove that critical services can be stopped and recovered, analyse the logs, and turn it all into a four-step ITIL SOP a student assistant could follow unsupervised.",
    notes: `
<h3>Scenario</h3>
<p>An unpatched server was compromised. The IT governance committee now requires a documented patch and service maintenance procedure: monthly updates on both hosts, evidence that critical services recover cleanly after a failure, and an SOP a student assistant could follow unsupervised. ITSU assigned the BSIT Program file and print server.</p>
<h3>Roles</h3>
<table><tr><th>Member</th><th>Responsibility</th></tr>
<tr><td>1 · Windows Patching Lead</td><td>Applies Windows updates through sconfig / Windows Update and records the results.</td></tr>
<tr><td>2 · Ubuntu Patching Lead</td><td>Applies Ubuntu updates through apt and configures unattended-upgrades.</td></tr>
<tr><td>3 · Service Manager</td><td>Manages services on both guests and simulates and recovers a failed unit on each.</td></tr>
<tr><td>4 · Log Analyst &amp; SOP Writer</td><td>Analyses both guests' logs, plans the patch cycle and writes the four-step SOP.</td></tr></table>
<h3>Procedure and commands</h3>
<ol>
<li><b>Windows patching</b> (Admin PowerShell): <code>sconfig</code> → <b>6</b> Install updates → <b>1</b> All quality updates. Record the count and KB numbers, install, and reboot when prompted. Confirm with <code>Get-HotFix | Sort-Object InstalledOn</code>. Option 3 (Feature updates) is not needed.</li>
<li><b>Windows services</b>: <code>sc query state= all</code> (note the first ten RUNNING). Check <code>sc query W32Time</code>. W32Time is Manual (Trigger Start) on a workgroup server, so you may need <code>net start W32Time</code> first. Then run <code>net stop W32Time</code> → <code>sc query</code> (STOPPED) → <code>net start W32Time</code> (RUNNING). If it won't start, use <b>Spooler</b> and record the substitution.</li>
<li><b>Ubuntu patching</b>: <code>sudo apt update</code>. Exact count: <code>apt list --upgradable 2&gt;/dev/null | tail -n +2 | wc -l</code> (skips the "Listing..." header). Then <code>sudo apt full-upgrade -y</code>, <code>sudo apt autoremove -y</code>, and check <code>/var/run/reboot-required</code>.<br>
Unattended upgrades: <code>sudo apt install unattended-upgrades</code> → <code>sudo dpkg-reconfigure -plow unattended-upgrades</code> (writes <code>/etc/apt/apt.conf.d/20auto-upgrades</code>). In <code>50unattended-upgrades</code>, check that <i>-updates</i> and <i>-proposed</i> are commented out, so only release, -security and ESM security origins are allowed. Run <code>sudo unattended-upgrade --dry-run --debug</code> (lists, installs nothing), check <code>/var/log/unattended-upgrades/</code> and <code>systemctl list-timers 'apt-daily*'</code>.</li>
<li><b>Ubuntu services</b>: <code>systemctl list-units --type=service --state=running | head -15</code>. Then <code>sudo systemctl stop cron</code> → <code>systemctl status cron</code> (inactive) → <code>sudo systemctl start cron &amp;&amp; sudo systemctl enable cron</code>. Stop, then <code>mask</code>, and show that start fails ("Unit cron.service is masked"). Finish with <code>sudo systemctl unmask cron &amp;&amp; sudo systemctl start cron</code>.</li>
<li><b>SSH failure simulation</b> (from the VirtualBox console): <code>sudo systemctl stop ssh.socket ssh.service</code>. From Windows, <code>ssh sysadmin@192.168.10.12</code> → "Connection refused". Recover with <code>sudo systemctl start ssh.socket</code> and reconnect. Record the failure, recovery and elapsed time.</li>
<li><b>Event Viewer</b>: Windows Logs → System → Filter Current Log, Level = Error + Warning, past 24 h (widen to 7 days if fewer than 3 events). Record ID, Source, Time, description and action.</li>
<li><b>journalctl</b>: <code>sudo journalctl -p err -n 20</code>; <code>sudo journalctl --since '1 hour ago' | grep -i 'err\\|fail' | head -10</code>; <code>systemctl --failed</code>. Use grep/awk (Module 1) for a ranked count of distinct failures.</li>
<li><b>Patch cycle and SOP</b>: maintenance window, notification schedule, and a rollback plan that reserves <b>¼ of the window</b> (Module 2 Fig. 2.6). The SOP (Fig. 2.9) states Who / What / How / Expected Outcome for each step.</li>
</ol>
<h3>Key concepts</h3>
<ul>
<li><b>Disable vs mask</b>: a disabled unit won't start at boot but can still be started by hand or by another unit. A masked unit is linked to <code>/dev/null</code> and cannot start at all. Masking does not stop a running unit.</li>
<li><b>Socket activation</b> (Ubuntu 24.04): <code>ssh.socket</code> listens on TCP 22 and restarts the daemon, so stopping <code>ssh.service</code> alone does not take SSH down.</li>
<li><b>Four-step SOP ↔ ITIL</b>: 1 Prepare (Service Design) · 2 Assess &amp; Approve (Change Management) · 3 Apply (Release &amp; Deployment) · 4 Verify &amp; Document (Service Operation). Service Design and Service Operation are ITIL v3 <i>stages</i>. Change Management and Release &amp; Deployment are <i>processes</i> within Service Transition, which ITIL 4 calls change enablement, release management and deployment management <i>practices</i>.</li>
<li>Dry run = shows what would be installed and installs nothing. The timers show when the real run happens.</li>
</ul>
<h3>Troubleshooting seen in the worksheet</h3>
<ul>
<li><b>10016 DistributedCOM (Warning)</b>: COM Local Activation permission not granted. Adjust in Component Services.</li>
<li><b>6008 EventLog (Error)</b>: the previous system shutdown was unexpected. Check the shutdown logs.</li>
<li><b>30 EventLog (Error)</b>: the publisher for the Kernel-ShimEngine channel could not be enabled.</li>
<li>If a service name doesn't exist on your build, identify the equivalent and document how you confirmed it.</li>
</ul>`,
  },
  {
    id: "lab3", num: 3, module: 3, week: "Week 11–12", points: 65,
    title: "Application Deployment with Docker Compose and IIS on Windows Server",
    topic: "Module 3, Topic 9: Application Management and Server Application Deployment",
    platform: "Ubuntu Server 24.04 + Windows Server 2022 · Docker CE & Compose v2 · IIS",
    purpose: "Containerise a three-tier web stack (Nginx, PHP-FPM, MariaDB) so it can be deployed, torn down and rebuilt reproducibly, automate it with a safe deploy script, and compare it with a traditional IIS site.",
    notes: `
<h3>Scenario</h3>
<p>Each BSIT student organisation needs a small web presence backed by a database, without buying a server per group. ITSU will containerise the sites so they can be deployed, torn down and rebuilt each school year. You prototype with Docker Compose on Ubuntu and build a comparison site with IIS on Windows. The deployment is automated so the next batch of student assistants can <i>reproduce</i> it rather than rebuild it.</p>
<h3>Roles</h3>
<table><tr><th>Member</th><th>Responsibility</th></tr>
<tr><td>1 · Docker Installer</td><td>Installs Docker CE and Docker Compose on Ubuntu.</td></tr>
<tr><td>2 · Compose File Author</td><td>Writes docker-compose.yml, the nginx site config and index.php.</td></tr>
<tr><td>3 · Automation Script Developer</td><td>Writes deploy.sh with strict mode, a rollback trap and a health-check loop.</td></tr>
<tr><td>4 · IIS Configurator &amp; Reporter</td><td>Installs IIS, creates the test site, runs the four validation checks and compiles the report.</td></tr></table>
<h3>Procedure and commands</h3>
<ol>
<li><b>Install Docker from Docker's repository</b> (GPG key + apt source; <code>docker.io</code> lags behind): <code>sudo apt install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin -y</code>, then <code>sudo usermod -aG docker sysadmin</code> and log out/in or run <code>newgrp docker</code>. Verify with <code>docker --version &amp;&amp; docker compose version</code>. The docker group is <b>root-equivalent</b>.</li>
<li><b>Pull pinned images</b> (never <code>latest</code>; <code>nginx:alpine</code> is no better): <code>docker pull nginx:1.28-alpine &amp;&amp; docker pull php:8.4-fpm-alpine &amp;&amp; docker pull mariadb:11.4</code>, then <code>docker images</code>.</li>
<li><b>~/lab3_deploy/docker-compose.yml</b>:
<pre>services:
  webserver:
    image: nginx:1.28-alpine
    ports: ["8080:80"]
    volumes:
      - ./html:/var/www/html
      - ./nginx/default.conf:/etc/nginx/conf.d/default.conf
    depends_on: [app]
  app:
    image: php:8.4-fpm-alpine
    volumes: [./html:/var/www/html]      # no port published
  db:
    image: mariadb:11.4
    environment:
      MARIADB_ROOT_PASSWORD: DOrSU2026   # lab only → env_file / secrets in prod
    volumes: [db_data:/var/lib/mysql]    # no port at all
    healthcheck:
      test: ["CMD", "healthcheck.sh", "--connect", "--innodb_initialized"]
      interval: 10s
      retries: 5
volumes:
  db_data:</pre></li>
<li><b>nginx/default.conf</b>: <code>root /var/www/html; index index.php;</code> and <code>location ~ \\.php$ { fastcgi_pass app:9000; fastcgi_index index.php; fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name; include fastcgi_params; }</code>. <b>html/index.php</b> echoes the heading and <code>phpversion()</code>. Run <code>docker compose up -d</code> and browse <code>http://192.168.10.12:8080</code>.</li>
<li><b>deploy.sh</b> (Module 3 Fig. 3.7):
<pre>#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname "$0")"
rollback() { echo "FAILED at line $1"; docker compose down; exit 1; }
trap 'rollback $LINENO' ERR
docker compose pull
docker compose up -d
for i in {1..10}; do
  if curl -fs http://localhost:8080 >/dev/null; then echo healthy; exit 0; fi
  sleep 3
done
rollback $LINENO</pre></li>
<li><b>Health</b> (Fig. 3.8): <code>docker compose ps</code> shows all three Up and db <b>Up (healthy)</b>. Check <code>docker compose logs webserver | tail -10</code>.</li>
<li><b>IIS</b>: Server Manager → Add Roles and Features → Web Server (IIS) + HTTP Redirection + Static Content. In IIS Manager, add the site <b>DOrSU_Test</b>, path <code>C:\\inetpub\\DOrSU</code>, port <b>8080</b>. Open the port with <code>New-NetFirewallRule -DisplayName "IIS DOrSU_Test 8080" -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow</code> (the role opens only 80). Test with <code>curl http://192.168.10.11:8080</code> from Ubuntu.</li>
<li><b>Four validation checks</b> (Fig. 3.10):<br>
① Deploy: <code>./deploy.sh</code> exits 0.<br>
② Smoke test: <code>curl -I http://localhost:8080</code> returns HTTP 200.<br>
③ Port check: <code>sudo ss -tlnp | grep 8080</code> shows docker-proxy, and <code>grep 3306</code> returns nothing.<br>
④ Log review: no errors in the first minute.<br>
Then show persistence: <code>docker compose exec db mariadb -uroot -pDOrSU2026 -e "CREATE DATABASE lab3; CREATE TABLE lab3.t (v VARCHAR(20)); INSERT INTO lab3.t VALUES ('persist');"</code>, run <code>down &amp;&amp; up -d</code>, then SELECT and the row survives. <b>Never use <code>down -v</code></b>.</li>
</ol>
<h3>Key concepts</h3>
<ul>
<li>Only nginx publishes a port. The DB is unreachable from the LAN by construction.</li>
<li>Nginx doesn't execute PHP; it forwards to PHP-FPM (app:9000). Both containers mount <code>./html</code> at the <b>same path</b>.</li>
<li>Without a healthcheck, <code>ps</code> can only say Up, never Up (healthy).</li>
<li>Pass <code>$LINENO</code> into rollback, because inside the function it reports the function's own line. Keep curl inside <code>if</code> so an early failure doesn't fire the ERR trap. After the loop, call rollback yourself.</li>
<li>Sleep + ps is not a health check: containers starting ≠ the application working.</li>
<li>Compose vs traditional: setup time, reproducibility, resource isolation, rollback capability, dependency management, team collaboration.</li>
</ul>
<h3>Troubleshooting</h3>
<ul>
<li>Browser downloads index.php → the fastcgi_pass block is not applied.</li>
<li><code>mysql: not found</code> → MariaDB 11 images ship only <code>mariadb</code>.</li>
<li>A tag no longer pulls → choose a current pinned tag, record it and why, and confirm the app starts.</li>
<li>docker permission denied after usermod → log out/in or <code>newgrp docker</code>.</li>
</ul>`,
  },
  {
    id: "lab4", num: 4, module: 4, week: "Week 12–13", points: 65,
    title: "Active Directory DS, RBAC, Linux User Management, and auditd",
    topic: "Module 4, Topic 10: User, Group, and Identity Management",
    platform: "Windows Server 2022 + Ubuntu Server 24.04 · Server Manager & ADUC · Bash",
    purpose: "Give every account only the access its role requires, on both Windows (AD DS, OUs, GPOs) and Linux (groups and sudoers), and make every privileged change leave an audit trail (auditd), as RA 10173 expects.",
    notes: `
<h3>Scenario</h3>
<p>ITSU is tightening how staff and student accounts are managed. Each person gets only the access their role requires, and any change to a privileged account must leave an audit trail consistent with <b>RA 10173 (Data Privacy Act of 2012)</b>.</p>
<h3>Roles</h3>
<table><tr><th>Member</th><th>Responsibility</th></tr>
<tr><td>1 · AD DS Installer</td><td>Installs AD DS and promotes the Windows guest to a DC for dorsu.lab.</td></tr>
<tr><td>2 · GPO &amp; OU Administrator</td><td>Creates the OU hierarchy with six users, then creates and links the GPOs.</td></tr>
<tr><td>3 · Linux User &amp; RBAC Manager</td><td>Creates the Linux users and groups, and configures and tests the sudoers rules.</td></tr>
<tr><td>4 · auditd Lead &amp; Reporter</td><td>Configures the auditd watches, verifies the log entries and compiles the report.</td></tr></table>
<h3>Procedure and commands</h3>
<ol>
<li><b>Snapshot first</b> (promotion isn't trivially reversible). Server Manager → Add Roles and Features → AD DS. Then Promote → <b>Add new forest</b> <code>dorsu.lab</code>, DSRM password chosen beforehand (<code>DOrSU_DS2026!</code>), NetBIOS name <code>DORSUG&lt;group&gt;</code>. Ignore the expected DNS delegation warning. Set the preferred DNS to <code>127.0.0.1</code> and check <code>nslookup dorsu.lab</code>.</li>
<li><b>OUs</b> (Fig. 4.1b): <code>IT_Department</code> → Admins (a.santos, j.reyes), Developers (m.cruz, r.dela-cruz), HelpDesk (l.tan, p.uy). Password <code>DOrSU_2026!</code>.</li>
<li><b>GPOs</b> in GPMC: <b>DOrSU_Security_Policy</b> linked at the <b>domain root</b> (Computer Config → … → Account Policies → Password Policy: min length 8, max age 90, complexity Enabled). A second GPO, "Prohibit access to Control Panel and PC settings", is linked to <b>IT_Department</b>. Evidence comes from the <b>Group Policy Modeling</b> wizard (user m.cruz, computer = DC).</li>
<li><b>Linux users and groups</b>: <code>sudo useradd -m -s /bin/bash m.cruz</code>, <code>… l.tan</code>, <code>sudo passwd</code>, <code>sudo groupadd developers &amp;&amp; sudo groupadd helpdesk</code>, <code>sudo usermod -aG developers m.cruz &amp;&amp; sudo usermod -aG helpdesk l.tan</code>, then check <code>id m.cruz</code>. Grant rights to <b>groups, never individuals</b>.</li>
<li><b>sudoers</b>: <code>sudo visudo -f /etc/sudoers.d/lab4</code>
<pre>%developers ALL=(ALL) /usr/bin/apt, /usr/bin/systemctl
%helpdesk   ALL=(ALL) /usr/bin/cat /var/log/*, /usr/bin/systemctl status *</pre>
Validate with <code>sudo visudo -cf /etc/sudoers.d/lab4</code> and run <code>sudo chmod 440</code>. No dots in the file name. Tests: m.cruz <code>apt update</code> ✔ / <code>reboot</code> ✘; l.tan <code>systemctl status ssh</code> ✔ / <code>stop ssh</code> ✘.</li>
<li><b>auditd</b>: <code>sudo apt install auditd -y</code>, <code>sudo systemctl enable --now auditd</code>, and <code>sudo apt install rsyslog -y</code> (the minimised build has no auth.log). Write <code>/etc/audit/rules.d/lab4.rules</code>:
<pre>-w /etc/passwd -p wa -k identity
-w /etc/group -p wa -k identity
-w /etc/sudoers -p wa -k privilege
-w /etc/sudoers.d/ -p wa -k privilege
-w /var/log/auth.log -p wa -k logins
# optional
-a always,exit -F arch=b64 -S execve -F auid>=1000 -F auid!=unset -k commands</pre>
Load with <code>sudo augenrules --load</code> and check <code>sudo auditctl -l</code>.</li>
<li><b>Test</b> (generate, then search by key): <code>sudo touch /etc/passwd</code> → <code>sudo ausearch -k identity | tail -5</code>. <code>sudo groupadd auditest</code> → identity. Edit lab4 with visudo → <code>-k privilege</code>. l.tan's denied stop → <code>sudo ausearch -m USER_CMD -ts recent</code> (res=failed), <code>sudo journalctl _COMM=sudo --since "10 min ago"</code>, <code>-k logins</code>.</li>
</ol>
<h3>Key concepts</h3>
<ul>
<li>dorsu.lab is a private lab name that works because each DC answers its own queries and nothing is joined to it. Production uses <code>ad.dorsu.edu.ph</code>. Avoid <code>.local</code> (mDNS).</li>
<li>Domain password policy works only from a GPO at the domain root. A per-group rule needs a <b>Fine-Grained Password Policy (PSO)</b>.</li>
<li><b>NIST SP 800-63B-4 (2025)</b>: ≥15 characters when the password is the only authenticator, no composition rules, no forced periodic changes. More than 14 characters on Windows needs "Relax minimum password length limits".</li>
<li>Why the sudoers rules are weaker than they look: <code>/var/log/*</code> also matches <code>/var/log/../../etc/shadow</code>, apt hooks and <code>systemctl</code> are root-equivalent, and the <code>systemctl status</code> pager gives a root shell via <code>!sh</code>.</li>
<li>Rules added with <code>auditctl</code> are lost on reboot. Persist them in rules.d.</li>
</ul>
<h3>Troubleshooting</h3>
<ul>
<li>A sudoers syntax error can lock everyone out of sudo, so always use visudo.</li>
<li>Domain users can't log on locally to a DC, so use Modeling, not Results/gpresult.</li>
<li>A sudo denial isn't caught by a file watch; it's a USER_CMD record from sudo itself.</li>
</ul>`,
  },
  {
    id: "lab5", num: 5, module: 4, week: "Week 13–14", points: 65,
    title: "LVM Storage Management, Samba File Sharing, and rsync Backup Automation",
    topic: "Module 4, Topic 11: Storage, File Systems, Content Management, and Backup",
    platform: "Ubuntu Server 24.04 + second virtual disk · Windows Server 2022 · LVM, Samba, rsync, cron",
    purpose: "Build storage that can grow without downtime (LVM), share it with Windows and Linux users (Samba), and protect it with an automated, timestamped, restorable backup (rsync + cron).",
    notes: `
<h3>Scenario</h3>
<p>The BSIT shared drive (course materials, research data, student records) has filled twice this year and has no dependable backup when a disk fails. ITSU wants storage that can grow without downtime, a share both Windows and Linux users can reach, and an automatic copy of the whole share to a second volume.</p>
<h3>Roles</h3>
<table><tr><th>Member</th><th>Responsibility</th></tr>
<tr><td>1 · LVM Architect</td><td>Creates the PV, VG and two LVs, then formats, mounts and adds the fstab entries.</td></tr>
<tr><td>2 · Samba Administrator</td><td>Configures the share, tests access from Windows and creates the test file.</td></tr>
<tr><td>3 · Backup Strategy Analyst</td><td>Computes four weeks of storage under three strategies and defends one.</td></tr>
<tr><td>4 · rsync Developer</td><td>Writes the rsync script, schedules it with cron, restores a file, extends the LV and compiles the report.</td></tr></table>
<h3>Procedure and commands</h3>
<ol>
<li>With the guest <b>powered off</b>: Settings → Storage → new SATA 20 GB VDI, dynamically allocated. Boot and check <code>lsblk</code> → <code>/dev/sdb</code>. <b>Always confirm the device first.</b></li>
<li><b>LVM</b> (Fig. 4.2): <code>sudo pvcreate /dev/sdb</code> / <code>pvs</code> → <code>sudo vgcreate lab5_vg /dev/sdb</code> / <code>vgs</code> (note the free extents) → <code>sudo lvcreate -L 2G -n data_lv lab5_vg</code>, <code>sudo lvcreate -L 1G -n backup_lv lab5_vg</code> / <code>lvs</code>.</li>
<li><b>Format and mount</b>: <code>sudo mkfs.ext4 /dev/lab5_vg/data_lv</code> (and backup_lv), <code>sudo mkdir -p /mnt/data /mnt/backup</code>, then mount and check <code>df -h</code>. Get the UUID with <code>sudo blkid</code> and add <code>UUID=&lt;uuid&gt; /mnt/data ext4 defaults 0 2</code> to /etc/fstab. Run <code>sudo systemctl daemon-reload</code>, then <code>sudo mount -a</code> (it must show no errors).</li>
<li><b>Samba</b>: <code>sudo apt install samba -y</code>, back up smb.conf, then add:
<pre>[DataShare]
   path = /mnt/data
   browseable = yes
   read only = no
   valid users = @developers</pre>
Run <code>sudo chown -R m.cruz:developers /mnt/data &amp;&amp; sudo chmod 2770 /mnt/data</code> and <code>sudo smbpasswd -a m.cruz</code>. Check with <code>testparm</code>, then <code>sudo systemctl restart smbd nmbd</code>.</li>
<li><b>Windows test</b>: open <code>\\\\192.168.10.12\\DataShare</code> as <code>ubsrv-dorsu-[GroupID]\\m.cruz</code> and create DOrSU_Lab5_Test.txt. On Ubuntu, <code>ls -l /mnt/data/</code> shows it owned by m.cruz.</li>
<li><b>Storage arithmetic</b> (20 GB, 200 MB/day, 1 GB = 1000 MB):<br>Full weekly: 4 × 20 = <b>80 GB</b><br>+ Incremental Mon–Sat: 80 + 24 × 0.2 = <b>84.8 GB</b><br>+ Differential: 80 + 4 × (0.2+0.4+0.6+0.8+1.0+1.2) = <b>96.8 GB</b><br>The deciding constraint (Module 4) is <b>restore time rather than disk space</b>.</li>
<li><b>lab5_backup.sh</b> (first run <code>sudo chown sysadmin:sysadmin /mnt/backup</code>):
<pre>set -Eeuo pipefail
LOG=/home/sysadmin/lab5_backup.log
trap 'echo "BACKUP FAILED $(date -Is)" >> "$LOG"; exit 1' ERR
DEST=/mnt/backup/backup_$(date +%Y%m%d_%H%M%S)
mkdir -p "$DEST"
rsync -a --stats /mnt/data/ "$DEST"/ >> "$LOG" 2>&1
echo "Completed: $DEST at $(date -Is)" >> "$LOG"</pre>
No <code>-z</code> (CPU cost on a local copy) and no <code>--progress</code> (makes a poor log). <b>Restore test</b>: delete the file and copy it back from the timestamped folder.</li>
<li><b>cron and online extend</b>: <code>crontab -e</code> → <code>0 23 * * * /bin/bash /home/sysadmin/lab5_backup.sh</code>. Then <code>sudo vgs</code> → <code>sudo lvextend -L +500M /dev/lab5_vg/data_lv</code> → <code>sudo resize2fs /dev/lab5_vg/data_lv</code>, with <code>df -h</code> before and after (still mounted). <code>lvextend -r</code> does both steps at once.</li>
</ol>
<h3>Key concepts</h3>
<ul>
<li>Samba keeps its <b>own password database</b>.</li>
<li>Setgid (<code>2</code>xxx) makes new files inherit the group.</li>
<li>A differential is cumulative since the last full backup, so it grows every day. An incremental restore needs the full backup plus every increment (slowest).</li>
<li>A backup that has never been restored is an assumption. /mnt/backup is on the same disk as /mnt/data, so apply the <b>3-2-1 rule</b>: 3 copies, 2 media, 1 off-site.</li>
</ul>
<h3>Troubleshooting (from the sample log)</h3>
<ul>
<li><code>rsync: command not found</code> → install rsync. The trap logged BACKUP FAILED.</li>
<li><code>change_dir "/mnt/data" failed: Permission denied (13)</code> / rsync code 23 → the running user can't read the 2770 directory.</li>
<li>A broken fstab line can stop booting, so run <code>mount -a</code> first.</li>
<li>After Lab 6's UFW default deny, run <code>sudo ufw allow from 192.168.10.0/24 to any app Samba</code>.</li>
</ul>`,
  },
  {
    id: "lab6", num: 6, module: 4, week: "Week 14–15", points: 70,
    title: "CIS Benchmark Hardening, UFW, Fail2ban, Lynis Audit, and HTML Compliance Report",
    topic: "Module 4, Topic 12: Security Management, System Hardening, and Compliance",
    platform: "Ubuntu Server 24.04 + Windows Server 2022 · Lynis · UFW · Fail2ban",
    purpose: "Measure the server's security posture, harden it against the CIS benchmark, close network exposure, block brute-force logins, and prove the improvement with a before/after audit report.",
    notes: `
<h3>Scenario</h3>
<p>After a security review of the university's public-facing systems, ITSU asked every programme to harden its servers and submit evidence. The BSIT server hosting the registration-assistance portal comes first. It must align with a recognised benchmark, close unnecessary exposure, block brute-force logins, and produce an automated audit report ITSU can file under <b>RA 10173</b>.</p>
<h3>Roles</h3>
<table><tr><th>Member</th><th>Responsibility</th></tr>
<tr><td>1 · CIS Controls Implementer</td><td>Records the Lynis baseline, applies the ten CIS Level 1 controls and documents before and after.</td></tr>
<tr><td>2 · Firewall Configurator</td><td>Configures UFW and Windows Firewall and verifies each from the other guest.</td></tr>
<tr><td>3 · Fail2ban Lead</td><td>Installs Fail2ban, configures the SSH jail, and evidences a ban and its release.</td></tr>
<tr><td>4 · Lynis Auditor &amp; HTML Report Generator</td><td>Re-runs Lynis, writes the report script and compiles the submission.</td></tr></table>
<h3>Procedure and commands</h3>
<ol>
<li><b>Baseline first</b>: <code>sudo apt install lynis -y</code>, then <code>sudo lynis audit system 2&gt;&amp;1 | sudo tee /var/log/lynis_baseline.log</code> and <code>grep 'Hardening index'</code>. Record <code>lynis show version</code>.
<br><b>Ten CIS Level 1 controls:</b>
<ol>
<li>cramfs: <code>echo -e 'install cramfs /bin/false\\nblacklist cramfs' | sudo tee /etc/modprobe.d/cramfs.conf</code>, then <code>modprobe -n -v cramfs</code></li>
<li>/tmp noexec: check <code>findmnt /tmp</code> first (only works on a separate mount), and persist in fstab</li>
<li>&amp; 4. SSH: <code>/etc/ssh/sshd_config.d/00-cis.conf</code> → <code>PermitRootLogin no</code>, <code>MaxAuthTries 3</code>, then <code>sudo sshd -t</code>, <code>sudo sshd -T | grep -Ei 'permitrootlogin|maxauthtries'</code>, <code>sudo systemctl restart ssh</code></li>
<li value="5">Enable UFW (Step 2)</li>
<li><code>sudo apt install libpam-pwquality -y</code>, then set <code>minlen=12, dcredit=-1, ucredit=-1</code> in /etc/security/pwquality.conf</li>
<li>/etc/login.defs: <code>PASS_MAX_DAYS 90</code>, <code>PASS_MIN_DAYS 1</code>. For existing users, <code>sudo chage --maxdays 90 --mindays 1 &lt;user&gt;</code>, then <code>chage -l</code></li>
<li><code>echo sysadmin | sudo tee /etc/cron.allow</code>, <code>chown root:root</code>, <code>chmod 640</code>, then check <code>crontab -l</code></li>
<li>Sticky bit /tmp: verify the <code>t</code> in <code>stat -c %A /tmp</code></li>
<li>USB storage: <code>echo -e 'install usb-storage /bin/false\\nblacklist usb-storage' | sudo tee /etc/modprobe.d/usb-storage.conf</code></li>
</ol></li>
<li><b>UFW</b> (Fig. 4.3b: allow your own access first, scope every rule):
<pre>sudo ufw allow from 192.168.10.0/24 to any port 22 proto tcp comment 'SSH from lab LAN'
sudo ufw allow from 192.168.10.0/24 to any port 80 proto tcp comment 'HTTP'
sudo ufw allow from 192.168.10.0/24 to any port 443 proto tcp comment 'HTTPS'
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw enable
sudo ufw status verbose</pre>Verify from the Windows guest.</li>
<li><b>Windows Firewall</b>: <code>Set-NetFirewallProfile -Profile Domain,Private,Public -DefaultInboundAction Block</code>, then <code>New-NetFirewallRule</code> for TCP 3389, 80 and 443 with <code>-RemoteAddress 192.168.10.0/24 -Action Allow</code>. Scope or remove Lab 3's 8080 rule and verify from Ubuntu.</li>
<li><b>Fail2ban</b>: <code>sudo apt install fail2ban -y</code>, then <code>/etc/fail2ban/jail.local</code> (never jail.conf):
<pre>[sshd]
enabled = true
port = ssh
maxretry = 3
bantime = 600
findtime = 300
backend = systemd</pre>Run <code>sudo systemctl enable --now fail2ban</code> and <code>sudo fail2ban-client status sshd</code>.</li>
<li><b>Prove the ban</b>: from Windows, <code>ssh wrongpass@192.168.10.12</code> with a wrong password three times. The next attempt gives refused (reject) or a timeout (drop). Confirm in <code>status sshd</code>, then release with <code>sudo fail2ban-client set sshd unbanip 192.168.10.11</code>.</li>
<li><b>Re-audit</b> with the identical command → <code>/var/log/lynis_after.log</code>. Compare the index, warnings and suggestions (sample: 62 → 67).</li>
<li><b>gen_compliance_report.sh</b>: <code>set -Eeuo pipefail</code>; extract the index with <code>grep</code> + <code>tr -dc 0-9</code>; turn the warnings into <code>&lt;li&gt;</code> items with <code>sed</code>; write to <code>/var/www/html/compliance_report.html</code> (with sudo, nginx on port 80) and browse <code>http://192.168.10.12/compliance_report.html</code>.</li>
</ol>
<h3>Key concepts</h3>
<ul>
<li>The hardening index is meaningful only as a <b>before/after pair</b>, and it measures what Lynis tests, not whether the server is secure.</li>
<li>sshd keeps the <b>first</b> value per keyword (systemd keeps the last), so name the drop-in 00-.</li>
<li>Commented-out directives mean a <code>sed</code> on <code>PermitRootLogin yes</code> changes nothing.</li>
<li>Docker-published ports bypass UFW through their own iptables chain.</li>
<li>Default deny also closes Samba 445 (Lab 5) and Grafana 3000 / Prometheus 9090 (Lab 8).</li>
<li><code>PasswordAuthentication no</code> is safe only after key login is proven in a second session.</li>
</ul>
<h3>Troubleshooting</h3>
<ul>
<li>An empty cron.allow means root only, which breaks the sysadmin cron jobs from Labs 1A and 5.</li>
<li>The jail never bans → use <code>backend = systemd</code> (no auth.log on the minimised build).</li>
<li>CIS control numbers differ between versions → cite both numbers.</li>
<li>Take a snapshot before hardening so a control that breaks a service can be undone.</li>
</ul>`,
  },
];
