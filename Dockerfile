FROM node:22-alpine@sha256:83d923b3c7447fd998cbada9d918d67f64efc7375a104f4ce681f0e8cd496400 AS dependencies
USER node
WORKDIR /home/node
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack pnpm fetch --ignore-scripts
RUN --network=none corepack pnpm install --offline --frozen-lockfile --ignore-scripts

FROM dependencies AS build
ENV ASTRO_TELEMETRY_DISABLED=1
COPY astro.config.mjs ./
COPY docs/ docs/
COPY tutorial/ tutorial/
COPY patterns/ patterns/
COPY scripts/ scripts/
COPY src/ src/
COPY public/ public/
COPY tests/ tests/
RUN --network=none node --test tests/*.test.js
COPY --from=history posts.log ./
ENV POST_HISTORY=posts.log
RUN --network=none corepack pnpm build && node tests/links.js dist && node tests/content.js dist

FROM scratch
COPY --from=build /home/node/dist/ /
