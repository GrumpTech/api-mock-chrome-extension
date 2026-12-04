# API Mock

API Mock is a Chrome extension for intercepting HTTP requests and responding to them directly from the side panel.

It can pause requests, let you inspect them, send a custom mock response, or release them unchanged. You can also import a OpenAPI JSON or YAML document to prefill matching mock responses.

## Features

- Pause and hold requests made in the current tab
- Send custom status codes, headers, and response bodies
- Release requests without replacing their response
- Import an OpenAPI document and base path
- Generate an example response for a matching operation

## Installation

1. Install dependencies:

   ```bash
   npm install
   ```

2. Build the extension:

   ```bash
   npm run build
   ```

3. Open `chrome://extensions` in Chrome.
4. Enable **Developer mode**.
5. Click **Load unpacked**.
6. Select the `dist` directory.

## Usage

1. Open the API Mock side panel.
2. Enable **Pause requests**.
3. Trigger a request in the current tab.
4. Select the intercepted request in the side panel.
5. Edit the status code, headers, or body, then click **Send mock response**.

Use **Release request** to allow the original request to continue, or disable request pausing to release all held requests.

### OpenAPI imports

Click **Import OpenAPI**, enter the API base path, and select a JSON or YAML OpenAPI document.

The extension keeps one import at a time. When you import another document, it replaces the current one. You can remove the import with the remove button beside the imported filename.

## Development

The source files are in `src/`, and static extension assets are in `public/`. The build script bundles both entry points and copies the public assets into `dist/`.

```bash
npm run build
```

After rebuilding, reload the unpacked extension in `chrome://extensions` to apply changes.
