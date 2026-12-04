# AM Workbench

CAD Workbench takes a drawing, sketch, photo, or short description through confirm, model, plan, and print. Dimensions stay locked until you confirm them. Slice and G-code stay in the browser.

## Run

```bash
npm install
npm run dev
```

The dev server listens on port 8080.

Wingman calls xAI only when `XAI_API_KEY` is set on the server. Without it, the same screens use the offline notes. Auth is off in `.grok/app-env.json` (`VITE_AUTH_ENABLED=false`); the name in the corner is the workstation identity.
