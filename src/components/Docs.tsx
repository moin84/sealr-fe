import { useRef } from 'react'

export function Docs() {
  const dialog = useRef<HTMLDialogElement>(null)

  return (
    <>
      <button className="docs" type="button" onClick={() => dialog.current?.showModal()}>
        Docs
      </button>
      <dialog ref={dialog} className="guide" aria-labelledby="docs-title">
        <div className="guide-heading">
          <h2 id="docs-title">Sealr guide</h2>
          <form method="dialog"><button className="link-button">Close</button></form>
        </div>
        <div className="guide-body">
          <p>Setting up a workspace? Start with deployment. If you received a link, go to Join a project.</p>
          <details open>
            <summary>1. Deploy Sealr locally</summary>
            <ol>
              <li>Install Docker with Compose. Open a terminal in the Sealr folder that contains both the frontend and backend.</li>
              <li>Create or edit the root <code>.env</code>. Set <code>POSTGRES_PASSWORD</code> and <code>SUPER_USER_CODE</code> to different random values. Keep them private. For a fresh database, set <code>AUTO_MIGRATE=true</code>. To enable backend secret storage, generate <code>SECRET_ENCRYPTION_KEY</code> with <code>openssl rand -base64 32</code> and keep a protected backup.</li>
              <li>Start PostgreSQL, the API and the web app. Check that all three services are healthy.</li>
            </ol>
            <pre>{'docker compose up -d --build\ndocker compose ps\ncurl -fsS http://localhost:8080/readyz'}</pre>
            <p>When the API returns HTTP 200, open <code>http://localhost:5173/join</code>. Use the public deployment steps below before sharing Sealr outside your machine.</p>
          </details>
          <details>
            <summary>2. Create the first admin and project</summary>
            <ol>
              <li>Choose <b>Join Sealr</b> on the sign-in page. Enter the one-time <code>SUPER_USER_CODE</code> in <b>Invitation code</b>, then your name, email and password.</li>
              <li>Choose <b>Create account</b>, then sign in. Remove the used code from the deployment configuration and recreate the API service.</li>
              <li>In <b>Projects</b>, choose <b>Create project</b>, enter a name, add an optional description and choose a status. Active is the default. Submit to generate a unique slug.</li>
            </ol>
          </details>
          <details>
            <summary>3. Invite your team</summary>
            <ol>
              <li>Open the workspace <b>Members</b> view beside <b>Projects</b> and choose <b>Invite to Sealr</b>, enter the recipient’s email, and choose <b>Create invitation → Copy link</b>. Share it privately. The link works for one signup and expires after seven days by default.</li>
              <li>Select one or more members and choose <b>Assign projects</b>. Pick the projects, a project role, and any extra permissions, then submit. Members always have View and can be given Update, Add, and Delete.</li>
              <li>Open each project the person needs and choose <b>Members → Invite member</b>. Project admins can invite regular members using an active or invited workspace email. Super admins use this dialog to appoint project admins. For a new workspace email, ask a super admin to issue the workspace invitation first. Super admins cannot be assigned to projects; in the workspace <b>Members</b> list their row stays pinned first, cannot be sorted or selected, and is excluded from <b>Assign projects</b>. Search/filter the list; it is paginated 20 per page.</li>
            </ol>
          </details>
          <details>
            <summary>4. Join Sealr</summary>
            <p>Sign out before opening the link. The invitation fills in the code and email as read-only fields. Enter your name and choose a password for your new account.</p>
            <p>Choose <b>Create account</b>, then sign in to see your assigned projects. If the link expired, ask the sender for a new one.</p>
          </details>
          <details>
            <summary>5. Work with projects</summary>
            <p>Search by name or slug, filter by status, or use the sort dropdown to order projects by name or creation date. Super admins see every project. Other users see their memberships. If a project is missing, clear the filters and confirm your invitation email.</p>
            <p>Open <b>Overview</b> for dates and status or <b>Members</b> for roles and permissions. Search members by name or email and filter by role and status; use the <b>Name</b> column to sort, and paginate long lists. Super admins can use <b>Edit project → Save changes</b>. Renaming changes the slug. To sign out, open your account menu.</p>
          </details>
          <details>
            <summary>Project environments and secrets</summary>
            <p>Open a project’s <b>Secrets</b> tab and choose an environment. Filter by key, sort by key or creation date, and select <b>Reveal value</b> to view one secret.</p>
            <p>Project admins can create or rename environments and use <b>Manage access</b> to grant access to joined members. Members need both project and environment Add permissions to add, edit, or delete secrets.</p>
            <p>Choose <b>History</b> beside a secret or in the environment header. Environment history includes deleted secrets. Each change shows the author, time, and before and after keys. Project admins can choose <b>Reveal values</b> to compare historical values.</p>
          </details>
          <details>
            <summary>Manage secrets from the command line</summary>
            <p>Run <code>make build-cli</code> in <code>sealr-backend</code> to build <code>bin/sealr</code>. Sign in with a project member account and use your workspace’s HTTPS URL for a hosted deployment.</p>
            <pre>{'./bin/sealr login --url http://localhost:8080 --email member@example.com\n./bin/sealr device-keygen --out ~/sealr.identity\n./bin/sealr device-enroll --project my-app --identity ~/sealr.identity\n./bin/sealr pull --project my-app --env development --identity ~/sealr.identity --project-fingerprint VERIFIED_PROJECT_FINGERPRINT --out .env'}</pre>
            <p>New protected environments use managed device access. Give your admin the device ID and fingerprint printed by enrollment. The admin confirms your fingerprint, grants environment access here, and uses <code>approve-device</code> in the trusted CLI. Get the project's fingerprint directly from your admin. The CLI then retrieves the encrypted key package automatically and verifies device signatures.</p>
            <p>Existing server-encrypted environments require <code>--server-encryption</code> in the CLI. Workspace super admins have no secret access. Both <code>.env</code> and JSON exports contain plaintext. Keep them private and out of version control.</p>
          </details>
          <details>
            <summary>Passwords and sign-out</summary>
            <p>Choose <b>Forgot password?</b> at sign-in and enter your email, invitation code and new password. Your original workspace invitation works for one reset before it expires. If it has expired or you used the bootstrap code, ask the deployment operator for a recovery code.</p>
            <p>Open your account menu and choose <b>Update password</b> to change it with your current password, or choose <b>Sign out</b> to end this session.</p>
          </details>
          <details>
            <summary>Public deployment and updates</summary>
            <p>Keep database and API ports private. In <code>sealr-backend/.env</code>, set database credentials, the initial admin code for a fresh install, <code>APP_ENV=production</code>, <code>COOKIE_SECURE=true</code> and <code>AUTO_MIGRATE=false</code>. Set <code>FRONTEND_URL</code> and <code>ALLOWED_ORIGINS</code> to the same public HTTPS origin. For secret storage, use a deployment secret manager or point <code>SECRET_ENCRYPTION_KEY_FILE</code> to a mounted key file.</p>
            <pre>{'cd sealr-backend\n./scripts/deploy.sh\ncd ../sealr-frontend\nnpm ci\nnpm run build'}</pre>
            <p>Serve <code>dist/</code> over HTTPS. Proxy <code>/api/</code> to the API with the path intact. Fall back to <code>index.html</code> for app routes. Verify that refreshing <code>/join</code> works and test sign-in.</p>
            <p>Back up PostgreSQL before upgrades. Repeat the deployment and publish the new build. The script applies pending migrations and waits for readiness. For a local stack, <code>docker compose down</code> preserves the database volume.</p>
          </details>
        </div>
      </dialog>
    </>
  )
}
