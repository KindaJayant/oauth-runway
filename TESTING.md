# Portal walkthrough: upgrading claims to "tested"

This takes about 30 minutes with personal accounts, and no approvals are needed. After each check, set the matching evidence entry's `status` to `"tested"` and add a note to `meta.testedBy` in the guide file under `src/data/guides/`. Take screenshots for the submission.

## GitHub (~5 min) · `src/data/guides/github.ts` · **done 2026-12-06 by an agent** (see `meta.testedBy`; found the new Redirect URIs list, wildcard option, and token expiry default)
- [ ] Open Settings → Developer settings → OAuth apps → New OAuth App. Confirm the fields are name, homepage, description and callback URL. (e1)
- [ ] Paste the Composio callback. Click "Add callback URL" and confirm you can add more than one. (e2)
- [ ] Register the app, generate a client secret and note that it's shown once.
- [ ] Optional: connect through a Composio custom auth config, then check the token expiry. (e3)

## Slack (~10 min) · `src/data/guides/slack.ts`
- [ ] Create an app at api.slack.com/apps in a test workspace.
- [ ] OAuth & Permissions: try adding an `http://` redirect URL and record the error (e1). Then add the Composio callback.
- [ ] Manage Distribution: list the checklist items shown, and confirm no review is required to activate. (e6)

## Google (~15 min) · `src/data/guides/gmail.ts`
- [ ] Create a project → Google Auth platform → Branding / Audience / Data Access / Clients. Confirm the menu names. (e1, e2)
- [ ] Data Access: add `gmail.send` and `gmail.readonly`. Record how the console labels them (sensitive vs restricted). (e5)
- [ ] Audience: confirm Testing mode and the test-user limit shown. (e3)
- [ ] Create a Web client with the Composio callback. Connect a test user and screenshot the unverified-app screen.

## Not testable without approvals or payment
DocuSign Go-Live (needs a paid account), Shopify App Store review, Spotify Extended Quota, Google verification/CASA. Keep these as "sourced".
