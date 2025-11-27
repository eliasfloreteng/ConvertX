import { Elysia } from "elysia";
import { BaseHtml } from "../components/base";
import { Header } from "../components/header";
import { ACCOUNT_REGISTRATION, ALLOW_UNAUTHENTICATED, HIDE_HISTORY, WEBROOT } from "../helpers/env";
import { userService } from "./user";

export const apiKeys = new Elysia().use(userService).get(
  "/api-keys",
  async ({ redirect, user }) => {
    if (!user) {
      return redirect(`${WEBROOT}/login`, 302);
    }

    return (
      <BaseHtml webroot={WEBROOT} title="ConvertX | API Keys">
        <>
          <Header
            webroot={WEBROOT}
            accountRegistration={ACCOUNT_REGISTRATION}
            allowUnauthenticated={ALLOW_UNAUTHENTICATED}
            hideHistory={HIDE_HISTORY}
            loggedIn
          />
          <main
            class={`
              w-full flex-1 px-2
              sm:px-4
            `}
          >
            <article class="article">
              <h1 class="mb-4 text-xl">API Keys</h1>
              <p class="mb-4 text-neutral-400">
                Manage your API keys to access ConvertX programmatically. Keep your keys secure and
                never share them publicly.
              </p>

              <div class="mb-6">
                <button
                  onclick="showCreateKeyModal()"
                  class="btn-primary"
                  type="button"
                >
                  Generate New API Key
                </button>
              </div>

              <div id="apiKeysList" class="space-y-4">
                <p class="text-neutral-500">Loading...</p>
              </div>
            </article>
          </main>

          <div
            id="createKeyModal"
            class="fixed inset-0 z-50 hidden items-center justify-center bg-black/50"
          >
            <div class="mx-4 w-full max-w-md rounded-lg bg-neutral-900 p-6">
              <h2 class="mb-4 text-xl">Create New API Key</h2>
              <form id="createKeyForm" class="space-y-4">
                <div>
                  <label class="mb-2 block text-sm text-neutral-300">Key Name</label>
                  <input
                    type="text"
                    name="name"
                    required
                    class="w-full rounded-sm bg-neutral-800 p-3"
                    placeholder="e.g., My Application"
                  />
                </div>
                <div class="flex gap-2">
                  <button type="submit" class="flex-1 btn-primary">
                    Create
                  </button>
                  <button type="button" onclick="hideCreateKeyModal()" class="flex-1 btn-secondary">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>

          <div
            id="showKeyModal"
            class="fixed inset-0 z-50 hidden items-center justify-center bg-black/50"
          >
            <div class="mx-4 w-full max-w-md rounded-lg bg-neutral-900 p-6">
              <h2 class="mb-4 text-xl">Your New API Key</h2>
              <p class="mb-4 text-sm text-yellow-500">
                Make sure to copy your API key now. You won't be able to see it again!
              </p>
              <div class="mb-4 rounded-sm bg-neutral-800 p-3 font-mono text-sm break-all">
                <span id="newApiKey"></span>
              </div>
              <div class="flex gap-2">
                <button
                  type="button"
                  onclick="copyApiKey()"
                  class="flex-1 btn-primary"
                >
                  Copy to Clipboard
                </button>
                <button
                  type="button"
                  onclick="hideShowKeyModal()"
                  class="flex-1 btn-secondary"
                >
                  Close
                </button>
              </div>
            </div>
          </div>

          <script>
            {`
              let currentApiKey = '';

              async function loadApiKeys() {
                try {
                  const response = await fetch('${WEBROOT}/api/v1/auth/apikeys');
                  const data = await response.json();

                  const container = document.getElementById('apiKeysList');

                  if (data.apiKeys && data.apiKeys.length > 0) {
                    container.innerHTML = data.apiKeys.map(key => \`
                      <div class="rounded-sm bg-neutral-800 p-4">
                        <div class="flex items-center justify-between">
                          <div class="flex-1">
                            <div class="font-semibold">\${key.name}</div>
                            <div class="mt-1 text-sm text-neutral-400">
                              Key: \${key.prefix}... • Created: \${new Date(key.createdAt).toLocaleDateString()}
                              \${key.lastUsedAt ? \` • Last used: \${new Date(key.lastUsedAt).toLocaleDateString()}\` : ''}
                            </div>
                          </div>
                          <button
                            onclick="deleteApiKey(\${key.id}, '\${key.name}')"
                            class="ml-4 rounded-sm bg-red-600 px-3 py-2 text-sm hover:bg-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    \`).join('');
                  } else {
                    container.innerHTML = '<p class="text-neutral-500">No API keys yet. Create one to get started.</p>';
                  }
                } catch (error) {
                  console.error('Failed to load API keys:', error);
                  document.getElementById('apiKeysList').innerHTML = '<p class="text-red-500">Failed to load API keys.</p>';
                }
              }

              function showCreateKeyModal() {
                document.getElementById('createKeyModal').classList.remove('hidden');
                document.getElementById('createKeyModal').classList.add('flex');
              }

              function hideCreateKeyModal() {
                document.getElementById('createKeyModal').classList.add('hidden');
                document.getElementById('createKeyModal').classList.remove('flex');
                document.getElementById('createKeyForm').reset();
              }

              function showShowKeyModal(apiKey) {
                currentApiKey = apiKey;
                document.getElementById('newApiKey').textContent = apiKey;
                document.getElementById('showKeyModal').classList.remove('hidden');
                document.getElementById('showKeyModal').classList.add('flex');
              }

              function hideShowKeyModal() {
                document.getElementById('showKeyModal').classList.add('hidden');
                document.getElementById('showKeyModal').classList.remove('flex');
                currentApiKey = '';
                loadApiKeys();
              }

              function copyApiKey() {
                navigator.clipboard.writeText(currentApiKey);
                alert('API key copied to clipboard!');
              }

              async function deleteApiKey(keyId, keyName) {
                if (!confirm(\`Are you sure you want to delete the API key "\${keyName}"? This action cannot be undone.\`)) {
                  return;
                }

                try {
                  const response = await fetch(\`${WEBROOT}/api/v1/auth/apikeys/\${keyId}\`, {
                    method: 'DELETE',
                  });

                  if (response.ok) {
                    loadApiKeys();
                  } else {
                    alert('Failed to delete API key.');
                  }
                } catch (error) {
                  console.error('Failed to delete API key:', error);
                  alert('Failed to delete API key.');
                }
              }

              document.getElementById('createKeyForm').addEventListener('submit', async (e) => {
                e.preventDefault();
                const formData = new FormData(e.target);
                const name = formData.get('name');

                try {
                  const response = await fetch('${WEBROOT}/api/v1/auth/apikey', {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ name }),
                  });

                  const data = await response.json();

                  if (response.ok && data.apiKey) {
                    hideCreateKeyModal();
                    showShowKeyModal(data.apiKey);
                  } else {
                    alert('Failed to create API key.');
                  }
                } catch (error) {
                  console.error('Failed to create API key:', error);
                  alert('Failed to create API key.');
                }
              });

              loadApiKeys();
            `}
          </script>
        </>
      </BaseHtml>
    );
  },
  {
    auth: true,
  },
);
