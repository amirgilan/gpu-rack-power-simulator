"""RackVolt 3.2.0 self-hosted edition. Single-account WSGI app with private static assets."""
from __future__ import annotations

import argparse
from collections import deque
import getpass
import hashlib
import hmac
import json
import os
from pathlib import Path
import secrets
from socketserver import ThreadingMixIn
from threading import Lock
import time
from urllib.parse import parse_qs, urlsplit
from wsgiref.simple_server import WSGIRequestHandler, WSGIServer, make_server

BASE = Path(__file__).resolve().parent
ROOT = BASE / 'dist'
ACCOUNT = BASE / 'private' / 'account.json'
SESSION_SECONDS = 8 * 3600
MINUTES = 60
MIME = {'.mjs': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
        '.woff2': 'font/woff2', '.csv': 'text/csv', '.txt': 'text/plain'}
HEADERS = [('X-Content-Type-Options', 'nosniff'), ('X-Frame-Options', 'DENY'),
           ('Cache-Control', 'private, no-store'), ('Referrer-Policy', 'same-origin'),
           ('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data:; object-src 'none'; base-uri 'none'; font-src 'self'; "
            "connect-src 'none'; form-action 'self'; frame-ancestors 'none'")]


def derive(secret, salt):
    return hashlib.scrypt(secret.encode('utf-8'), salt=salt, n=2**15, r=8, p=3,
                          maxmem=64*1024**2, dklen=32)


def set_password(path, username, password):
    if not username or not password:
        raise ValueError('Username and password are required')
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    salt = secrets.token_bytes(16)
    item = dict(username=username, salt=salt.hex(), verifier=derive(password, salt).hex(),
                scheme='scrypt-32768-8-3')
    dest = path.with_name(secrets.token_hex(12)+'.tmp')
    with os.fdopen(os.open(dest, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), 'w') as f:
        json.dump(item, f)
    os.replace(dest, path)


def check_origin(origin):
    u = urlsplit(origin)
    if not u.hostname or u.path or u.query or u.fragment or u.username or u.password:
        raise ValueError('Supply a single external HTTPS origin without a path')
    if u.scheme != 'https' and not (u.scheme == 'http' and u.hostname in ('127.0.0.1', 'localhost')):
        raise ValueError('Use HTTPS for non-local access')
    return u.netloc, u.scheme == 'https'


class RackVolt:
    def __init__(self, origin, root=ROOT, account=ACCOUNT):
        self.origin = origin.rstrip('/')
        self.host, self.secure = check_origin(self.origin)
        cfg = json.loads(account.read_text('utf-8'))
        if cfg.get('scheme') != 'scrypt-32768-8-3':
            raise ValueError('Unexpected credential format')
        self.name = cfg['username'].encode('utf-8')
        self.salt = bytes.fromhex(cfg['salt'])
        self.digest = bytes.fromhex(cfg['verifier'])
        self.cookie = '__Host-rackvolt' if self.secure else 'rv_' + self.host.replace(':','_')
        self.sessions, self.failures = {}, deque()
        self.guard = Lock()
        self.index = (root/'index.html').read_text('utf-8').replace(
            "form-action 'none'", "form-action 'self'").replace('content="no-referrer"', 'content="same-origin"')
        self.login = (BASE/'login.html').read_text('utf-8')
        # Explicit packaged assets only. Never map the request path onto the filesystem.
        self.assets = {}
        for name in ['app.mjs','build.mjs','power.mjs','demand.mjs','diagram.mjs','hardware.mjs',
                     'icons.mjs','locale.mjs','import.mjs','manuals.mjs','workbook.mjs',
                     'mark.svg','style.css','fonts/arabic.woff2','fonts/inter.woff2',
                     'fonts/OFL.txt','examples/lom.csv','examples/psu.csv','examples/catalog.csv']:
            path = root/name
            if path.is_symlink() or not path.resolve().is_relative_to(root.resolve()):
                raise ValueError('Unexpected asset location')
            self.assets['/'+name] = (path.read_bytes(), MIME[path.suffix])

    def issue_cookie(self, token):
        seconds = SESSION_SECONDS if token else 0
        opts = f'; Path=/; HttpOnly; SameSite=Strict; Max-Age={seconds}'
        return ('Set-Cookie', self.cookie+'='+token+opts+('; Secure' if self.secure else ''))

    def __call__(self, env, start):
        path, method = env['PATH_INFO'], env['REQUEST_METHOD']
        def respond(status, data=b'', kind='text/plain', extra=()):
            if isinstance(data, str):
                data = data.encode('utf-8')
            headers = HEADERS + [('Content-Type', kind+('; charset=utf-8' if kind.startswith('text/') else '')),
                                 ('Content-Length', str(len(data)))] + list(extra)
            start(status, headers)
            return [b'' if method == 'HEAD' else data]

        if env.get('HTTP_HOST','').lower() != self.host.lower():
            return respond('400 Bad Request')
        if method not in ('GET','POST','HEAD'):
            return respond('405 Method Not Allowed')
        if len(env.get('QUERY_STRING','')) > 2048:
            return respond('400 Bad Request')
        params = parse_qs(env.get('QUERY_STRING',''))
        lang = 'fa' if params.get('lang')==['fa'] else 'en'
        docs = '&view=manuals' if params.get('view')==['manuals'] else ''
        redirect = '/?lang='+lang+docs
        def prompt(status='200 OK', msg='', headers=()):
            values = dict(LANG=lang, DIR='rtl' if lang=='fa' else 'ltr',
                          OTHER='en' if lang=='fa' else 'fa', MSG=msg, VIEW=docs.replace('&','&amp;'))
            text = self.login
            for k,v in values.items():
                text = text.replace('@@'+k+'@@',v)
            return respond(status, text, 'text/html', headers)

        cookies = env.get('HTTP_COOKIE','').split(';')
        token = next((item.strip().partition('=')[2] for item in cookies if item.strip().startswith(self.cookie+'=')), '')
        now = time.monotonic()
        with self.guard:
            self.sessions = {key: value for key,value in self.sessions.items() if value[0]>now}
            session = self.sessions.get(token)
        if method == 'POST':
            if env.get('HTTP_ORIGIN') != self.origin or path not in ('/login','/logout'):
                return respond('403 Forbidden')
            if env.get('CONTENT_TYPE','').partition(';')[0]!='application/x-www-form-urlencoded':
                return respond('415 Unsupported Media Type')
            try:
                length = int(env.get('CONTENT_LENGTH','0'))
                if not 0 < length <= 8192:
                    return respond('400 Bad Request')
                body = parse_qs(env['wsgi.input'].read(length).decode('utf-8'), max_num_fields=5)
                first = {k: values[0] for k,values in body.items() if len(values)==1}
            except (ValueError, UnicodeError):
                return respond('400 Bad Request')
            if path=='/logout':
                if not session or not hmac.compare_digest(first.get('csrf','').encode(),session[1].encode()):
                    return respond('403 Forbidden')
                with self.guard:
                    self.sessions.pop(token, None)
                return respond('303 See Other', extra=[('Location','/?lang='+lang),self.issue_cookie('')])
            # Single-account, process-wide rate limit. Serialize the expensive verifier.
            with self.guard:
                now = time.monotonic()
                while self.failures and now-self.failures[0]>=5*MINUTES:
                    self.failures.popleft()
                if len(self.failures)>=6:
                    return prompt('429 Too Many Requests',
                                  'بعد از پنج دقیقه دوباره تلاش کنید.' if lang=='fa' else 'Try again in five minutes.',
                                  [('Retry-After','300')])
                valid = hmac.compare_digest(derive(first.get('password',''),self.salt),self.digest)
                user = hmac.compare_digest(first.get('username','').encode(),self.name)
                if not valid or not user:
                    self.failures.append(now)
                    return prompt('401 Unauthorized','نام کاربری یا رمز عبور اشتباه است.' if lang=='fa' else 'Invalid username or password.')
                self.failures.clear()
                self.sessions.pop(token, None)
                while len(self.sessions)>=32:
                    self.sessions.pop(next(iter(self.sessions)))
                session_id = secrets.token_urlsafe(32)
                self.sessions[session_id] = (now+SESSION_SECONDS,secrets.token_urlsafe(32))
                return respond('303 See Other',extra=[('Location',redirect),self.issue_cookie(session_id)])
        if not session:
            if path in ('/','/index.html','/login'):
                return prompt()
            return respond('401 Unauthorized')
        if path in ('/','/index.html','/login'):
            form = ('<form action="/logout?lang='+lang+'" method="post" id="signOut">'
                    '<input type="hidden" name="csrf" value="'+session[1]+'">'
                    '<button type="submit" id="logoutButton">Sign out</button></form>')
            return respond('200 OK', self.index.replace('<!-- auth-slot -->',form),'text/html')
        if path in self.assets:
            payload, kind = self.assets[path]
            return respond('200 OK',payload,kind)
        return respond('404 Not Found')


class LocalServer(ThreadingMixIn,WSGIServer):
    daemon_threads = True
    def get_request(self):
        sock, address = super().get_request()
        sock.settimeout(12)
        return sock, address


class Quiet(WSGIRequestHandler):
    def log_message(self,*args):
        pass


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port',type=int,default=8765)
    parser.add_argument('--origin',help='Exact private HTTPS origin of the reverse proxy')
    parser.add_argument('--change-password',action='store_true')
    args=parser.parse_args()
    if args.change_password:
        password=getpass.getpass('New password (12+ characters) ')
        if not 12<=len(password)<=512 or password!=getpass.getpass('Repeat password '):
            parser.error('The password is too short or the entries differ')
        username = json.loads(ACCOUNT.read_text('utf-8'))['username'] if ACCOUNT.exists() else input('Username ').strip()
        set_password(ACCOUNT,username,password)
        print('Updated. Restart RackVolt to invalidate existing sessions.')
        return
    if not ACCOUNT.is_file():
        parser.error('No account configured. Run python3 serve.py --change-password')
    if not 1<=args.port<=65535:
        parser.error('Use a valid port')
    origin=args.origin or f'http://127.0.0.1:{args.port}'
    app=RackVolt(origin)
    with make_server('127.0.0.1',args.port,app,server_class=LocalServer,handler_class=Quiet) as httpd:
        print(f'RackVolt v3.2.0   {app.origin}/?lang=en   {app.origin}/?lang=fa',flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__=='__main__':
    main()
