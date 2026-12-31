# Running RackVolt

## Local launch

Follow the [quick start](../README.md#run-locally). The launcher binds to loopback, so the URL works from the computer running the program. To reach a remote loopback instance over SSH, forward a local port from your workstation:

```bash
ssh -N -L 127.0.0.1:8765:127.0.0.1:8765 user@private-server
```

Open http://127.0.0.1:8765/?lang=en while the tunnel is active. If you change the listening port, update the target port and URL as needed.

## Private HTTPS on Linux

Keep the application outside your static web root. Configure the exact external HTTPS origin without a path and proxy every application route to a single Gunicorn worker. Its session store is process-local, so multiple workers can make sessions inconsistent.

From the version directory, first provision an account with the quick-start command. Install Gunicorn in your selected Python environment, then adapt this example to your host:

```bash
export RACKVOLT_ORIGIN=https://rackvolt.example.internal
gunicorn --workers 1 --threads 4 --bind 127.0.0.1:8765 wsgi:application
```

See the included [Nginx root-path example](../RackVolt-3.2.0/nginx-location.conf.example). For an existing subpath deployment, preserve its application prefix handling for sign-in, sign-out and redirects. Use the matching Nginx location and keep the static files behind authentication. Confirm the v3.2.0 baseline supports your routing before replacing a running service.

The existing Linux deployment uses a `rackvolt` systemd service and an internal Unix socket to the Nginx container. On that host:

```bash
sudo systemctl status rackvolt --no-pager
sudo journalctl -u rackvolt -n 30 --no-pager
```

## Smoke test

1. Check the browser opens the sign-in form over the intended URL.
2. Before signing in, request `app.mjs` at the application URL and verify that the server returns HTTP 401.
3. Sign in and verify the simulator loads. Compare **Normal**, **Lose A** and **Lose B** using the illustrative rack layout.
4. Sign out and confirm a fresh request to the simulator returns the sign-in form.
5. On a shared reverse proxy, check the site's homepage and existing routes after changes.
