# syntax=docker/dockerfile:1

FROM node:22.23.5-alpine3.24@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22.23.5-alpine3.24@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
# .env est exclu par .dockerignore : build args à valeurs par défaut fonctionnelles.
# DATABASE_URL factice (prisma.config.ts exige juste la variable, aucune connexion à la build) ;
# NEXT_PUBLIC_S3_PUBLIC_URL est inlinée dans le bundle client (images du site sur S3).
# Surchargées via --build-arg si l'adresse change.
ARG DATABASE_URL="mysql://prisma:prisma@127.0.0.1:3306/prisma"
ARG NEXT_PUBLIC_S3_PUBLIC_URL="https://buckets3.wailly-mylowann.fr/leshoto"
ENV DATABASE_URL=${DATABASE_URL} \
    NEXT_PUBLIC_S3_PUBLIC_URL=${NEXT_PUBLIC_S3_PUBLIC_URL}
RUN npx prisma generate \
    && npm run build

FROM node:22.23.5-alpine3.24@sha256:1314fb30ec37592d5845e5a160d522c0e680972aa534549940b8d73bde88481a AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3103

COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/node_modules/.prisma ./node_modules/.prisma

USER node
EXPOSE 3103
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD node -e "fetch('http://127.0.0.1:3103/').then((response) => process.exit(response.ok ? 0 : 1)).catch(() => process.exit(1))"
CMD ["node", "server.js"]
