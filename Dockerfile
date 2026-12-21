FROM python:3.13-alpine@sha256:2dafa4c95926379dcc636436837cce19e084c7c42cf65f141e011529febca06e AS markdown
WORKDIR /site
COPY scripts/requirements.txt ./
RUN pip download --only-binary=:all: --require-hashes -r requirements.txt -d /wheels
RUN --network=none pip install --no-index --find-links=/wheels --require-hashes -r requirements.txt
COPY scripts/mermaid.py scripts/
RUN python scripts/mermaid.py && chown -R nobody /site
COPY docs/ docs/
COPY tutorial/ tutorial/
COPY patterns/ patterns/
COPY scripts/ scripts/
COPY src/properties/ src/properties/
USER nobody
ARG POST_DATES
RUN --network=none python scripts/content.py

FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS dependencies
USER node
WORKDIR /home/node
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack pnpm fetch --ignore-scripts
RUN --network=none corepack pnpm install --offline --frozen-lockfile --ignore-scripts

FROM dependencies AS build
ENV ASTRO_TELEMETRY_DISABLED=1
COPY docs/assets/logo.png docs/assets/logo.png
COPY docs/assets/artwork/main-galloping.svg docs/assets/artwork/main-galloping.svg
COPY src/ src/
COPY --from=markdown /site/public/ public/
COPY public/ public/
COPY --from=markdown /site/content.json content.json
RUN --network=none corepack pnpm build

FROM scratch
COPY --from=build /home/node/dist/ /
