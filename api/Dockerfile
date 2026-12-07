FROM node:24-alpine3.22

ENV DOCKERIZE_VERSION v0.6.1
RUN apk add --no-cache \
    ca-certificates \
    curl \
    gnupg \
    lsb-release \
    wget \
    openssl \
    openssl-dev \
    libc6-compat \
    && wget https://github.com/jwilder/dockerize/releases/download/$DOCKERIZE_VERSION/dockerize-linux-amd64-$DOCKERIZE_VERSION.tar.gz \
    && tar -C /usr/local/bin -xzvf dockerize-linux-amd64-$DOCKERIZE_VERSION.tar.gz \
    && rm dockerize-linux-amd64-$DOCKERIZE_VERSION.tar.gz \
    && mkdir -p /app \
    && chown node:node /app

# Create and move to app directory
WORKDIR /app
COPY --chown=node:node package.json package-lock.json /app/

# Install Dependencies
RUN npm i -g serverless@latest

USER node

# Only npm install if we're not using act or GH Actions (where we cache)
# ARG RUNNER
# RUN if [ "$RUNNER" = "0" ] ; then npm i; fi
RUN npm i

COPY --chown=node:node src/ ./src/
COPY --chown=node:node prisma/ ./prisma/
COPY --chown=node:node scripts/ ./scripts/
COPY --chown=node:node assets/ ./assets/
COPY --chown=node:node .swcrc jest-setup.ts jest.config.ts tsconfig.json tsconfig-build.json \
    serverless-config-default.yml serverless-config-deploy.yml serverless-config-local.yml \
    serverless-offline.yml serverless.yml ./
