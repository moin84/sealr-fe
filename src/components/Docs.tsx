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
              <li>Create or edit the root <code>.env</code>. Set <code>POSTGRES_PASSWORD</code> and <code>SUPER_USER_CODE</code> to different random values. Keep them private. For a fresh database, set <code>AUTO_MIGRATE=true</code>.</li>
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
              <li>Open a project and choose <b>Members → Invite admin</b> or <b>Invite person</b>. Enter the recipient’s email.</li>
              <li>Super admins invite project admins. Project admins invite members and can grant Update, Add and Delete. View is always enabled.</li>
              <li>Choose <b>Create invitation</b>, then <b>Copy link</b>. The recipient appears as Invited in Members. While the app stays open, you can also copy the link from that row. Use <b>Renew link</b> to replace a link you no longer have. Send the link privately. Sealr does not send email. Each link works once and expires after seven days by default.</li>
            </ol>
          </details>
          <details>
            <summary>4. Join a project</summary>
            <p>Sign out before opening the link. Check that the invitation code is filled in. Enter your name and the invited email. Choose a password for a new account or use your current password if you already have one.</p>
            <p>Choose <b>Create account</b>, then sign in. If the link expired, ask the sender for a new one and use the latest link.</p>
          </details>
          <details>
            <summary>5. Work with projects</summary>
            <p>Search by name or slug, or filter by Active, Draft, Archived or Inactive. Super admins see every project. Other users see their memberships. If a project is missing, clear the filters and confirm your invitation email.</p>
            <p>Open <b>Overview</b> for dates and status or <b>Members</b> for roles and permissions. Super admins can use <b>Edit project → Save changes</b>. Renaming changes the slug. To sign out, open your account menu.</p>
          </details>
          <details>
            <summary>Public deployment and updates</summary>
            <p>Keep database and API ports private. In <code>sealr-backend/.env</code>, set database credentials, the initial admin code for a fresh install, <code>APP_ENV=production</code>, <code>COOKIE_SECURE=true</code> and <code>AUTO_MIGRATE=false</code>. Set <code>FRONTEND_URL</code> and <code>ALLOWED_ORIGINS</code> to the same public HTTPS origin.</p>
            <pre>{'cd sealr-backend\n./scripts/deploy.sh\ncd ../sealr-frontend\nnpm ci\nnpm run build'}</pre>
            <p>Serve <code>dist/</code> over HTTPS. Proxy <code>/api/</code> to the API with the path intact. Fall back to <code>index.html</code> for app routes. Verify that refreshing <code>/join</code> works and test sign-in.</p>
            <p>Back up PostgreSQL before upgrades. Repeat the deployment and publish the new build. The script applies pending migrations and waits for readiness. For a local stack, <code>docker compose down</code> preserves the database volume.</p>
          </details>
        </div>
      </dialog>
    </>
  )
}
