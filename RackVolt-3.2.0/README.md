# RackVolt v3.2.0

Private, bilingual GPU server power simulator. The self-hosted package includes a server-side login, 15 chassis records and four NVIDIA accelerator families. No monitoring agent or live infrastructure access is involved.

## First run

1. Upload the entire ZIP using your private transfer method. Extract it outside any web root. Keep the folder together. This is a Python web app. Publishing the static assets directly bypasses sign-in.
2. Use Python 3.10 or later with OpenSSL scrypt support. No extra package is needed for local use. In the extracted folder, run the following commands on macOS or Linux.

```sh
chmod 700 private
chmod 600 private/account.json
python3 serve.py
```

3. Open [English](http://127.0.0.1:8765/?lang=en) or [فارسی](http://127.0.0.1:8765/?lang=fa) in Chrome on the same computer. Use the account supplied for this release. Press Ctrl+C to stop. On Windows use `py -3 serve.py` and restrict the folder to the current account.
4. If the server is remote, leave the launcher running there. On your Mac, open a second terminal and replace the example SSH destination below with your login and server. Then use the same two browser links. This method needs no public port.

```sh
ssh -N -L 127.0.0.1:8765:127.0.0.1:8765 user@your-private-host
```

## Authentication and private hosting

The initial password was supplied in a conversation and is short. Change it before allowing network access. Stop the service, run `python3 serve.py --change-password` in the release folder, enter a unique password of 12 or more characters when prompted, and restart. The account file contains a salted scrypt verifier. Keep the ZIP and the entire folder private. The file belongs outside all public directories. A source-only checkout without an account requires the same setup command and will ask for a username.

Sign-in covers the page, JavaScript, styles, templates and fonts. Sessions expire after eight hours or a process restart. Sign out revokes the session. Six failed logins within five minutes temporarily block new attempts across the single account. Local storage, saved configurations, personal links and exported reports remain on the browser device after sign-out. Use a dedicated browser profile. The hosted website has its own owner-only access policy.

The included Python launcher listens on 127.0.0.1 for local or SSH-tunneled use. To serve a private HTTPS hostname, use a production WSGI server such as Gunicorn installed in a private Python environment, with one worker because sessions live in memory. Keep the backend on loopback and configure a private reverse proxy for **every** path. Replace the illustrative name and addresses. Do not expose this service on the public internet.

```sh
export RACKVOLT_ORIGIN=https://rackvolt.example.internal
gunicorn --workers 1 --threads 4 --bind 127.0.0.1:8765 wsgi:application
```

An Nginx example for a private HTTPS virtual host is in `nginx-location.conf.example`. Use a dedicated hostname with TLS, private network access controls, a matching Host header and no caching. The origin must match the browser URL exactly with no path. A static-only hosting account cannot run the authenticated version.

## Manufacturer references

Open **Specs & sources** to filter by manufacturer or GPU, search for a chassis, or store personal HTTPS links in this browser. The **Manuals & PDFs** button beside the chassis narrows the catalog to the active GPU. The OEMs are NVIDIA, GIGABYTE, Lenovo, Dell, HPE and Supermicro. The catalog links to manufacturer-hosted documents. Some manuals use a vendor documentation page. Links require an internet connection when opened. GPU architecture and MIG documents describe the platform and partitioning. Always use the exact server manual for power distribution and inlet wiring.

Choosing a server example updates the PSU settings. It preserves the AC demand for the same GPU. Changing to another GPU loads its example demand. A changed PSU count rebuilds the cords and phase assignments. Check the power supply model, voltage, branch circuit and actual cabling. A numerical pass is a planning result. Supermicro 6600 W profiles model two cords per PSU on one PDU and phase with equal current. Verify the actual modules, particularly for NB3RT. The DGX AC profiles use system maximum values when starting from sample loads. DGX B300 busbar operation is outside this simulation. Use Configure & export LOM to compare OEM limits with a component estimate. Power per component and generic slot counts are assumptions. Unknown airflow is blank. Imported LOMs recalculate DC totals using the active efficiency. GIGABYTE G894 at 220 V uses the lower current and output at the overlapping published boundary. The rated 3,000 W cap is used when the table lists 3,002.4 W. For unsupported voltage points the page warns that the result is hypothetical.

## Set the full-load demand

- Use **Max server AC** for a quick manual kW assumption or **Catalog / LOM → Catalog entry** for W or kW with a source. Enter the maximum active AC input of the entire configured server at the selected voltage. Match the chassis, cooling, GPU and CPU options, power limits and PSU redundancy mode. Use an OEM planner estimate if the exact manufacturer maximum is unavailable. Enter a PDF value manually. A recent measured peak, GPU TDP, kVA and the sum of PSU outputs have different meanings.
- Use **Catalog / LOM → Import file / LOM** to choose a file, or paste rows and select **Review data**. Select the server row where applicable. Check the preview and apply. Supported formats are UTF-8 CSV, TSV, JSON objects or arrays, and one values-only XLSX sheet in a current Chrome browser. Use plain numbers without units or thousands separators, up to 2 MiB per file, 500 data rows and 48 columns. Formulas and macros are unsupported. Follow the templates, as vendor-specific LOM layouts need column mapping first.
- **dist/examples/catalog.csv** accepts one of `max_ac_w` and `max_ac_kw` per row. Optional fields are `model`, `source`, `platform` (B200, B300, H100, H200, custom), `voltage_v`, and the pair `psu_count` and `psu_w`. The simulator must already match the voltage and platform if specified. For a different accelerator choose **Custom GPU**. The accepted AC range is 0.1–40 kW.
- **dist/examples/lom.csv** uses `type,description,quantity,unit_w`. Supply DC watts per unit for GPUs and all other significant components such as CPU, RAM, NIC, Storage, Fan and Other. Include the board and ancillary consumption without double counting. The estimate equals total component DC W divided by efficiency as a fraction, rounded up to the next whole watt. PSU rows are excluded. Review efficiency in **Electrical settings** and reapply the estimate if it changes.
- **dist/examples/psu.csv** changes capacity and keeps demand unchanged. The model uses 2–12 identical PSUs with one independent AC inlet per module. Changing the count rebuilds cable and phase assignments. Confirm actual wiring. A list of part numbers alone cannot establish input demand.

The full-load switch requires 100% of the AC demand during a feed outage. A lower target assumes effective power capping. Each energized PSU shares load equally. Check both **Lose A** and **Lose B**. Capacity is limited by the connected PSU, cord, per-phase, PDU and feed constraints. The model covers steady state and assumes immediate transfer. Confirm transients, derating, protection, actual continuous current limits, cooling, physical routing and redundancy with the equipment manufacturer and an electrical engineer before installation.

## Optional tests

Run the access checks with `python3 -B tests/test_access.py`. With Node.js 20+ installed, run `node --test tests/*.test.mjs` in a Unix shell or `node --test tests/power.test.mjs tests/import.test.mjs tests/hardware.test.mjs` on Windows. The license for the bundled typefaces is in `dist/fonts/OFL.txt`.

---

<div dir="rtl" lang="fa">

# راهنمای فارسی

## راه‌اندازی روی میزبان شخصی

۱. فایل ZIP را به‌صورت خصوصی به سرور منتقل و در یک پوشه خارج از ریشهٔ وب استخراج کنید. همهٔ فایل‌ها را کنار هم نگه دارید. ارائهٔ مستقیم پوشهٔ <bdi>dist</bdi> باعث دور زدن صفحهٔ ورود می‌شود. این نسخه به پایتون ۳٫۱۰ یا بالاتر با پشتیبانی از <bdi>scrypt</bdi> نیاز دارد.

۲. در پوشهٔ استخراج‌شده دستور <code dir="ltr">python3 serve.py</code> را اجرا کنید. در همان رایانه <a href="http://127.0.0.1:8765/?lang=fa">نسخهٔ فارسی</a> یا <a href="http://127.0.0.1:8765/?lang=en">نسخهٔ انگلیسی</a> را در کروم باز کنید. برای دسترسی از مک به سرور راه دور، از تونل SSH در راهنمای انگلیسی بالا استفاده کنید.

۳. رمز اولیه کوتاه است و در گفت‌وگو وارد شده است. پیش از دسترسی شبکه، برنامه را متوقف کنید، دستور <code dir="ltr">python3 serve.py --change-password</code> را اجرا و رمز جدیدی با حداقل ۱۲ نویسه تعیین کنید. سپس برنامه را دوباره راه‌اندازی کنید. پوشهٔ <bdi>private</bdi> و فایل ZIP باید محرمانه بمانند. نشست‌ها پس از هشت ساعت یا راه‌اندازی دوباره منقضی می‌شوند. خروج از برنامه، سناریوها و لینک‌های ذخیره‌شده در مرورگر را پاک نمی‌کند.

۴. برای دامنهٔ خصوصی، مطابق بخش انگلیسی از وب‌سرور سازگار با WSGI و یک پراکسی معکوس خصوصی HTTPS برای همهٔ مسیرها استفاده کنید. برنامه را روی اینترنت عمومی قرار ندهید.

## مستندات سازندگان

در «مشخصات و منابع» سازنده، مدل سرور و GPU را فیلتر کنید. «دفترچه و PDF» مدارک مرتبط با پردازندهٔ جاری را نشان می‌دهد. می‌توانید برای تجهیزات دیگر دو لینک شخصی ذخیره کنید. برای مدل‌هایی که تعداد ورودی هر منبع تأیید نشده، تنها مستندات نمایش داده می‌شود. با انتخاب نمونهٔ سرور، تعداد و توان منابع تنظیم می‌شود و در صورت تغییر GPU، بار نمونه هم تغییر می‌کند. پس از تغییر تعداد منابع، فازها و کابل‌ها دوباره تخصیص می‌یابند. ظرفیت محاسباتی و ادامهٔ کار در بار کامل باید با دفترچهٔ شاسی، قطعات دقیق و تأیید مهندسی تطبیق داده شوند.

## ورود توان و فهرست قطعات

- برای ورود سریع، فیلد «حداکثر توان ورودی» را برحسب کیلووات ویرایش کنید. برای ثبت مقدار به وات یا کیلووات همراه با مرجع، «کاتالوگ یا LOM» و سپس «ورود از کاتالوگ» را انتخاب کنید. مقدار توان اکتیو ورودی کل سرور در بار کامل باید با مدل شاسی، ولتاژ، قطعات، خنک‌کاری، محدودیت توان و حالت افزونگی مطابقت داشته باشد. مقدار PDF را دستی وارد کنید. در نبود عدد قطعی از برآورد ابزار سازنده استفاده کنید.
- در بخش «ورود فایل یا LOM» الگوی مناسب را دریافت کنید. یک برگهٔ اکسل بدون فرمول یا فایل CSV، TSV یا JSON حداکثر ۲ مگابایت با ۵۰۰ ردیف داده قابل استفاده است. از اعداد بدون واحد و بدون جداکنندهٔ هزارگان استفاده کنید. پیش‌نمایش را قبل از اعمال بررسی کنید.
- در الگوی کاتالوگ، توان کل را فقط در یکی از دو ستون <bdi>max_ac_w</bdi> یا <bdi>max_ac_kw</bdi> وارد کنید. در الگوی قطعات، تعداد و توان DC هر واحد را ثبت کنید. جمع توان قطعات به‌جز منابع تغذیه بر بازده تقسیم می‌شود. این عدد برآورد است. هر بار بازده یا قطعات را تغییر دهید، برآورد را دوباره اعمال کنید.
- فهرستی که فقط شامل منابع تغذیه است، ظرفیت آن‌ها را تغییر می‌دهد و حداکثر مصرف قبلی را حفظ می‌کند. با تغییر تعداد منابع، تخصیص فاز و کابل از نو ساخته می‌شود. محدودهٔ مدل از ۲ تا ۱۲ منبع یکسان با یک ورودی برای هر منبع است.
- با فعال بودن «حفظ بار کامل پس از قطع»، کل توان انتخابی باید در هر دو حالت قطع مسیر تأمین شود. کاهش هدف تنها در صورت تأیید عملی محدودسازی توان معتبر است. در این مدل بار بین منابع فعال به‌طور مساوی تقسیم می‌شود. جریان هجومی، رفتار گذرا، افت توان، حفاظت، استقلال مسیرها، کابل‌کشی و خنک‌کاری باید پیش از نصب با سازنده و مهندس برق بررسی شوند.

فایل‌ها داخل مرورگر پردازش می‌شوند. سناریوهای ذخیره‌شده در همان مرورگر و همان میزبان باقی می‌مانند. از دادهٔ نمونه استفاده کنید. این ابزار به زیرساخت عملیاتی متصل نمی‌شود.

</div>
