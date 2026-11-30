# LingoLab backend deployment

The repository contains a static React/Vite website, not a running backend web
service. Its files cannot establish whether `lingolab.priv.utsc.utoronto.ca`
already has a web server installed or configured. Check that machine directly.

Expected request flow:

```text
Browser -> https://lingolab.utsc.utoronto.ca
        -> existing Systems reverse proxy
        -> backend web server -> built website files
```

## Confirm with Systems

Confirm the backend operating system, upstream protocol and port, the forwarded
Host header, and that requests to `/` reach the backend unchanged. The supplied
Nginx configuration assumes HTTP port 80 with TLS terminated at the existing
proxy. If the upstream requires HTTPS, Systems must configure a backend TLS
listener and certificate instead. Permit the proxy to reach the backend listener
through the backend firewall; use Systems' actual proxy addresses.

## Check the backend before changing it

On a Linux backend using systemd, run:

```bash
sudo ss -ltnp
sudo systemctl status nginx apache2 httpd --no-pager
curl -I --max-time 10 http://127.0.0.1/ -H 'Host: lingolab.utsc.utoronto.ca'
```

Some service names may not exist. A listener and HTTP response indicate a web
service is running; check its configuration and returned content to establish
whether it serves LingoLab. Do not replace an existing service or virtual host
without reviewing it. The checks above assume port 80; use the agreed port.

## Build the website

For the existing server at `/var/www/lingolab`, run this from a Mac terminal
at the repository root:

```bash
bash deploy/upload-lingolab.sh
```

The script builds for the UTSC hostname, uploads over SSH as `jeongyu6`, checks
all uploaded files, backs up the live directory, and installs and verifies
assets before switching the homepage. It keeps older assets for open browser
tabs. SSH may prompt for your password in the terminal. The server account
needs permission to use `sudo`; no Nginx restart is required. An optional first
argument overrides the SSH destination. The script targets the confirmed
Nginx document root `/var/www/lingolab`.

From the repository root on a build machine with a Node version supported by
the installed Vite release:

```bash
cd my-app
npm ci
npm run build:lingolab
```

Deploy the **contents** of `my-app/dist/`, including `assets/`, to
`/var/www/lingolab/` on the backend using your approved transfer method. Ensure
the Nginx worker can read the files and traverse the directories. Do not deploy
the source directory as the document root.

`build:lingolab` sets asset URLs to `/` for the dedicated hostname. The original
`npm run build` retains the existing GitHub Pages subfolder configuration.
Node is needed for building; the backend only needs a static web server.
Vite's development and preview servers are not production services.

## Configure the backend web service

If no suitable web server exists, have the server administrator install Nginx
using the backend OS package manager. Review `nginx-lingolab.conf`, adjust its
port and document root if required, then install it in an included Nginx HTTP
configuration directory, commonly `/etc/nginx/conf.d/lingolab.conf`.

After the files and configuration are installed, on a systemd-based backend:

```bash
sudo nginx -t
sudo systemctl enable --now nginx
sudo systemctl reload nginx
```

Only enable/reload after the configuration test succeeds. This configuration
serves the existing app's root page and static assets; the app switches pages
in React state and currently does not require URL routing fallbacks.

## Verify both sides of the proxy

On the backend:

```bash
curl -I --max-time 10 http://127.0.0.1/ -H 'Host: lingolab.utsc.utoronto.ca'
```

From the proxy host or another machine allowed onto the private network:

```bash
curl -I --max-time 10 http://lingolab.priv.utsc.utoronto.ca/ -H 'Host: lingolab.utsc.utoronto.ca'
```

From a client that can access the public hostname:

```bash
curl -I --max-time 10 https://lingolab.utsc.utoronto.ca/
```

Expect HTTP 200 for the homepage. Also request an actual `/assets/...` URL from
the deployed `index.html` and check that JavaScript, CSS, images, and audio load
in the browser. A missing asset should return 404. Test the IPA activities and
audio playback through the public hostname.

If localhost works but the private hostname does not, check listener binding,
DNS, and firewall rules. If the private endpoint works but the public URL
fails, ask Systems to check the proxy upstream settings and logs. A default
Nginx page means a service exists but the LingoLab virtual host or files may
not be selected.

## Reply to Systems

Before backend verification, an accurate reply is:

> The application is a static React/Vite website. I have prepared its production
> build command and a backend Nginx configuration, but have not yet verified a
> running web service on lingolab.priv.utsc.utoronto.ca. Could you confirm the
> upstream protocol/port and provide backend deployment access or have the
> server administrator install the built files and configuration?

After deployment, report the actual backend protocol/port and the results of
both the private and public HTTP checks. Do not claim deployment is complete
based on the local build alone.

References: [Vite static deployment](https://vite.dev/guide/static-deploy.html)
and [Nginx try_files](https://nginx.org/en/docs/http/ngx_http_core_module.html#try_files).
