# Tailscale for on-track (private phone access)

## What it is
A private network between my devices. The app is not on the public internet (unlike ngrok): only devices logged in to my tailnet can open the link.

## My link (real names are not in the repo)
`https://<laptop-name>.<tailnet>.ts.net`
- `<laptop-name>` = the laptop's name in Tailscale, `<tailnet>` = my tailnet name (both are in `tailscale status` / the admin console). The link is the same on all my devices.
- It breaks only if I rename the laptop or the tailnet, or run `tailscale serve reset`.
- Needs HTTPS (the screen wake lock does not work on plain `http://`). `tailscale serve` gives this.

## What must be running for the link to work
1. Laptop is on, `tailscaled` is running (`systemctl is-active tailscaled`).
2. `docker compose up db -d` (DB)
3. `cd server && npm run dev` (port 3001)
4. `cd client && npm run dev` (port 5173)

## One-time setup (done 2026-12-21)
- `sudo tailscale up` — log in (same account on laptop and phone).
- Enable "Serve" + HTTPS certificates in the Tailscale admin console.
- `sudo tailscale serve --bg http://[::1]:5173` — publish Vite inside the tailnet. It is saved, survives reboots.
- `client/vite.config.js`: `'.ts.net'` in `allowedHosts` (Vite rejects unknown host names).

## Why `[::1]` and not `127.0.0.1`
Vite listens on `localhost`, which here is IPv6 (`::1`). `127.0.0.1` is IPv4, so Tailscale returned **502 Bad Gateway**. Check: `curl http://[::1]:5173` works, `curl http://127.0.0.1:5173` does not.

## Useful commands
| What | Command |
|---|---|
| Devices in my tailnet | `tailscale status` |
| What is published | `tailscale serve status` |
| Stop publishing | `sudo tailscale serve reset` |
| Log out | `sudo tailscale logout` |

## Problems and fixes
| Symptom | Reason / fix |
|---|---|
| `tailscaled` fails, `tun` missing | Kernel was updated, reboot. Then `lsmod \| grep tun` (else `sudo modprobe tun`) |
| `tailscale serve` waits forever | Serve is not enabled on the tailnet: open the link it prints |
| `Access denied: serve config denied` | Use `sudo`, or once: `sudo tailscale set --operator=$USER` |
| 502 Bad Gateway | Vite is not running, or the address is wrong (use `[::1]`) |
| "Blocked request. This host is not allowed" | Add the host to `allowedHosts` in `vite.config.js` |
| Page does not open on the phone | Is the Tailscale app connected (VPN on)? Is the laptop awake? |

## Other people (husband, friends)
The link is private, so he cannot just open it. He needs Tailscale too:
1. **Share the laptop** (recommended): admin console → Machines → `<laptop-name>` → Share. He creates his own free Tailscale account, installs the app, accepts the invite, then opens the same link. He sees only this laptop.
2. Invite him as a user to my tailnet: simpler, but he joins my whole network.

Before he uses it: auth must be done (own `user_id` data), otherwise he sees my sessions and plans.

## Limits
- Laptop off or asleep = app not reachable.
- If installing Tailscale becomes too hard for friends, we need public access + login + invite code (auth step 6).
