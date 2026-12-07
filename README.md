# Encaja

Elige canciones de tus playlists de Spotify (o Me gusta), recibe sugerencias de a qué playlist ya creada encajan mejor, y añádelas con un clic.

## Cómo usarla

1. Entra en **modo demo** (datos de ejemplo) o conecta tu cuenta de Spotify.
2. En el panel izquierdo elige la fuente (Me gusta, aleatorio, u otra playlist) y marca canciones.
3. En el centro revisa la selección y pulsa **Sugerir playlists**.
4. A la derecha verás, por canción, las playlists candidatas. **Añadir** escribe el cambio en Spotify (en demo solo simula).

## Desarrollo local

```bash
npm install
npm run dev -- --port 3417
```

Abre [http://localhost:3417](http://localhost:3417).

### Spotify (opcional)

Crea una app en el [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) y define:

- `SPOTIFY_CLIENT_ID`
- `SPOTIFY_CLIENT_SECRET`
- `SPOTIFY_REDIRECT_URI` (por ejemplo `http://localhost:3417/api/auth/callback`)

Añade esa misma Redirect URI en el dashboard de Spotify.

Sin estas variables la app arranca igual en **modo demo**.

## Stack

Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui.
