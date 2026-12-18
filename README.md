# brooks-cad

CAD- en 3D-printtools van Brooks Motors: 3MF-instellingen, Bambu Studio, filamentadvies. Regels: `AGENTS.md`.

    npm ci
    npm run check:ci

## Mac-app (Brooks CAD, chat + werkplaats)

Eigen Electron-app met AI-chat. Gebruikt de Claude-login en de MCP-servers (Fusion, Bambu) die al op de Mac staan; geen sleutel in de repo.
Printen start de app nooit (`src/app/policy.mjs`): jij drukt in Bambu Studio zelf op Print.

    npm ci
    npm run app        # starten
    npm run app:dist   # .dmg in dist/ (daarna naar Programma's slepen)

Eerste keer: log in met `claude` in Terminal als dat nog niet is gedaan.
