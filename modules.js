/* Modules 1–6: titles, study notes and the handout question sources.
 * Notes for Modules 2–6 are condensed from the ITP 141 module handouts (text, figures, Key Terms).
 * The Module 1 handout has not been provided, so Module 1 draws only on the lab worksheets. */
window.MODULES = [
  {
    id: 1, title: "Module 1", weeks: "Weeks 1–9", labs: "Labs 1A, 1B, 1C",
    subtitle: "Linux CLI, text processing, Bash, dual-OS build",
    note: "The Module 1 handout hasn't been provided. These questions cover only the Module 1 tools the Lab 2–6 worksheets use: pipes, redirection, grep/awk/sed/tr, tee, strict mode, traps, cron syntax and permissions.",
    available: true,
  },
  {
    id: 2, title: "Module 2", weeks: "Weeks 9–11", labs: "Lab 2 (60 pts)",
    subtitle: "Topic 8 · OS Maintenance, Updates & Service Management",
    note: "Questions from the Module 2 handout and from Lab 2.",
    available: true,
    notes: `
<p class="lead">"Module 1 provisions; Module 2 maintains." A working server sits where three pillars meet: <b>service management</b>, <b>patching and updates</b>, and <b>planned windows</b>. The relationship is <i>multiplicative</i>: neglect any one and the other two won't save you (Fig. 2.0).</p>
<h3>DLOs</h3>
<ul><li>8.1 Patch Windows Server 2022 (sconfig / Windows Update) and Ubuntu (apt).</li><li>8.2 Manage services on both OSs: start, stop, enable, disable, and recover a failure.</li><li>8.3 Analyse logs with <code>journalctl -p err</code> and Event Viewer.</li><li>8.4 Write a 4-step OS Maintenance SOP following ITIL.</li></ul>
<h3>systemd: five states, six verbs (Fig. 2.1)</h3>
<p>States: <b>inactive (dead)</b> → <b>activating</b> → <b>active (running)</b> → <b>deactivating</b> → back to inactive. A crash, OOM kill or failed dependency moves a unit into <b>failed</b>, which is a distinct state, not a synonym for stopped.</p>
<table><tr><th>Verb</th><th>Meaning</th></tr><tr><td>start</td><td>run it now</td></tr><tr><td>stop</td><td>deactivate it</td></tr><tr><td>restart</td><td>stop, then start</td></tr><tr><td>enable</td><td>auto-start at boot</td></tr><tr><td>disable</td><td>do not auto-start</td></tr><tr><td>status</td><td>state plus log</td></tr></table>
<p><b>Enable is not start.</b> A unit started but not enabled disappears at the next restart, and a reboot usually follows a patch.</p>
<h3>Windows: Service Control Manager (Fig. 2.2)</h3>
<table><tr><th>systemd</th><th>PowerShell</th></tr><tr><td>systemctl status</td><td>Get-Service</td></tr><tr><td>systemctl start / stop</td><td>Start-Service / Stop-Service</td></tr><tr><td>systemctl enable</td><td>Set-Service -StartupType Automatic</td></tr><tr><td>cron</td><td>Register-ScheduledTask (Task Scheduler)</td></tr></table>
<p>Windows states: Stopped, Starting, Running, Stopping, <b>Paused</b> (the only one that needs separate explanation). GUI: <code>services.msc</code>. Rule: <b>record the cmdlet, not the clicks</b>, because a console can't go in a script.</p>
<h3>apt vs dnf: seven operations (Fig. 2.3)</h3>
<table><tr><th>Operation</th><th>apt (Debian, .deb)</th><th>dnf (Red Hat, .rpm)</th></tr>
<tr><td>Refresh index</td><td>apt update</td><td>dnf check-update</td></tr><tr><td>List pending</td><td>apt list --upgradable</td><td>dnf list updates</td></tr><tr><td>Apply all</td><td>apt full-upgrade</td><td>dnf upgrade</td></tr><tr><td>Security only</td><td>unattended-upgrade</td><td>dnf update --security</td></tr><tr><td>Install one</td><td>apt install nginx</td><td>dnf install nginx</td></tr><tr><td>What is installed</td><td>dpkg -l | grep nginx</td><td>rpm -qa | grep nginx</td></tr><tr><td>Remove cleanly</td><td>apt autoremove</td><td>dnf autoremove</td></tr></table>
<p><b>update</b> refreshes the index and changes nothing; <b>upgrade</b> installs; <b>full-upgrade</b> may also <i>remove</i> packages, so read its list first. dnf succeeded yum.</p>
<h3>A controlled layer between vendor and production (Fig. 2.4)</h3>
<p>Direct pulls cause (1) wasted bandwidth and (2) identical servers <b>drifting apart</b>. On Windows, put <b>WSUS</b> in between: it caches once and releases only approved updates. Headless servers patch with <b>sconfig option 6</b>. On Ubuntu, <b>unattended-upgrades</b> applies the security pocket daily, configured in <code>/etc/apt/apt.conf.d/50unattended-upgrades</code>. WSUS is about approval; unattended-upgrades is about automation.</p>
<h3>Patch lifecycle: six stages (Fig. 2.5, NIST SP 800-40 Rev 4)</h3>
<p><b>Assess</b> (CVE review) → <b>Test</b> (on a snapshot) → <b>Approve</b> (sign-off) → <b>Deploy</b> (in the window) → <b>Verify</b> (smoke tests) → <b>Document</b> (the runbook). If Verify fails, roll back and reassess; that path is designed, not an exception. <b>Test and Verify</b> are the stages skipped under pressure.</p>
<h3>Maintenance window, Sat 22:00 – Sun 02:00 (Fig. 2.6)</h3>
<table><tr><th>Segment</th><th>Minutes</th><th>Time</th></tr><tr><td>Notify</td><td>30</td><td>22:00–22:30</td></tr><tr><td>Snapshot</td><td>60</td><td>22:30–23:30</td></tr><tr><td>Apply patches</td><td>90</td><td>23:30–01:00</td></tr><tr><td>Verify</td><td>30</td><td>01:00–01:30</td></tr><tr><td>Rollback slot</td><td>30</td><td>01:30–02:00</td></tr></table>
<p>Only 90 of 240 minutes apply anything. The rollback slot is <b>a quarter of the window and is never spent</b>. Email users <b>72 hours</b> before and confirm with the helpdesk. Agree the window <i>before</i> selecting the patch; a patch that won't fit waits a month.</p>
<h3>journalctl (Fig. 2.7)</h3>
<ul><li><code>-u &lt;unit&gt;</code>: all logs for one unit (<code>journalctl -u ssh.service</code>)</li><li><code>-f</code>: follow live (<code>journalctl -u nginx -f</code>)</li><li><code>--since</code>: an interval (<code>--since "2 hours ago"</code>)</li><li><code>-p err</code>: error level (<code>journalctl -p err -n 20</code>)</li><li><code>-b -1</code>: the previous boot</li></ul>
<p>Priorities: 0 emerg, 1 alert, 2 crit, 3 err, 4 warning, 5 notice, 6 info, 7 debug. Lower is more urgent, and <code>-p err</code> returns 0–3. Memorise <code>journalctl -u &lt;unit&gt; -p err --since</code>. Pipe output through grep/awk for a ranked count.</p>
<h3>Event Viewer (Fig. 2.8)</h3>
<p>Channels: <b>Application</b> (programs), <b>Security</b> (logons, audit), <b>System</b> (OS, drivers, services; open this first after a patch), <b>Setup</b> (update servicing), <b>Forwarded Events</b>. Mapping: -p err ↔ Level Error + Critical; -u ↔ Filter by Source; --since ↔ time range; -b -1 ↔ System log, previous boot; journal ↔ <code>Get-WinEvent -LogName System</code>. Prefer <b>Get-WinEvent</b>: it returns objects and runs against every server.</p>
<h3>The four-step SOP ↔ ITIL (Fig. 2.9)</h3>
<ol><li><b>Prepare</b> (Service Design): confirm the window, notify users and helpdesk, snapshot both guests, record the running services.</li><li><b>Assess &amp; Approve</b> (Change Management): review pending updates, test on staging, get written sign-off.</li><li><b>Apply</b> (Release &amp; Deployment): patch inside the window (sconfig and apt) and log every command.</li><li><b>Verify &amp; Document</b> (Service Operation): journalctl -p err and Event Viewer, then file the runbook entry.</li></ol>
<p>The runbook from step 4 feeds step 1 next month. Why four steps, not six? The lifecycle is what happens to a <i>patch</i> and belongs to the organisation. The SOP is what the person <i>on duty</i> does on the night.</p>`,
  },
  {
    id: 3, title: "Module 3", weeks: "Weeks 11–12", labs: "Lab 3",
    subtitle: "Topic 9 · Application Management & Server Application Deployment",
    note: "Questions from the Module 3 handout and from Lab 3.",
    available: true,
    notes: `
<p class="lead">Two current ways to deploy: install a web server on the OS (IIS, Apache/Nginx) or describe the app in a file and let <b>Docker Compose</b> bring it up. Both produce the same shape.</p>
<h3>The four-tier stack (Fig. 3.0)</h3>
<p>Client (browser) <b>—443 TLS→</b> Reverse proxy (Nginx or IIS) <b>—9000 FastCGI→</b> Application (PHP-FPM or Node) <b>—3306 MySQL→</b> Database (MariaDB or SQL Server). <b>Only the reverse proxy faces the internet</b>; the app and the DB listen on private interfaces.</p>
<h3>IIS on Windows Server 2022 (Fig. 3.1)</h3>
<ol><li>Add the role: <code>Install-WindowsFeature Web-Server -IncludeManagementTools</code></li><li>Create the site: <code>New-Website -Name Test -Port 8080 -PhysicalPath C:\\www</code></li><li>Open the port: <code>New-NetFirewallRule -LocalPort 8080 -Protocol TCP -Action Allow</code>. Otherwise Windows silently drops every packet.</li><li>Verify: <code>curl http://localhost:8080 -UseBasicParsing</code> → StatusCode 200</li></ol>
<p>Why 8080? Port 80 is often taken, 8080 needs no privileged binding, and nothing you do disturbs a real site. Record the PowerShell, not the clicks.</p>
<h3>Apache vs Nginx (Fig. 3.2)</h3>
<table><tr><th></th><th>Apache (apache2)</th><th>Nginx (nginx)</th></tr><tr><td>Concurrency</td><td>process/thread per connection</td><td>event loop; one worker serves thousands</td></tr><tr><td>Config</td><td>httpd.conf + per-directory .htaccess</td><td>nginx.conf only</td></tr><tr><td>Modules</td><td>loaded at runtime, large ecosystem</td><td>compiled in, smaller faster core</td></tr><tr><td>Best at</td><td>shared hosting, legacy PHP, mod_rewrite</td><td>reverse proxy, static files, concurrency</td></tr></table>
<p>The concurrency model explains all the other differences. This course uses <b>Nginx</b>.</p>
<h3>Why containers (Fig. 3.3)</h3>
<p>Installed on the server vs packaged as a container. Dependencies: system-wide and colliding, vs bundled in the image. Reproducibility: built by hand, vs the image is the specification. Isolation: one app can exhaust the machine, vs its own filesystem, network and limits. Rollback: "uninstall and hope", vs start the previous image tag. Handover: a runbook, vs a file another admin runs. Boundary: a hypervisor, vs a kernel namespace (weaker by design). <b>A container is not a small VM</b>: it shares the host kernel, starts in about a second, and isolates less strongly (NIST SP 800-190). The industry moved for reproducibility and isolation, not raw speed.</p>
<h3>Docker CE (Fig. 3.4)</h3>
<p><b>Dockerfile</b> (recipe: FROM, COPY, RUN, CMD) → <b>image</b> (read-only, layered, tagged; <code>docker build</code>) → <b>container</b> (image + writable layer; <code>docker run</code>) → <b>registry</b> (<code>docker push / pull</code>). <b>Volumes</b> hold data that must survive the container. <b>Networks</b> let containers find each other by name. Install from Docker's own repository, because the <code>docker.io</code> package lags.</p>
<h3>Lab 3 topology (Fig. 3.5) and the Compose file (Fig. 3.6)</h3>
<p>Browser → <b>web</b> (nginx:alpine, publishes 8080) → <b>app</b> (php:8.3-fpm, port 9000, publishes nothing) → <b>db</b> (mariadb:11, 3306, publishes nothing, named volume <code>dbdata:/var/lib/mysql</code>), all on the private network <i>appnet</i>. The DB is unreachable from the LAN <b>by construction, not configuration</b>. The app finds it as <code>DB_HOST: db</code>.</p>
<p>Six keys: <b>services</b> (one per container), <b>image</b> (always tag explicitly), <b>ports</b> (only where reachable from outside), <b>volumes</b> (data that outlives the container), <b>environment</b> (configuration, never secrets), <b>depends_on</b> (start order, <i>not readiness</i>). YAML: indentation matters and tabs are rejected. <b>depends_on waits for the container, not the service.</b> MariaDB says "started" and then refuses connections for several seconds. Fix it with a healthcheck plus a condition, or a retry loop.</p>
<h3>deploy.sh (Fig. 3.7)</h3>
<ol><li>Guard: <code>set -euo pipefail</code></li><li>Arm: <code>trap rollback ERR</code>, where <code>rollback() { echo "FAILED at $LINENO"; docker compose down; exit 1; }</code></li><li>Pull: <code>docker compose pull</code></li><li>Start: <code>docker compose up -d</code></li><li>Check: <code>for i in {1..10}; do curl -fs http://localhost:8080 &gt;/dev/null &amp;&amp; exit 0; sleep 3; done; exit 1</code></li></ol>
<p><b>The health check is the point.</b> Without it the script reports success when the containers start, which isn't the same as working. The exit code is what a scheduler, pipeline or colleague reads.</p>
<h3>Container health (Fig. 3.8)</h3>
<p><code>docker compose ps</code> tells you the state; <code>docker compose logs db --tail 20</code> tells you the cause. <b>Up</b>: running. <b>Up (healthy)</b>: the check is passing. <b>Up (unhealthy)</b>: running and failing. <b>Restarting</b>: a crash loop, so read the logs. <b>Exited (1)</b>: stopped with an error. <b>Unhealthy deserves more suspicion than Exited</b>, because it keeps taking traffic.</p>
<h3>Least privilege (Fig. 3.9)</h3>
<p>Anti-pattern: root (Ubuntu), LocalSystem (Windows), UID 0 in a container. One flaw becomes the whole host. Correct: <code>useradd --system</code> named in the unit, a dedicated <b>Application Pool identity</b>, or <code>user: "1000:1000"</code> with read-only mounts. Least privilege is the default, not the hardening step (Saltzer &amp; Schroeder, 1975).</p>
<h3>Validating a deployment (Fig. 3.10)</h3>
<ol><li>Deploy: <code>./deploy.sh</code> exits 0</li><li>Smoke test: curl returns HTTP 200</li><li>Port check: listening, and only where intended</li><li>Log review: no errors in the first minute</li></ol>
<p>Each catches what the previous one misses. They return in Module 6 as monitoring.</p>`,
  },
  {
    id: 4, title: "Module 4", weeks: "Weeks 12–15", labs: "Labs 4 (65), 5 (65), 6 (70)",
    subtitle: "Topics 10–12 · Identity, Storage & Backup, Security Hardening",
    note: "Questions from the Module 4 handout and from Labs 4, 5 and 6.",
    available: true,
    notes: `
<p class="lead">The <b>governance</b> module: who may do what (Topic 10), where the data lives (Topic 11), and how it is defended (Topic 12). Three labs worth 200 points, all cumulative. All three fail the same way: <b>silently</b>. Legal context: <b>RA 10173</b>, the Data Privacy Act of 2012 (National Privacy Commission), which requires access control, audit trails and the ability to restore availability.</p>
<h2>Topic 10 · Identity</h2>
<p><b>Authentication</b> answers "who are you?": settled once at login, by something you know, hold or are (PAM or the domain controller). <b>Authorization</b> answers "what may you do?": re-evaluated on every action (groups, file mode, sudoers, GPO) and checked by the resource itself. Weak authorization is harder to detect because nothing unusual happens (Fig. 4.1).</p>
<p><b>Account lifecycle</b> (Fig. 4.1a): Provision (on joining) → Modify (on role change) → Review (quarterly) → <b>Disable</b> (on leaving, same day) → Delete (after retention). Stage 4 is where institutions fail. Decide the end date at provisioning. Disabled is not deleted.</p>
<p><b>dorsu.lab</b> (Fig. 4.1b), under IT_Department: <b>Admins</b> (a.santos, j.reyes, full rights), <b>Developers</b> (m.cruz, r.dela-cruz, deploy and restart), <b>HelpDesk</b> (l.tan, p.uy, reset passwords only). An OU boundary is a policy boundary, so design around rules, not the org chart.</p>
<p><b>LSDOU</b> (Fig. 4.1c): Local → Site → Domain (password and lockout policy) → OU (campus policy). The last to write wins. <b>Enforced</b> protects a higher layer; <b>Block Inheritance</b> stops one reaching an OU. <code>gpresult /r</code> is the only reliable answer.</p>
<p><b>Linux identity</b> (Fig. 4.1d): <code>/etc/passwd</code> (everyone; <code>m.cruz:x:1001:1500::/home/m.cruz:/bin/bash</code>), <code>/etc/shadow</code> (root only; hash and ageing), <code>/etc/group</code> (everyone; <code>developers:x:1500:m.cruz,r.dela-cruz</code>). UID 0 is root. A role becomes a right in four steps: role "developers" → <code>groupadd developers</code> → <code>/etc/sudoers.d/developers</code> → <code>usermod -aG developers m.cruz</code>. Grant to groups, one file per role, always through <code>visudo</code>, and <b>test the denial too</b>. <b>PAM</b> (/etc/pam.d) sits under sudo, ssh and login and enforces password quality and lockout.</p>
<p><b>auditd</b> (Fig. 4.1e): <code>-w /etc/passwd -k identity</code>, <code>-w /etc/group -k identity</code>, <code>-w /etc/sudoers.d/ -k privilege</code>, <code>-w /var/log/auth.log -k logins</code>. Search with <code>ausearch -k identity</code>. The key turns a log into an answer. Rules in <code>/etc/audit/rules.d/</code> survive a reboot; <code>auditctl</code> rules don't.</p>
<h2>Topic 11 · Storage</h2>
<p><b>LVM</b> (Fig. 4.2): physical disk <code>/dev/sdb</code> → PV (<code>pvcreate /dev/sdb</code>) → VG, a pool of extents (<code>vgcreate vgdata /dev/sdb</code>) → LV (<code>lvcreate -L 20G -n lvrecords</code>), formatted and mounted.</p>
<p><b>Extend without downtime</b> (Fig. 4.2a): <code>vgs</code> (check free) → <code>lvextend -L +10G /dev/vgdata/lvrecords</code> (the volume) → <code>resize2fs /dev/vgdata/lvrecords</code> (the filesystem) → <code>df -h /records</code> (still mounted). The order can't be reversed, and <code>lvextend -r</code> does both. Shrinking is not the reverse and is not safe online.</p>
<p><b>Samba</b> (Fig. 4.2b): <code>[bsit-share] path = /srv/bsit-share, browseable = yes, read only = no, valid users = @developers</code>, opened as <code>\\\\192.168.10.12\\bsit-share</code>. Samba keeps its <b>own password database</b>, so a user needs <code>smbpasswd -a</code>.</p>
<p><b>Backup arithmetic</b> (Fig. 4.2c), 100 GB changing 5 GB a day over 4 weeks: <b>Full</b> ≈ 2,800 GB, restore one set. <b>Incremental</b> ≈ 520 GB, restore up to 7 sets in order. <b>Differential</b> ≈ 820 GB, restore two sets. Decide on <b>restore time, not disk space</b>. The automation is Module 1's rsync script (timestamped directory, cron, log rotation). An untested backup is an assumption.</p>
<h2>Topic 12 · Security</h2>
<p><b>CIS Benchmarks</b> are prescriptive: one document per product, giving the command and how to verify it. Level 1 is safe anywhere; Level 2 trades function. <b>NIST SP 800-53</b> is descriptive: a catalogue of control objectives (Access Control, Audit and Accountability, Configuration Management, System and Communications Protection) with Low, Moderate and High baselines. They are <b>complements</b>: CIS tells you what to type, NIST tells you what to say when asked why (Fig. 4.3).</p>
<p><b>Ten CIS Level 1 controls</b> (Fig. 4.3a): 1 <code>PermitRootLogin no</code> · 2 <code>PasswordAuthentication no</code> · 3 <code>ufw default deny incoming</code> · 4 <code>PASS_MAX_DAYS 90</code> · 5 <code>pam_pwquality minlen=14</code> · 6 <code>/etc/cron.allow</code> · 7 legal banner <code>/etc/issue.net</code> · 8 <code>systemctl enable auditd</code> · 9 <code>/dev/shm noexec,nosuid</code> · 10 <code>apt purge xserver-*</code>. <b>Measure first</b> with Lynis.</p>
<p><b>Default deny</b> (Fig. 4.3b). UFW: <code>ufw allow from 192.168.10.0/24 to any port 22 proto tcp</code>, then <code>ufw default deny incoming</code>, then <code>ufw enable</code>. Windows: <code>New-NetFirewallRule -DisplayName RDP -RemoteAddress 192.168.10.0/24 -LocalPort 3389 -Action Allow</code>, then <code>Set-NetFirewallProfile -DefaultInbound Block</code>. Steps: (1) add the rule that preserves your own access, (2) only then set deny, (3) scope every allow to a source, (4) verify from the other guest, not locally.</p>
<p><b>Fail2ban</b> (Fig. 4.3c): Watch the auth log → Match a pattern → Count (5 within 600 s) → Ban for bantime → Release. Edit <code>jail.local</code>, never <code>jail.conf</code>. Check with <code>fail2ban-client status sshd</code>.</p>
<p><b>SSH keys</b> (Fig. 4.3d): the private key <code>~/.ssh/id_ed25519</code> stays put; <code>ssh-copy-id</code> copies the public half to <code>~/.ssh/authorized_keys</code> once; every later login signs a challenge. A 256-bit key can't be guessed or phished, is revoked per host by deleting one line, and leaves Fail2ban nothing to do. Test the key in a second session <i>before</i> setting PasswordAuthentication no.</p>
<p><b>Lynis</b> (Fig. 4.3e): Baseline → Harden (ten controls, one at a time) → Re-audit (identical command) → Report (HTML built by Bash). Example hardening index: 62 → 78, meaningful only as a pair. The report script uses strict mode (Topic 5) and grep, tr and sed (Topic 2).</p>`,
  },
  {
    id: 5, title: "Module 5", weeks: "Weeks 15–17", labs: "Lab 7 (60 pts) + Topic 14 deliverable",
    subtitle: "Topics 13–14 · Microsoft Azure & Infrastructure as Code (Terraform)",
    note: "Questions from the Module 5 handout. There's no Lab 7 worksheet yet.",
    available: true,
    notes: `
<p class="lead">The same administration, on somebody else's hardware. Topic 13 builds by hand in the Azure Portal; Topic 14 replaces the clicking with Terraform. Note 2 governs both: <b>free tier only</b>, and every exercise ends by deleting what it created. Nothing you learned stops applying: a cloud VM still needs a hostname, a firewall rule, a key and a patching schedule.</p>
<h2>Topic 13 · Microsoft Azure</h2>
<p><b>Five NIST characteristics</b> (Fig. 5.1; Mell &amp; Grance 2011): <b>On demand</b> (no human in the way), <b>Broad access</b> (any standard client), <b>Pooled</b> (one estate, many tenants), <b>Elastic</b> (scales in minutes), <b>Measured</b> (metered and billed). Missing one, it's "somebody's server with a web page". On premises, provisioning takes weeks, a wrong decision costs whether or not it was right, and the discipline is keeping hardware busy. On Azure, provisioning takes three minutes, a wrong decision costs only the hours it ran, and the discipline is <b>destroying what you created</b>.</p>
<p><b>IaaS / PaaS / SaaS</b> (Fig. 5.1a) are three cut points through one stack (Applications, Data, Runtime, OS, Virtualisation, Servers &amp; storage, Networking). <b>IaaS</b>: you manage the apps, data, runtime and OS. <b>PaaS</b>: you manage the apps and data. <b>SaaS</b>: the provider manages everything. The Lab 7 VM is IaaS, so <b>Azure will not patch your Ubuntu</b> and Module 2 still applies.</p>
<p><b>Free account</b> (Fig. 5.1b). <b>Azure for Students</b> (recommended): institutional email, no credit card, USD 100 for 12 months, no way to be charged. <b>Azure Free Account</b>: card required, USD 200 for 30 days, a charge is possible. Three habits: filter on free-eligible, set a budget alert at the smallest amount, delete the group every session.</p>
<p><b>Containment</b> (Fig. 5.1c): <b>Tenant</b> (dorsu.onmicrosoft.com, the directory) → <b>Subscription</b> (Azure for Students, the billing boundary) → <b>Resource group</b> (DOrSU-Lab7-rg, created into and deleted whole) → <b>Resources</b>. One VM is five of them: lab7-vm, lab7-vm_OsDisk, lab7-vm-vnet, lab7-vm-ip and lab7-vm-nic. Use one region, <b>Southeast Asia</b>, the nearest to Mati City.</p>
<p><b>Create the VM</b> (Fig. 5.1d): Ubuntu Server 24.04 LTS · <b>Standard_B1s</b> (1 vCPU, 1 GiB) · SSH public key (from Module 4) · inbound <b>port 22 only</b> · estimated cost 0.00 USD/month.</p>
<p><b>Four states</b> (Fig. 5.1e): <b>Running</b> (compute, disk and IP billed) → <b>Shut down inside</b> (compute still reserved: <i>the trap</i>) → <b>Deallocated</b> (disk and IP only, cheaper) → <b>Deleted</b> (free). <code>sudo shutdown</code> doesn't deallocate. Deleting a VM leaves the disk, NIC and public IP still billing, so <b>delete the group, not the machine</b>. Lab 7 (60 pts, Portal only) is marked partly on an <b>empty resource group</b>.</p>
<h2>Topic 14 · Terraform (IaC)</h2>
<p><b>Why clicking doesn't scale</b> (Fig. 5.2): a second environment is similar but unprovable, versus run the file again and get the same thing. Review: nothing to review, versus <code>terraform plan</code> shows it first. Handover: a runbook, versus a file the next person runs. Drift: found by accident months later, versus the file produced the environment. Teardown: you must remember everything, versus <code>terraform destroy</code> already knows. It's the Compose argument one layer lower (Morris, 2020).</p>
<p><b>Getting Terraform</b> (Fig. 5.2a): install it on the guest from HashiCorp's repository and run <code>az login</code>, or use <b>Azure Cloud Shell</b> (recommended; already installed and authenticated). Either way ends with <code>terraform version</code> working and <code>az account show --query name -o tsv</code> printing "Azure for Students".</p>
<p><b>main.tf</b> (Fig. 5.2b):</p>
<pre>terraform { required_providers { azurerm = { source = "hashicorp/azurerm" } } }
provider "azurerm" { features {} }
variable "location" { type = string  default = "Southeast Asia" }
resource "azurerm_resource_group" "lab" {
  name     = "rg-itp141-lab"
  location = var.location
}</pre>
<p><b>terraform</b> says which providers it needs · <b>provider</b> is the platform to talk to · <b>variable</b> is a value you can change alone (read it as <code>var.name</code>) · <b>resource</b> is something to create. A resource has two names: the <b>type</b>, then a <b>local label</b>.</p>
<p><b>Workflow</b> (Fig. 5.2c): <code>terraform init</code> (once per directory) → <code>terraform plan</code> (changes nothing) → <code>terraform apply</code> (you type <i>yes</i>) → <code>terraform destroy</code> (removes what it created, using its <b>state</b>). Plan symbols: <b>+</b> create, <b>~</b> change in place, <b>−</b> destroy. An unexpected minus means stop and re-read.</p>
<p><b>Topic 14 deliverable</b> (individual): a screenshot of <code>terraform version</code>, a screenshot of the plan output, and a <code>main.tf</code> with terraform, provider, at least one variable and at least one resource block.</p>`,
  },
  {
    id: 6, title: "Module 6", weeks: "Weeks 17–18", labs: "Lab 8 (75 pts) + Final exam",
    subtitle: "Topics 15–17 · Monitoring, DR & Documentation, Final Examination Week",
    note: "Questions from the Module 6 handout. There's no Lab 8 worksheet yet.",
    available: true,
    notes: `
<p class="lead">The question deferred all term: <i>when a server fails unattended, does anybody find out, and can it be back inside the promised time?</i> Monitoring answers the first half; disaster recovery answers the second. An alert nobody acts on is noise, and a plan nobody has rehearsed is fiction. Lab 8 (75 pts, the largest in ITP 141) belongs to Topic 16.</p>
<h2>Topic 15 · Monitoring (Part A)</h2>
<p><b>Stack</b> (Fig. 6.1): <b>Node Exporter :9100</b> reads the machine on every host → (scrape) → <b>Prometheus :9090</b> scrapes and stores in a time-series DB and evaluates rules → (query) → <b>Grafana :3000</b> draws it → (fires) → <b>Alertmanager :9093</b> groups, dedupes, routes and tells a person. <b>Prometheus pulls</b>, so a target that stops answering is itself detectable. Every component is replaceable because the interfaces are public HTTP.</p>
<p><b>Install</b> (Fig. 6.1a): <code>apt install</code> each one; each is a systemd unit (enable ≠ start still applies).</p>
<pre>global:
  scrape_interval: 15s
rule_files:
  - "/etc/prometheus/rules/*.yml"
scrape_configs:
  - job_name: "prometheus"
    static_configs: [ { targets: ["localhost:9090"] } ]
  - job_name: "node"
    static_configs: [ { targets: ["localhost:9100"] } ]</pre>
<p>A target is a host and a port. Both must read <b>UP</b> on localhost:9090/targets.</p>
<p><b>Five panels</b> (Fig. 6.1b): CPU <code>node_cpu_seconds_total</code> · Memory <code>node_memory_MemAvailable_bytes</code> · Disk <code>node_filesystem_avail_bytes</code> · Uptime <code>node_boot_time_seconds</code> · Network <code>node_network_receive_bytes_total</code>. Marked on real data, not layout. <b>Read PromQL as</b>: metric → label filter <code>{}</code> → function over a range in square brackets, e.g. <code>rate(...)</code> (turns a counter into per-second) → arithmetic (100 − idle = % busy).</p>
<p><b>Alert rules</b> (Fig. 6.1c): <b>HighCPU</b> &gt; 80 <code>for: 5m</code>; <b>DiskHigh</b> &gt; 85 <code>for: 10m</code>. The four parts are <b>expr</b> (the condition), <b>for</b> (how long it must hold), <b>labels</b> (<code>severity: warning</code>, used for routing) and <b>annotations</b> (the sentence a human reads). <b>No for clause, no alerting</b>: otherwise it fires on every transient and people filter the mail.</p>
<p><b>IT Run Book</b> (Fig. 6.1d), seven sections: 1 Service (what it is, who owns it) · 2 Architecture · 3 Healthy state · <b>4 Alert to action</b> (the first move; read first) · 5 Commands (restart, failover, rollback) · 6 Escalation · 7 History. Test it by handing it to a classmate who has never seen the service and asking them to restart it.</p>
<p><b>Change request</b> (Fig. 6.1e), six fields: What · Why · Risk · <b>Backout</b> (tested, timed, <b>never blank</b>) · Window · Approver. Types: <b>Standard</b> (pre-approved, e.g. adding a monitoring target), <b>Normal</b> (approved before), <b>Emergency</b> (acted on first, documented after). Emergency is a type, not an excuse: it skips prior approval and nothing else.</p>
<h2>Topic 16 · DR planning, snapshot restore, documentation</h2>
<p><b>RPO</b> (Recovery Point Objective) sits before the failure: how much data you may lose, so it drives <b>how often backups run</b>. Lab 8: ≤ <b>4 hours</b>. <b>RTO</b> (Recovery Time Objective) sits after it: how long the service may be down, so it drives <b>how fast the restore must be</b>. Lab 8: ≤ <b>2 hours</b>. Both are promises to the business, not machine settings. An RTO never timed is a claim (Fig. 6.2).</p>
<p><b>Alert to a person</b> (Fig. 6.2a): expression true for the whole for clause → Prometheus fires → routed by severity (grouped, deduplicated) → contact point (email or webhook) → a person opens run book section 4. <b>Grouping</b> sends one message, not twenty. <b>Repeat interval</b> re-notifies, but not every minute. <b>Silences</b> keep a planned window quiet. Test the channel before you need it: fire a deliberate alert and keep the evidence.</p>
<p><b>Restore rehearsal</b> (Fig. 6.2b): 1 Snapshot (e.g. Pre-DR-Test at 21:04) → 2 Break it (stop a unit, delete a file) → 3 Detect (by monitoring, not a human) → 4 Restore (roll back to the snapshot) → 5 Verify (it answers; stop the clock). It measures <b>time to detect</b> (were the for clauses right?), <b>time to restore</b> (was the RTO realistic?) and <b>snapshot age</b> (is the RPO met?). The same workflow applies in Azure.</p>
<p><b>DR plan</b> (Fig. 6.2c), failover in five steps: <b>Declare</b> (against a stated trigger) → <b>Notify</b> (from a prepared call list) → <b>Restore</b> (snapshot or backup, standby host) → <b>Verify</b> (five panels, then a real user action) → <b>Stand down</b> (record times, file, update the run book). The Draw.io diagram shows every host (name and address), every service (where it runs and its port), every flow (direction and protocol), the backup path including the off-site copy, and the failover path <b>in a different colour</b>. Another group must be able to follow it.</p>
<p><b>IT project proposal</b> (Fig. 6.2d): 1 Problem (in the organisation's language) · 2 Options (at least two, including <b>doing nothing</b>) · 3 Recommendation (grounded in a standard: CIS, NIST or ITIL) · 4 Costs (acquisition, running, inaction) · 5 Risks (with mitigation) · 6 Timeline (phases, each with a named owner). Cost the do-nothing option (CLO 4).</p>
<h2>Topic 17 · Final Examination Week (Fig. 6.3)</h2>
<table><tr><th>Module</th><th>Weeks</th><th>Focus</th><th>Labs</th></tr><tr><td>1</td><td>1–9</td><td>Shell, text processing, dual-OS build</td><td>1A, 1B, 1C</td></tr><tr><td>2</td><td>9–11</td><td>Services, patching, the four-step SOP</td><td>2</td></tr><tr><td>3</td><td>11–12</td><td>IIS, Nginx, Docker Compose</td><td>3</td></tr><tr><td>4</td><td>12–15</td><td>Identity, storage, CIS hardening</td><td>4, 5, 6</td></tr><tr><td>5</td><td>15–17</td><td>Azure free tier and Terraform</td><td>7</td></tr><tr><td>6</td><td>17–18</td><td>Monitoring, DR, documentation</td><td>8</td></tr></table>
<p>Four kinds of question: <b>Recall</b> (what a term means; from the Key Terms) · <b>Diagnosis</b> (where you'd look first; from the lab work) · <b>Comparison</b> (choose one and defend it) · <b>Judgement</b> (cite the standard; <b>carries the most marks</b>). Five-minute group presentations, a comprehensive review quiz, and a written and practical exam. Career readiness: <i>measure before you change, script what you repeat, document what you did.</i></p>`,
  },
];

/* Question sources drawn straight from the module handouts (Modules 2–6). */
window.HANDOUTS = [2, 3, 4, 5, 6].map((n) => ({
  id: "mod" + n, num: n, module: n, handout: true,
  title: MODULES.find((m) => m.id === n).subtitle,
}));
