# kp-relay

A small relay for GET requests from the owner's home IP. KupujemProdajem blocks all Cloudflare Worker traffic with a 403, so the proxy always uses the relay for it. Vinted uses the relay only as a fallback: the proxy retries one time through the relay when Vinted answers a Worker request with 429. The container name stays `kp-relay`.

The browser never talks to the relay. The browser talks to the proxy (`apps/proxy`). The proxy talks to the relay through a Cloudflare Tunnel.

## What it does

- It forwards only `GET` plus the path and query. Other methods get 405.
- The header `x-relay-host` picks the origin: `kp` (`https://www.kupujemprodajem.com`), `vintedhr`, `vintedsi` or `vintedat` (`https://www.vinted.hr`, `.si`, `.at`). No header means `kp`. An unknown value gets 400.
- For a Vinted host the path must start with `/catalog`. Other paths get 400.
- It needs the header `x-relay-secret`. The value must equal `RELAY_SECRET`. A wrong or missing value gets 401.
- It returns 400 for a path that starts with `/api/`, or has `..`, `//` or a backslash. It checks the path before and after percent-decoding.
- It sends a fixed browser User-Agent and fixed `accept` and `accept-language` headers.
- It returns only the status, the `content-type` and the body.
- It does not follow redirects. A redirect to a host other than the selected origin returns 502.
- It allows 30 upstream requests per 10 seconds in total. More requests get 429. One limit covers all hosts. This protects the home IP.

## What it does not do

- It does not forward cookies, IP headers or any other client header.
- It does not write request logs. It writes one line at start.
- It does not store anything.

## Environment

- `RELAY_SECRET`: required. The relay does not start without it.
- `PORT`: optional. Default `8788`.

## Run

```sh
RELAY_SECRET="$(openssl rand -hex 32)" bun run start
bun test
```

## Docker

```sh
docker build -t kp-relay apps/kp-relay
docker network create trgo-kp
docker run -d --name kp-relay --network trgo-kp --network-alias kp-relay --restart unless-stopped -e RELAY_SECRET kp-relay
docker run -d --name kp-tunnel --network trgo-kp --restart unless-stopped -e TUNNEL_TOKEN cloudflare/cloudflared:2025.10.0 tunnel run
```

The relay publishes no port. The `cloudflared` container finds it by the network alias `kp-relay`. Give the tunnel no public hostname. A Workers VPC service (`trgo-kp-relay`, type `http`, port 8788, host `kp-relay`) points at the relay through the tunnel, and the proxy binds it as `KP_RELAY`. The host name must resolve from the `cloudflared` container. Set the same secret on the proxy Worker as `KP_RELAY_SECRET`.
