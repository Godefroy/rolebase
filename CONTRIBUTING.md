# Contributing to Rolebase

Pull requests are welcome. This guide covers how to submit one, how to run Rolebase locally and how the project is set up.

The [developer documentation](https://rolebase.io/en/developers) covers the API, the MCP server and self-hosting.

## Submitting a pull request

Before committing, please:

- Check diff to avoid superfluous changes: `git diff`
- Check typing: `pnpm run tsc`
- Check linting: `pnpm run lint`
- Check Migrations:
  - Keep migrations simple and safe, always test them
  - Squash migrations: https://hasura.io/docs/latest/hasura-cli/commands/hasura_migrate_squash/
  - Don't edit a commited migration

Before sending your pull request, please:

- Rebase: `git fetch origin main:main && git rebase main`
- Explain what you're doing and why

## License of your contributions

Rolebase is licensed under the [AGPL-3.0](./LICENSE). By submitting a pull request, you confirm that you wrote the code or have the right to submit it, and you agree that it is published under the AGPL-3.0. You also grant GDFR, the company that runs Rolebase, a perpetual, worldwide, royalty-free license to use, modify and relicense your contribution, so the project can change its license in the future without tracking down every contributor. You keep the copyright on your code.

## Project structure

| Path                 | Content                                                 |
| -------------------- | ------------------------------------------------------- |
| `packages/webapp`    | React web application                                   |
| `packages/backend`   | tRPC API, webhooks, MCP server and collaboration (Yjs)  |
| `packages/shared`    | Code and GraphQL types shared across packages           |
| `packages/graph`     | Org chart rendering                                     |
| `packages/editor`    | Tiptap markdown editor                                  |
| `packages/emails`    | Email templates                                         |
| `nhost`              | Hasura metadata, database migrations and Nhost config   |
| `plugins/rolebase`   | Rolebase skill for coding agents                        |
| `website`            | Marketing website and documentation (Astro)             |

## Install

### Dependencies

Install the dependencies of all packages with [pnpm](https://pnpm.io/installation) (`corepack enable` installs the version the repository uses):

```
pnpm install
```

### Nhost

Rolebase's backend is built with [Nhost](https://nhost.io). Follow these steps to set it up (MacOS, Linux):

1.  Create an account on nhost.io : https://app.nhost.io.

2.  Install Nhost CLI (https://docs.nhost.io/platform/cli/local-development)

```
curl -sSL https://raw.githubusercontent.com/nhost/nhost/main/cli/get.sh | bash
```

3.  If you don't have them already, install [Docker](https://www.docker.com/get-started) and [Git](https://git-scm.com/downloads)

4.  Log in to Nhost

```
nhost login
```

Set up for Windows users :

1.  Download Ubuntu from Microsoft store or anywhere else where you can find it.

2.  Upgrade for WSL 2.

3.  On Ubuntu install git, nvm, node and pnpm (https://learn.microsoft.com/en-us/windows/dev-environment/javascript/nodejs-on-wsl).

4.  Clone project on Ubuntu environment and open project from Ubuntu terminal to VSCode.

5.  If Docker permissions got denied, follow this step to add new user : https://stackoverflow.com/questions/47854463/docker-got-permission-denied-while-trying-to-connect-to-the-docker-daemon-socke , also verify in docker desktop > settings > resources > WSL integration > Enable Ubuntu for wsl distro and apply.

## Start dev environment

1.  Launch Nhost:

```
nhost up
```

2.  Run webapp + backend with watch:

```
pnpm run dev
```

3.  Open in browser: http://localhost:5175

### Storybook

You can preview and test some components in Storybook.

```
cd packages/webapp
pnpm run storybook
```

## External services

### SMTP

Rolebase sends its emails (authentication and notifications) through an SMTP server, for example [Brevo](https://www.brevo.com/).

Set the SMTP server and credentials in your secrets (see below): `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASSWORD`.

### Algolia

To use the search engine across an organization, you need to configure an [Algolia](https://www.algolia.com/) index.

1. Create an Algolia application

2. Create an index and import config:

   - Click "Manage index"
   - Click "Import Configuration"
   - Use `algolia-docs.json` present in this repo
   - Set env variables (see below)

### Stripe

Rolebase also uses [Stripe](https://stripe.com/) for it's subscription feature.
You'll need to [install the cli](https://stripe.com/docs/stripe-cli#install) first.

Once done, run the following command:

```bash
stripe listen --forward-to http://localhost:8888/orgSubscription/stripeWebhook
```

It'll should output your [Stripe webhook endpoint secret](https://dashboard.stripe.com/test/webhooks).

## Configuration

### Secrets

Write Nhost secrets in the file `.secrets`, starting from `.secrets.template`:

```conf
# Nhost config
NHOST_WEBHOOK_SECRET = nhost-admin-secret
HASURA_GRAPHQL_ADMIN_SECRET = nhost-admin-secret
JWT_PRIVATE_KEY = # RSA private key signing the tokens, see below
JWT_PUBLIC_KEY = # Its public key
GRAFANA_ADMIN_PASSWORD = # Generate a password

# Env variables injected in nhost.toml
BACKEND_URL = # URL of your nhost instance, with the path to call the functions. Required by Hasura event triggers. Locally: http://host.docker.internal:8888
WEBAPP_URL = # URL of your webapp. Locally: http://localhost:5175
SMTP_HOST = # SMTP server host, e.g. smtp-relay.brevo.com
SMTP_PORT = # SMTP server port, e.g. 587
SMTP_USER = # SMTP login
SMTP_PASSWORD = # SMTP password
SECURITY_INVITATION_TOKEN = # Secret token used to validate invitations. You can generate a token with Lastpass for example
ALGOLIA_APP_ID = # Algolia application ID
ALGOLIA_SEARCH_API_KEY = # Algolia search API key
ALGOLIA_ADMIN_API_KEY = # Algolia admin API key
STRIPE_STARTUP_PLAN_PRICE_ID = # Price id of the startup plan inside stripe
STRIPE_ENDPOINT_SECRET = # Stripe webhook endpoint secret: https://dashboard.stripe.com/test/webhooks
STRIPE_PRIVATE_KEY = # Stripe API private key: https://stripe.com/docs/keys#obtain-api-keys
OPENAI_API_KEY = # OpenAI API key
APPS_OFFICE365_CLIENT_ID = # Office 365 client ID
APPS_OFFICE365_CLIENT_SECRET = # Office 365 client secret
APPS_GOOGLECALENDAR_CLIENT_ID = # Google Calendar client ID
APPS_GOOGLECALENDAR_CLIENT_SECRET = # Google Calendar client secret
```

Tokens are signed with RSA, required by the OAuth2 provider that MCP clients connect with. Generate the key pair, then write each PEM file in its secret on a single line, with line breaks escaped as `\n` (`.secrets` is read as TOML):

```bash
openssl genpkey -algorithm RSA -out jwt_private.pem -pkeyopt rsa_keygen_bits:3072
openssl rsa -pubout -in jwt_private.pem -out jwt_public.pem
awk 'NF {printf "%s\\n", $0}' jwt_private.pem # Value of JWT_PRIVATE_KEY
awk 'NF {printf "%s\\n", $0}' jwt_public.pem  # Value of JWT_PUBLIC_KEY
```

### Webapp config

Webapp configuration can be written in `settings.ts`:

- url: URL on which the webapp will be served
- websiteUrl: URL to redirect user to if they are not logged in
- nhost.subdomain: Subdomain of your nhost server
- nhost.region: Region of your nhost server
- functionsUrl: URL of your nhost instance, with the path to call the functions
- memberPicture.maxSize: Size (in px) in which your team's members icons will be displayed
- stripe.publicKey: [Stripe API public key](https://stripe.com/docs/keys#obtain-api-keys)

**Note:** This file also specifies configuration for local environment. You should not edit those (unless you know what you're doing).

### Server config

The server config is localized in `packages/backend/src/settings.ts`. You can edit in it:

- url: URL of the webapp
- mail.sender: Name and address to use in send mail

**Note:** Like previous configuration, do avoid editing values for local environment. You should also not edit configurations using environment variables those are to be configured in `.env`).

## Test webhooks by exposing backend port

You can forward the port with VSCode or ngrok.

With VSCode:

- Open "Port" panel (next to "Terminal")
- Add 8888 port
- Click right, "Port visibility" > "Public"

Set resulting URL in `.secrets` (only locally):

```
BACKEND_URL = 'https://XXXXX.devtunnels.ms'
```

Finally, restart local server (`pnpm run dev`).

## Email templates

### Preview

All email templates are React components using `react-emails` in the folder `packages/emails`

To preview emails:

```
cd packages/emails
pnpm run dev
```

Then open `http://localhost:8090/`

### Nhost emails

Email templates for Nhost are defined in `nhost/emails` folder.

Check the [documentation](https://docs.nhost.io/products/auth/email-templates) to learn more about it.

We generate them with the template `packages/emails/components/templates/NhostLinkEmail.tsx`

Translations are in `packages/emails/i18n/locales`

To build `body.html` and `subject.txt` files, run:

```
cd packages/emails
pnpm run build
```

### Fonts

Fonts used in emails are included here as static files to be loaded in emails by `packages/emails/components/common/Layout.tsx`

### Icons

Icons we're using in emails are compiled in PNG at build time by `packages/webapp/src/buildEmailsIcons.js` script.

This script contains the list of icons to include.

To test in dev mode, you can update icons with:

```
cd packages/webapp
pnpm run build-emails-icons
```

## Production env

[Cloudflare](https://www.cloudflare.com)

- Front: webapp and website (static), see `wrangler.jsonc`

[Nhost.io](https://nhost.io)

- Auth
- Database
- GraphQL API
- Storage
- Run: @rolebase/backend (docker)

## Upgrade Nhost

1.  First, stop Nhost:

```
nhost down
```

2.  Upgrade Nhost CLI:

```
sudo nhost sw upgrade
```

3.  Upgrade package `@nhost/nhost-js`.
