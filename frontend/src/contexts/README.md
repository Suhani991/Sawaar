# contexts/

Global client state via Context API — `AuthContext`, `SocketContext`, `ThemeContext` — see `docs/ARCHITECTURE.md` § 11.2. Kept narrow on purpose: server state belongs in `services/` + hooks, not here.

First context (`AuthContext`) lands in Epic 1 (Authentication).
