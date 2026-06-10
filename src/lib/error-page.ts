export function renderErrorPage() {
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Erro ao abrir</title>
    <style>
      body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; background: #f8fafc; color: #0f172a; }
      main { max-width: 420px; padding: 24px; text-align: center; }
      h1 { margin: 0 0 8px; font-size: 24px; }
      p { margin: 0 0 20px; color: #475569; }
      a, button { display: inline-flex; align-items: center; justify-content: center; min-height: 40px; padding: 0 14px; border-radius: 8px; font: inherit; text-decoration: none; cursor: pointer; }
      button { border: 0; background: #0f172a; color: white; }
      a { margin-left: 8px; border: 1px solid #cbd5e1; color: #0f172a; }
    </style>
  </head>
  <body>
    <main>
      <h1>Não foi possível abrir o app</h1>
      <p>Tente recarregar a página.</p>
      <button onclick="location.reload()">Recarregar</button><a href="/">Início</a>
    </main>
  </body>
</html>`;
}