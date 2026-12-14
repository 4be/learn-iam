/* Core concepts (Part 3) and use cases (Part 4).
   Kept as data so pages stay consistent and easy to extend. */

window.CORE = [
  {
    t: 'AuthN vs AuthZ vs Session',
    sub: 'Three different things that are often mixed up',
    html: `
<ul>
  <li><strong>Authentication</strong> is a one-time event: the user proved who they are, with a given strength (<code>acr</code>/<code>amr</code>/auth level).</li>
  <li><strong>Session</strong> is the <em>memory</em> of that event: the IdP session cookie, the app session, the tokens.</li>
  <li><strong>Authorization</strong> is evaluated <em>on every request</em>, using the identity plus context.</li>
</ul>
<p>Failure codes: <code>401</code> means "I don't know who you are" (or the token is invalid or expired). <code>403</code> means "I know you, and the answer is no."</p>`,
    know: 'You can explain why a user who passed MFA at 08:00 may legitimately be denied at 14:00 for the same action.'
  },
  {
    t: 'OAuth 2.0 grant types',
    sub: 'Which flow for which client',
    html: `
<div class="table-wrap"><table>
<tr><th>Grant</th><th>Use for</th><th>Note</th></tr>
<tr><td>Authorization Code + PKCE</td><td>All user-facing apps: web, SPA, mobile</td><td>Default choice. PKCE stops code interception.</td></tr>
<tr><td>Client Credentials</td><td>Service ↔ service, partner B2B</td><td>No user. Scope and audience must be narrow.</td></tr>
<tr><td>Refresh Token</td><td>Renew access silently</td><td>Rotate on every use and detect reuse.</td></tr>
<tr><td>Device Code</td><td>TV, kiosk, CLI</td><td>User approves on a second device.</td></tr>
<tr><td>Token Exchange (RFC 8693)</td><td>Service acts on behalf of a user</td><td>Downscope and re-audience tokens.</td></tr>
<tr><td>CIBA</td><td>Decoupled approval (call centre, POS)</td><td>The user approves on their phone.</td></tr>
<tr><td><s>Implicit</s>, <s>Password (ROPC)</s></td><td>—</td><td>Deprecated. Leaks tokens and bypasses the IdP's MFA and risk checks.</td></tr>
</table></div>
<p><strong>Client types:</strong> <em>confidential</em> clients (server-side) can keep a secret. <em>Public</em> clients (SPA, mobile) cannot, which is why they need PKCE and never get a client secret.</p>`,
    know: 'A teammate proposes ROPC for the mobile app "because the login UI must be native". You can explain why that\'s wrong and offer native SDK/journey-based alternatives (e.g. ForgeRock SDK with embedded journeys, or DaVinci flows).'
  },
  {
    t: 'OIDC & token validation',
    sub: 'The checks every resource server must do',
    html: `
<p><strong>Validating a JWT access token or ID token:</strong></p>
<ol class="flow">
  <li><b>Parse header</b><span>Read <code>kid</code> and <code>alg</code>. Accept only an allow-list (e.g. RS256/ES256). Never <code>none</code>, never HS256 for a public key.</span></li>
  <li><b>Get the key</b><span>From the cached JWKS (<code>jwks_uri</code> from discovery). On an unknown <code>kid</code>, refetch once (key rotation).</span></li>
  <li><b>Verify signature</b><span>If it fails, return 401.</span></li>
  <li><b>Check claims</b><span><code>iss</code> = expected issuer, <code>aud</code> contains <em>me</em>, <code>exp</code>/<code>nbf</code> with small clock skew, plus <code>nonce</code> for ID tokens.</span></li>
  <li><b>Check permission</b><span><code>scope</code>/roles needed for this endpoint. Otherwise return 403.</span></li>
</ol>
<p><strong>Discovery:</strong> <code>/.well-known/openid-configuration</code> lists the endpoints, JWKS URI and supported algorithms. In PingAM the issuer is per realm, e.g. <code>https://idp/am/oauth2/realms/root/realms/customers</code>.</p>
<p><strong>JWT vs opaque:</strong> a JWT can be validated locally (fast, but can't be revoked before expiry). An opaque token must be <em>introspected</em> (<code>/introspect</code>): instantly revocable, but it adds a network call. Many banks use JWTs with short lifetimes, and introspection for high-risk APIs.</p>`,
    know: 'You can list what goes wrong if the API skips the aud check (token issued for app A replayed to API B).'
  },
  {
    t: 'SAML essentials',
    sub: 'Still everywhere in enterprise',
    html: `
<ul>
  <li><strong>SP-initiated:</strong> the user hits the app, gets an AuthnRequest, then the IdP, then a Response is POSTed back to the ACS URL. <strong>IdP-initiated:</strong> the user starts at the portal. It has no request to correlate, so it's weaker against injection.</li>
  <li>The <strong>Assertion</strong> contains Subject (NameID), Conditions (NotBefore/NotOnOrAfter, AudienceRestriction), AuthnStatement and Attributes.</li>
  <li><strong>Sign the assertion</strong> (or the response), verify against the metadata certificate, and check Audience, Recipient, InResponseTo and time.</li>
  <li><strong>Metadata</strong> is the trust contract: entityID, endpoints, certificates. Certificate rotation is a planned event; publish the new cert before switching.</li>
  <li>Known attacks: XML Signature Wrapping, assertion replay, and accepting unsigned assertions. Use a mature library and never parse SAML by hand.</li>
</ul>
<p>In PingFederate, a trusted app is an <strong>SP Connection</strong>. In PingAM it's a <strong>remote SP entity</strong> in a circle of trust.</p>`,
    know: 'A SAML app breaks every year on the same date. You know it\'s certificate expiry and how to rotate without downtime.'
  },
  {
    t: 'Token lifetimes, revocation & binding',
    sub: 'Bearer tokens are cash. Treat them like cash.',
    html: `
<ul>
  <li><strong>Bearer</strong> means whoever holds the token can use it. If it's stolen, it gets replayed.</li>
  <li><strong>Sender-constrained tokens</strong> bind the token to a key the client holds: <strong>mTLS</strong> (RFC 8705, certificate-bound) or <strong>DPoP</strong> (RFC 9449, a proof JWT per request). Required by FAPI 2.0 for financial APIs.</li>
  <li><strong>Refresh token rotation:</strong> each use issues a new RT. If an old RT is reused, revoke the whole family, because that signals theft.</li>
  <li><strong>Revocation:</strong> <code>/revoke</code> endpoint, plus deleting the user's grants on leaver or account takeover.</li>
  <li>Keep <strong>access tokens short</strong> (minutes). Shortening them is cheaper than building perfect revocation.</li>
</ul>`,
    know: 'You can explain what stops a stolen access token being used from an attacker\'s laptop, and the answer isn\'t "it expires eventually".'
  },
  {
    t: 'Journeys / orchestration',
    sub: 'The heart of ForgeRock & Ping',
    html: `
<ul>
  <li>A <strong>journey (tree)</strong> is a directed graph of <strong>nodes</strong>. Each node has <strong>outcomes</strong> wired to the next node, ending in <em>Success</em> or <em>Failure</em>.</li>
  <li><strong>Node types:</strong> collectors (Username, Password, Attribute, Choice), decisions (Data Store Decision, Scripted Decision, Auth Level Decision, Device Match), actions (Push Sender, OTP Sender, Create/Patch Object, Set Session Properties, Email Suspend), and utility nodes (Page Node, Inner Tree Evaluator, Retry Limit Decision).</li>
  <li><strong>Shared state</strong> carries data between nodes. <strong>Transient/secure state</strong> holds secrets.</li>
  <li><strong>Inner trees</strong> let you build reusable modules: an "MFA" sub-journey used by login, step-up and recovery.</li>
  <li><strong>Scripted Decision node</strong> runs JavaScript with HTTP client access. It's powerful but dangerous: keep scripts small, time-boxed and code-reviewed.</li>
  <li><strong>Ping:</strong> DaVinci flows (canvas of <em>connectors</em>, branching on results, invoked via flow policies), and PingFederate <strong>authentication policies</strong> (IdP adapters like HTML Form or PingID, with selectors such as CIDR, HTTP header or "Authentication API").</li>
  <li>Journeys are <strong>config-as-code</strong>: export them as JSON, version them in Git, and promote them dev → UAT → prod.</li>
</ul>`,
    know: 'You can sketch a login journey with adaptive MFA on a whiteboard, name the nodes, and say where each piece of data is stored.'
  },
  {
    t: 'Assurance & step-up',
    sub: 'Authentication strength on demand',
    html: `
<ul>
  <li><strong>Auth level</strong> (AM) is an integer on the session, raised by journeys or nodes (Modify Auth Level). Policies can require a minimum.</li>
  <li><strong>OIDC:</strong> the client requests <code>acr_values</code> (desired level) and/or <code>max_age</code> (re-authenticate if the last authentication is older than N seconds). The ID token returns <code>acr</code>, <code>amr</code> and <code>auth_time</code>.</li>
  <li><strong>APIs</strong> can respond with <code>WWW-Authenticate: Bearer error="insufficient_user_authentication", acr_values="…"</code> (RFC 9470). The client then runs step-up and retries.</li>
  <li><strong>AM policy advices:</strong> a denied decision can carry an <em>AuthLevel</em> or <em>AuthenticateToService</em> advice. The PEP redirects the user to the required journey and retries.</li>
  <li><strong>Transactional authorization</strong> (AM's <em>Transaction</em> environment condition) is a one-time authorization tied to a specific request, so the approval can't be reused for a different transfer.</li>
</ul>`,
    know: 'You can design how a 500M transfer forces a fresh, phishing-resistant authentication bound to that amount and beneficiary.'
  },
  {
    t: 'Authorization models & placement',
    sub: 'Who decides, with what data',
    html: `
<ul>
  <li><strong>Coarse-grained</strong> (gateway/IdP): is this client allowed to call this API with this scope? Is the user assigned to this app?</li>
  <li><strong>Fine-grained</strong> (service/PDP): may <em>this</em> user act on <em>this</em> account, for <em>this</em> amount, now?</li>
  <li><strong>Don't put everything in the token.</strong> Tokens get too big, permissions go stale until expiry, and internal structure leaks. Put identity and coarse entitlements in the token; look the rest up.</li>
  <li><strong>Policy as code:</strong> AM policy sets, PingAuthorize (attribute-based, with Trust Framework attributes), or OPA/Cedar. Test policies like code.</li>
  <li><strong>BOLA / IDOR:</strong> the #1 API risk. Always check object ownership. A valid scope is not enough.</li>
</ul>`,
    know: 'For "approve transfer", you can split the rules into token claims, PDP policy and domain logic, and justify each choice.'
  },
  {
    t: 'Directory & data stores (LDAP)',
    sub: 'Where identities physically live',
    html: `
<ul>
  <li><strong>DIT</strong> (Directory Information Tree): entries identified by a <strong>DN</strong>, e.g. <code>uid=adi,ou=people,dc=bank,dc=co,dc=id</code>.</li>
  <li><strong>Schema:</strong> object classes (<code>inetOrgPerson</code>) and attributes. Custom attributes need schema changes, so plan for them.</li>
  <li><strong>Operations:</strong> bind (authenticate), search (base DN + filter + scope), modify. Use indexes for every attribute you filter on, or searches go unindexed and slow.</li>
  <li><strong>PingDS roles in a ForgeRock stack:</strong> identity store (users), config store, <strong>CTS</strong> (sessions, OAuth tokens), and the IDM repository. Separate them in production.</li>
  <li><strong>Replication:</strong> multi-master, eventually consistent. Mind conflicts and the lag between sites.</li>
  <li><strong>Password storage:</strong> salted strong hash (PBKDF2/Bcrypt/Argon2 depending on version). Plus password policy: history, lockout, expiry.</li>
</ul>`,
    know: 'You can explain why a login works in DC-A but a just-reset password fails in DC-B for a few seconds.'
  },
  {
    t: 'Identity sync & reconciliation (IDM)',
    sub: 'How JML is automated',
    html: `
<ul>
  <li><strong>Managed objects</strong> are IDM's canonical model (user, role, organization, assignment).</li>
  <li><strong>Connectors (ICF)</strong> talk to systems: LDAP/AD, database table, CSV, ScriptedREST/SQL, SCIM, SaaS.</li>
  <li><strong>Mappings</strong> define source → target with property transforms, e.g. HR → managed user → AD account.</li>
  <li><strong>Reconciliation</strong> compares source and target and classifies each record into a <strong>situation</strong>: <code>CONFIRMED</code>, <code>FOUND</code>, <code>ABSENT</code>, <code>MISSING</code>, <code>SOURCE_MISSING</code>, <code>AMBIGUOUS</code>, <code>UNQUALIFIED</code>, and so on. Each situation maps to an <strong>action</strong>: <code>CREATE</code>, <code>UPDATE</code>, <code>LINK</code>, <code>DELETE</code>, <code>UNLINK</code>, <code>EXCEPTION</code>, <code>IGNORE</code>…</li>
  <li><strong>LiveSync</strong> picks up changes as they happen. <strong>Full recon</strong> is the safety net that catches drift.</li>
  <li><strong>Roles and assignments</strong> say what attributes or groups a role grants in each target. Removing the role removes the access (Mover).</li>
  <li><strong>Workflows</strong> (BPMN) handle approvals: access requests, maker-checker on admin roles.</li>
</ul>`,
    know: 'You can say what situation an orphan AD account (exists in AD, no HR record) lands in, and what action you\'d configure.'
  },
  {
    t: 'Federation trust & key management',
    sub: 'Keys are the trust',
    html: `
<ul>
  <li><strong>Signing keys</strong> (JWT, SAML) prove the token came from your IdP. <strong>Encryption keys</strong> protect content. Keep them separate.</li>
  <li><strong>Rotation:</strong> publish the new key in JWKS/metadata, wait out caches, switch signing, then remove the old key after the max token lifetime.</li>
  <li>Store keys in an HSM/KMS or secret store. AM supports <strong>secret stores</strong> with key aliases, so rotation doesn't need code changes.</li>
  <li><strong>Client authentication to the IdP:</strong> <code>client_secret_basic</code> &lt; <code>private_key_jwt</code> &lt; <code>tls_client_auth</code> (mTLS). Banks should prefer the last two.</li>
  <li><strong>Redirect URIs:</strong> exact match only. No wildcards and no open redirects.</li>
</ul>`,
    know: 'You can write the runbook for rotating the OIDC signing key with zero failed logins.'
  },
  {
    t: 'Machine identities & service-to-service',
    sub: 'Usually the largest and least-governed population',
    html: `
<ul>
  <li>Give <strong>one client per service</strong>, with narrow scopes and a specific <code>aud</code> per downstream API.</li>
  <li>Prefer <strong>private_key_jwt or mTLS</strong> over shared secrets. Rotate automatically.</li>
  <li><strong>On behalf of a user:</strong> use token exchange to get a downscoped token for the next hop. The <code>act</code> claim records the calling service; <code>sub</code> stays the user.</li>
  <li><strong>Confused deputy:</strong> a service with broad rights is tricked into acting for a caller who lacks them. Prevent it by propagating the user context and checking audience.</li>
  <li><strong>Inventory:</strong> every client and service account has an owner, a purpose and an expiry. Review them like human access.</li>
</ul>`,
    know: 'In A → B → C, you can say how C knows the customer, the calling service, and that the token wasn\'t minted for A.'
  },
  {
    t: 'Logout & session termination',
    sub: 'Harder than login',
    html: `
<ul>
  <li><strong>RP-initiated logout:</strong> the app sends the user to the IdP's <code>end_session_endpoint</code>, which kills the IdP session.</li>
  <li><strong>Front-channel logout:</strong> the IdP loads iframes for each app. Fragile because of third-party cookie blocking.</li>
  <li><strong>Back-channel logout:</strong> the IdP POSTs a signed logout token to each app server. Reliable, but apps must implement it.</li>
  <li><strong>Admin termination</strong> (leaver, account takeover): end IdP sessions, revoke OAuth grants/refresh tokens, disable the account, and alert apps.</li>
  <li><strong>BFF pattern:</strong> for SPAs, keep tokens on a backend, with only an HttpOnly session cookie in the browser. This makes logout and revocation manageable and protects against XSS token theft.</li>
</ul>`,
    know: 'You can list everything that must happen within 5 minutes of a confirmed customer account takeover.'
  },
  {
    t: 'Threats you must recognise',
    sub: 'What attackers actually do',
    html: `
<ul>
  <li><strong>Credential stuffing:</strong> reused passwords. Counter it with risk scoring, bot detection, rate limits and passkeys.</li>
  <li><strong>Phishing and AitM proxies:</strong> these steal the session cookie <em>after</em> MFA. Only phishing-resistant authentication (FIDO2, device-bound keys) defeats them.</li>
  <li><strong>MFA fatigue / push bombing:</strong> use number matching, rate limits and context shown in the push.</li>
  <li><strong>SIM swap:</strong> SMS OTP is weak for recovery and high-value actions.</li>
  <li><strong>Token theft:</strong> from localStorage via XSS, logs, or HAR files sent to support. Counter with sender-constrained tokens and short lifetimes.</li>
  <li><strong>Redirect URI abuse and open redirects</strong> can steal authorization codes.</li>
  <li><strong>JWT misuse:</strong> <code>alg:none</code>, RS/HS confusion, missing <code>aud</code>/<code>iss</code> checks.</li>
  <li><strong>Account recovery abuse:</strong> the weakest journey is the real security level of your system.</li>
  <li><strong>User enumeration:</strong> different error messages for "no user" vs "wrong password".</li>
</ul>`,
    know: 'You can explain why "we have OTP MFA" doesn\'t stop a modern phishing kit, and what does.'
  },
  {
    t: 'Audit, observability & resilience',
    sub: 'Running it in production',
    html: `
<ul>
  <li><strong>Audit topics</strong> (AM): access, activity, authentication, config. Ship them to the SIEM and correlate by <code>transactionId</code> / tracking id across AM, IG and IDM.</li>
  <li><strong>Log what auditors ask for:</strong> who, what, when, where (IP/device), how authenticated (acr), and the decision.</li>
  <li><strong>Watch:</strong> login success rate per journey, MFA drop-off, p95 latency, CTS/DS latency and replication delay, token endpoint errors, 401/403 spikes.</li>
  <li><strong>If the IdP is down,</strong> nobody logs in. Plan multi-site, cache JWKS, decide how long existing tokens stay valid, and have break-glass admin access.</li>
  <li><strong>Change management:</strong> journeys, policies and scripts are production code. Version them, review them, and promote them through environments.</li>
</ul>`,
    know: 'You can name the three metrics that would tell you, within 2 minutes, that a journey change broke login.'
  },
  {
    t: 'Regulation & governance (banking)',
    sub: 'Why auditors care',
    html: `
<ul>
  <li><strong>Least privilege and SoD</strong> are enforced and evidenced, not just designed.</li>
  <li><strong>Periodic access review</strong> (recertification), especially for privileged and core banking roles.</li>
  <li><strong>Privileged access:</strong> vaulting, JIT elevation, session recording, break-glass with monitoring.</li>
  <li><strong>Strong customer authentication</strong> for e-banking and payments, with transaction approval bound to amount and beneficiary.</li>
  <li><strong>Indonesia:</strong> OJK IT-risk regulations for commercial banks and Bank Indonesia's <strong>SNAP</strong> Open API standard (client credentials plus signature headers) shape these requirements. Your compliance team maps exact clauses to controls.</li>
  <li><strong>Data protection</strong> (UU PDP): minimise PII in tokens and logs, use consent where required, and retain data deliberately.</li>
</ul>`,
    know: 'For any IAM control, you can point to the evidence an auditor would ask for: a log, a report, or a config export.'
  }
];

/* ---------------- Use cases ----------------
   journey node types: collect | decide | action | end | fail
   outs: [label, kind] kind: y (good) | n (bad) | '' (neutral) */
window.USECASES = [
  {
    id: 'adaptive-login',
    tag: 'Customer',
    title: 'Mobile banking login with adaptive MFA',
    problem: 'Customers hate an OTP on every login, but account takeover is rising. You want no friction for a known device with low risk, and strong verification when something looks wrong.',
    journey: [
      ['collect', 'Page Node: Username + Password', 'One screen, rendered natively in the app through the ForgeRock/Ping SDK.', [['→ next', '']]],
      ['decide', 'Data Store Decision', 'Validates the credentials against PingDS / AD.', [['True', 'y'], ['False → Retry Limit → Account Lockout', 'n']]],
      ['collect', 'Device Profile Collector', 'Collects device metadata and location (with consent).', [['→ next', '']]],
      ['decide', 'Device Binding Verifier / Device Match', 'Is this a device the user already bound, holding a private key in the secure enclave?', [['Known', 'y'], ['Unknown', '']]],
      ['decide', 'Risk decision (Scripted node / PingOne Protect)', 'Scores IP reputation, impossible travel, bot signals and new-device status.', [['Low', 'y'], ['Medium', ''], ['High', 'n']]],
      ['action', 'Inner Tree: Strong MFA', 'Medium risk: push with number matching or device signature. High risk: deny and notify.', [['Success', 'y'], ['Failure', 'n']]],
      ['action', 'Set Session Properties + Modify Auth Level', 'Records the risk score, method (amr) and auth level for later policy checks.', [['→ next', '']]],
      ['end', 'Success', 'Session created, and OAuth code issued to the app.', []]
    ],
    forgerock: [
      'Build the journey in <strong>PingAM</strong> (or Advanced Identity Cloud). Use the <strong>ForgeRock SDK</strong> (Android/iOS) to render callbacks natively, with no web view.',
      '<strong>Device Binding</strong> / <strong>Device Signing Verifier</strong> nodes: the app holds a key pair, with biometric unlock. This becomes your phishing-resistant "have" factor.',
      'Risk: a <strong>Scripted Decision node</strong> calling your fraud engine, or the ForgeRock Intelligent Access/risk nodes. Return outcomes <code>low/medium/high</code>.',
      'The OAuth client is a <em>public</em> mobile client using Auth Code + PKCE, with refresh token rotation.'
    ],
    ping: [
      '<strong>PingOne DaVinci</strong> flow: PingOne connector (password) → <strong>PingOne Protect</strong> connector (risk level) → branch → <strong>PingOne MFA</strong> connector.',
      'Or <strong>PingFederate</strong>: an authentication policy tree with the HTML Form adapter, then a selector on risk, then the <strong>PingID</strong> adapter.',
      'Embed in the native app with the Ping SDKs (DaVinci client) or the PingFederate Authentication API.'
    ],
    okta: 'Okta equivalent: an authentication policy with risk and device-assurance conditions. Ping/ForgeRock give you full graph control and scripting.',
    pitfalls: [
      'Collect risk signals <em>before</em> revealing whether the user exists, to prevent enumeration.',
      'High-risk outcome: don\'t just deny. Alert the fraud team and the customer.',
      'Never let the app decide "skip MFA". The decision must come from the IdP.'
    ]
  },
  {
    id: 'step-up-transfer',
    tag: 'Customer',
    title: 'Step-up for a high-value transfer',
    problem: 'A logged-in customer wants to transfer IDR 500M to a new beneficiary. Login-time MFA isn\'t enough. The approval must be fresh, strong, and bound to <em>this</em> transaction.',
    journey: [
      ['action', 'POST /transfers (amount 500M)', 'The app calls the API with an access token whose <code>acr</code> = basic.', [['→ PEP', '']]],
      ['decide', 'PEP asks PDP', 'Policy: amount > 100M or new beneficiary requires auth level ≥ 3 and one-time transaction authorization.', [['Deny + advice', 'n']]],
      ['action', 'API returns step-up challenge', '<code>401 insufficient_user_authentication</code> (RFC 9470) or an AM advice. The client starts step-up.', [['→ IdP', '']]],
      ['collect', 'Step-up journey: show transaction details', 'Displays "Transfer IDR 500,000,000 to Budi (BCA ••1234)" on the authenticator or device.', [['→ next', '']]],
      ['decide', 'Device Signing Verifier / WebAuthn', 'The user signs a challenge that <em>includes</em> the amount and beneficiary hash (dynamic linking).', [['Signed', 'y'], ['Rejected', 'n']]],
      ['action', 'Issue one-time authorization', 'AM Transaction condition satisfied, or a new token with high <code>acr</code>, short <code>max_age</code> and transaction-bound claim.', [['→ retry', '']]],
      ['end', 'Transfer executed + audited', 'Audit links the transfer ID to the authentication event ID.', []]
    ],
    forgerock: [
      '<strong>AM policy set</strong> for the transfer API, with an <em>Authentication by Service / Auth Level</em> or <strong>Transaction</strong> environment condition. The decision returns an <em>advice</em>.',
      'PingGateway or a web agent (PEP) receives the advice and redirects to, or calls, the step-up journey.',
      'The step-up journey uses <strong>Device Signing Verifier</strong> (mobile) or <strong>WebAuthn Authentication</strong> node, with the transaction details passed via shared state.',
      'Transactional authorization is <em>one-time</em>: it can\'t be replayed for another request.'
    ],
    ping: [
      '<strong>PingAuthorize</strong> policy: if amount > limit then deny with a <em>step-up obligation</em>. The PEP is PingAccess or the API gateway.',
      'The client requests <code>acr_values</code>/<code>max_age=0</code> from <strong>PingFederate</strong>, and the policy tree triggers the PingID adapter for transaction approval.',
      'Or a DaVinci "transaction approval" flow called via a flow policy, using PingOne MFA with transaction context.'
    ],
    okta: 'Okta equivalent: re-authentication through app authentication policies and acr_values. True dynamic linking usually needs custom work.',
    pitfalls: [
      'An approval not bound to the amount and beneficiary can be reused by malware for a different transfer.',
      'SMS OTP with the amount in the text is weaker. SIM swap and phishing proxies defeat it.',
      'The API, not the frontend, must verify that the step-up happened (check claims or transaction id).'
    ]
  },
  {
    id: 'onboarding',
    tag: 'Customer',
    title: 'Digital onboarding with eKYC',
    problem: 'Open a bank account entirely online: verify the phone, verify identity against the national ID (NIK), check for duplicates, create credentials, and record consent.',
    journey: [
      ['collect', 'Page Node: phone number', 'Starts registration.', [['→ next', '']]],
      ['action', 'OTP Sender → OTP Collector Decision', 'Proves possession of the phone number.', [['True', 'y'], ['False', 'n']]],
      ['collect', 'Attribute Collector: NIK, name, DOB', 'Plus an ID-card photo and selfie, captured via the eKYC vendor SDK.', [['→ next', '']]],
      ['decide', 'Scripted Decision: eKYC check', 'Calls the eKYC provider (biometric + population data match).', [['Match', 'y'], ['No match', 'n'], ['Review', '']]],
      ['decide', 'Identify Existing User (by NIK hash)', 'Duplicate check. An existing customer is sent to the "login / link" path instead.', [['New', 'y'], ['Exists', '']]],
      ['action', 'Terms & Conditions Decision + consent', 'Stores accepted version and timestamp (UU PDP evidence).', [['Accepted', 'y']]],
      ['collect', 'Create Password / Device Binding', 'Sets credentials and binds the device as the first trusted device.', [['→ next', '']]],
      ['action', 'Create Object (managed user)', 'IDM creates the identity. A workflow or event triggers CIF creation in core banking.', [['Created', 'y']]],
      ['end', 'Success', 'User logged in, with status "pending account opening" until core banking confirms.', []]
    ],
    forgerock: [
      'AM journey using <strong>platform nodes</strong> (Attribute Collector, Create Object, Terms &amp; Conditions) backed by <strong>PingIDM</strong> managed objects.',
      'eKYC via a <strong>Scripted Decision</strong> node or a marketplace node. Keep the call time-boxed and idempotent.',
      'Store NIK hashed or encrypted, with an IDM schema and policy for PII attributes.',
      'IDM <strong>event hooks/workflows</strong> push the new identity to core banking (connector or REST).'
    ],
    ping: [
      '<strong>DaVinci</strong> registration flow: HTTP connector to the eKYC vendor, PingOne user creation, PingOne MFA device enrolment.',
      'Or PingFederate with a custom registration adapter, plus <strong>PingDirectory</strong> as the user store.',
      'PingOne Protect also scores registration risk (fake account detection).'
    ],
    okta: 'Okta Workforce isn\'t designed for this. Customer onboarding at bank scale is CIAM territory (Ping/ForgeRock, or Okta CIC/Auth0).',
    pitfalls: [
      'Registration endpoints attract bots. Add rate limits, bot detection and risk scoring.',
      'Half-finished registrations: define expiry and cleanup.',
      'Be careful with what\'s logged. eKYC payloads contain sensitive PII.'
    ]
  },
  {
    id: 'recovery',
    tag: 'Customer',
    title: 'Forgot password / account recovery',
    problem: 'Recovery is the real attack surface: fraudsters use SIM swap and social engineering to reset credentials and take over accounts.',
    journey: [
      ['collect', 'Page Node: username or phone', 'Always shows the same response, whether or not the user exists.', [['→ next', '']]],
      ['decide', 'Identify Existing User', 'Silently looks up the user.', [['Found', 'y'], ['Not found → fake success screen', '']]],
      ['decide', 'Risk + SIM-swap check', 'Recent SIM change, new device, or unusual location means extra verification.', [['Low', 'y'], ['High', 'n']]],
      ['action', 'Verify: bound device OR OTP + liveness selfie', 'A strong path if a bound device exists. Otherwise OTP plus biometric re-verification against eKYC.', [['Pass', 'y'], ['Fail', 'n']]],
      ['collect', 'Platform Password: new password', 'Policy: history, strength, breached-password check.', [['→ next', '']]],
      ['action', 'Revoke sessions + OAuth grants', 'Logs out everywhere and invalidates refresh tokens.', [['→ next', '']]],
      ['action', 'Notify + cooling-off', 'Sends a push/email alert, and limits high-value transfers for 24 hours.', [['→ next', '']]],
      ['end', 'Success', 'Audited as a security event.', []]
    ],
    forgerock: [
      'The ForgeRock "ResetPassword" sample journey is a starting point. Harden it with risk and liveness.',
      'Use <strong>Inner Tree Evaluator</strong> to reuse the same Strong MFA tree as login.',
      'Revoke via IDM/AM APIs in a script node, or a post-reset hook.'
    ],
    ping: [
      'DaVinci "account recovery" flow with PingOne Protect risk, PingOne MFA, and a PingOne user password update.',
      'PingFederate + PingDirectory: self-service password reset via PingID or a custom adapter.'
    ],
    okta: 'Okta: self-service password reset policies. Same principle: recovery must be at least as strong as login.',
    pitfalls: [
      'Recovery weaker than login means login MFA adds no real protection.',
      'Different messages for unknown users enable enumeration.',
      'Forgetting to revoke existing sessions and tokens leaves the attacker logged in.'
    ]
  },
  {
    id: 'jml',
    tag: 'Workforce',
    title: 'Joiner–Mover–Leaver automation',
    problem: 'Branch staff accounts are created by tickets, take 3 days, and are rarely removed. Audit found privilege creep and orphan accounts in core banking.',
    journey: [
      ['action', 'HR system: new hire / transfer / termination', 'HR is the authoritative source (connector: DB/CSV/REST).', [['→ IDM', '']]],
      ['decide', 'Reconciliation / LiveSync', 'Classifies the record: ABSENT (new), CONFIRMED (changed), SOURCE_MISSING (leaver).', [['CREATE', 'y'], ['UPDATE', ''], ['DISABLE', 'n']]],
      ['action', 'Role calculation', 'Conditional roles: <code>department=Teller AND branch=X</code> gives role "Teller-X" with assignments.', [['→ next', '']]],
      ['action', 'Provision to targets', 'AD account + groups, core banking user + profile, email, SaaS via SCIM.', [['Success', 'y'], ['Error → retry / ticket', 'n']]],
      ['decide', 'Approval workflow (privileged roles)', 'Maker-checker approval for sensitive roles: supervisor or admin.', [['Approved', 'y'], ['Rejected', 'n']]],
      ['action', 'Leaver: disable + revoke', 'Disable in all targets, end AM sessions, revoke OAuth grants.', [['→ next', '']]],
      ['end', 'Evidence for audit', 'Every change is logged with its source (HR event) and approver.', []]
    ],
    forgerock: [
      '<strong>PingIDM</strong>: HR → managed user mapping, then managed user → AD (LDAP connector) and → core banking (Database Table or ScriptedSQL/REST connector).',
      'Configure the <strong>situation → action</strong> policy for each mapping. For example, <code>SOURCE_MISSING → UNLINK + disable</code>, or <code>UNQUALIFIED → DELETE</code>, depending on policy.',
      '<strong>Conditional roles + assignments</strong> handle Movers automatically: lose the condition, lose the access.',
      'Flowable/BPMN <strong>workflows</strong> for approvals. Scheduled full reconciliation finds drift and orphans.'
    ],
    ping: [
      'PingIDM is the same product line. In the classic Ping stack: <strong>PingDataSync</strong> (directory sync) or <strong>PingOne</strong> provisioning (SCIM connectors).',
      'Governance (access reviews, SoD) often comes from an IGA product, such as Ping Identity Governance, SailPoint or Saviynt, alongside.'
    ],
    okta: 'You likely have this as Okta Lifecycle Management with HR-driven provisioning (Workday etc.) and SCIM. Same JML ideas.',
    pitfalls: [
      'Core banking and legacy systems often have no API, so you need manual tickets. Track and reconcile them anyway.',
      'Mover handling is the most often missed. Test "transfer" scenarios explicitly.',
      'Disabling the IdP account doesn\'t end existing sessions or tokens. Revoke them too.'
    ]
  },
  {
    id: 'legacy-sso',
    tag: 'Workforce',
    title: 'SSO for a legacy app that can\'t speak OIDC',
    problem: 'An old branch application only supports its own login form or trusts an HTTP header. You need SSO, MFA and central access policy without rewriting it.',
    journey: [
      ['action', 'User → gateway (reverse proxy)', 'All traffic goes through PingGateway / PingAccess. The app is not reachable directly.', [['→ next', '']]],
      ['decide', 'Session valid?', 'Checks the IdP session cookie or app session.', [['Yes', 'y'], ['No → redirect to IdP', '']]],
      ['action', 'IdP journey (workforce + MFA)', 'Standard OIDC login at AM / PingFederate.', [['Success', 'y']]],
      ['decide', 'Gateway policy', 'Is the user in group "BranchOps"? Is the request inside business hours?', [['Allow', 'y'], ['Deny', 'n']]],
      ['action', 'Identity mapping', 'Injects <code>X-User: adi</code> and <code>X-Roles: teller</code>, or replays credentials from a vault into the old form.', [['→ app', '']]],
      ['end', 'Legacy app trusts the gateway', 'Accepts headers only from the gateway (mTLS / network lock).', []]
    ],
    forgerock: [
      '<strong>PingGateway</strong> (IG) routes: an <code>OAuth2ClientFilter</code>/<code>SingleSignOnFilter</code> for login, then a <code>PolicyEnforcementFilter</code> (asks AM), then a <code>HeaderFilter</code> to inject identity.',
      'Password replay: IG can fetch credentials and auto-submit the legacy login form.',
      'Alternatively, AM <strong>web/Java agents</strong> installed on the app server act as the PEP.'
    ],
    ping: [
      '<strong>PingAccess</strong>: define a <em>Site</em> (backend), an <em>Application</em> with a <em>Web Session</em> (OIDC to PingFederate), access <em>Rules</em> (group, time, network), and an <strong>Identity Mapping</strong> (header or JWT).',
      'Agent mode: the PingAccess agent sits on the web server instead of using proxy mode.'
    ],
    okta: 'Okta equivalent: Okta Access Gateway (header-based apps).',
    pitfalls: [
      '<strong>Header spoofing:</strong> if anyone can reach the app directly, they can forge <code>X-User</code>. Lock the network and use mTLS or a signed JWT header.',
      'Logout must clear both the gateway session and the IdP session.'
    ]
  },
  {
    id: 'partner-api',
    tag: 'Partner',
    title: 'Partner / Open API access (B2B & B2B2C)',
    problem: 'Fintech partners call your payment and balance APIs. Some calls are pure B2B; others act on behalf of a customer who must give consent.',
    journey: [
      ['action', 'Partner onboarding', 'Registers the client, its public key / certificate, allowed scopes and IP allow-list.', [['→ next', '']]],
      ['action', 'B2B: client credentials', 'Client authenticates with <code>private_key_jwt</code> or mTLS and gets a short-lived, narrowly scoped token.', [['Token', 'y'], ['Invalid', 'n']]],
      ['decide', 'B2B2C: customer consent', 'Authorization code flow: customer logs in at the bank and sees "Fintech X wants: balance (read) for 90 days".', [['Granted', 'y'], ['Denied', 'n']]],
      ['action', 'Sender-constrained tokens', 'Tokens are bound to the partner certificate (mTLS) or DPoP key.', [['→ next', '']]],
      ['decide', 'Gateway enforcement', 'Checks signature, scope, consent still valid, rate limit and request signature headers (SNAP).', [['Allow', 'y'], ['Deny', 'n']]],
      ['end', 'API call + audit', 'Logs partner, customer, consent ID and scope.', []]
    ],
    forgerock: [
      '<strong>PingAM OAuth2 provider</strong>: confidential clients with <code>private_key_jwt</code> / <code>tls_client_auth</code> and certificate-bound tokens.',
      'Consent: AM consent pages or a custom consent journey. Grants are stored and revocable by the customer.',
      '<strong>PingGateway</strong> as the FAPI-aware PEP. The ForgeRock open banking reference implementation is a useful model.'
    ],
    ping: [
      '<strong>PingFederate</strong> OAuth AS: client auth methods, Access Token Managers, persistent grants for consent, and CIBA if needed.',
      '<strong>PingAccess</strong> or the API gateway validates tokens. PingAuthorize applies data-level rules, such as returning only consented accounts.'
    ],
    okta: 'Okta: API Services apps with private_key_jwt and DPoP support. Consent-heavy open banking is usually better served by FAPI-certified platforms.',
    pitfalls: [
      'Bank Indonesia SNAP adds its own signature headers on top of OAuth client credentials. Follow the spec exactly and validate timestamps for replay protection.',
      'Long-lived partner secrets in config files: prefer key pairs and rotation.',
      'Consent must be revocable by the customer, and revocation must take effect immediately.'
    ]
  },
  {
    id: 'corporate',
    tag: 'Customer',
    title: 'Corporate banking: delegated admin & maker-checker',
    problem: 'Company PT ABC has 40 users. Its own admin should manage them, assign roles (maker, checker, viewer) and set limits, without bank staff in the loop.',
    journey: [
      ['action', 'Organization model', 'Organization "PT ABC" with owners/admins, members and sub-units.', [['→ next', '']]],
      ['collect', 'Company admin invites user', 'Delegated admin UI: the admin can only see and manage their own organization.', [['→ next', '']]],
      ['decide', 'Dual control on admin actions', 'Adding a user or changing limits needs a second company admin to approve.', [['Approved', 'y'], ['Rejected', 'n']]],
      ['action', 'User registers + binds token/device', 'Hardware token or mobile device binding for corporate users.', [['→ next', '']]],
      ['decide', 'Transaction authorization', 'Maker creates → checker(s) approve according to a matrix (amount tiers, 1 or 2 approvers). Each approval is a step-up.', [['Approved', 'y'], ['Rejected', 'n']]],
      ['end', 'Executed with full chain audited', 'Maker, checkers, their authentication events, and the policy version.', []]
    ],
    forgerock: [
      '<strong>PingIDM organizations</strong> provide delegated administration: org owners/admins manage members within their subtree.',
      'Roles per organization (maker/checker) as IDM roles or relationships. Limits as attributes read by the PDP.',
      'Approvals use step-up journeys (transaction signing). The approval matrix lives in the corporate banking domain service.'
    ],
    ping: [
      '<strong>PingOne</strong> populations/groups per company, or PingDirectory subtrees with delegated admin.',
      '<strong>PingAuthorize</strong> for relationship/attribute rules: approver ≠ maker, approver limit ≥ amount, same organization.'
    ],
    okta: 'Okta: possible with groups and admin roles, but B2B delegated admin at scale is a better fit for CIAM platforms or Okta CIC Organizations.',
    pitfalls: [
      'Tenant isolation: a company admin must <em>never</em> see another organization. Test it like a security boundary.',
      'Maker ≠ checker must be enforced server-side, including when the same person has two accounts.'
    ]
  },
  {
    id: 'federation-hub',
    tag: 'Workforce',
    title: 'Federation hub for many apps & identity sources',
    problem: 'After a merger, users live in two ADs, apps speak SAML, OIDC and Kerberos, and some SaaS apps need SSO. You want one front door.',
    journey: [
      ['decide', 'Home realm discovery', 'From the email domain or network location, works out which directory the user belongs to.', [['AD-1', ''], ['AD-2', ''], ['Partner IdP', '']]],
      ['action', 'Authenticate at the right source', 'Kerberos (seamless on corporate network), form + MFA, or redirect to the partner IdP.', [['Success', 'y']]],
      ['action', 'Normalise identity', 'Maps attributes from different sources into one claim set (employeeId, dept, groups).', [['→ next', '']]],
      ['action', 'Issue per-app protocol', 'SAML assertion for SaaS, OIDC tokens for modern apps.', [['→ app', '']]],
      ['end', 'SSO everywhere', 'One session, many apps, central MFA and policy.', []]
    ],
    forgerock: [
      'PingAM with multiple identity stores or realms, the Kerberos/<strong>Windows Desktop SSO</strong> node, and Social/OIDC provider nodes for external IdPs.',
      'SAML hosted IdP + remote SPs in a circle of trust. OIDC clients for modern apps.'
    ],
    ping: [
      '<strong>PingFederate</strong> is built for this: multiple <em>IdP adapters</em> (Kerberos, HTML Form + LDAP data stores), <em>IdP connections</em> to partner IdPs, <em>SP connections</em> per app.',
      'Authentication policy with selectors (CIDR, domain) for home realm discovery, and <strong>attribute contract fulfillment</strong> to normalise claims.'
    ],
    okta: 'This is very close to what your Okta does today: Okta as the hub with AD agents, IdP routing rules and app integrations.',
    pitfalls: [
      'Same user in both ADs: decide the correlation key early (employee ID, not email).',
      'Certificate/metadata sprawl across dozens of SP connections: track expiry dates centrally.'
    ]
  }
];
