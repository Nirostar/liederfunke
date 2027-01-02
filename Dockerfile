# The app is the same on every platform, so it is built only once.
FROM --platform=$BUILDPLATFORM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json ./server/
COPY web/package.json ./web/
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# None of the libraries is compiled, so they are the same on every platform too.
FROM --platform=$BUILDPLATFORM node:26-alpine AS libraries
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json ./server/
COPY web/package.json ./web/
RUN npm ci --workspace=server --omit=dev --omit=optional --omit=peer --ignore-scripts --no-audit --no-fund

FROM node:26-alpine
WORKDIR /app
RUN install -d -o node -g node -m 700 /data
ENV NODE_ENV=production PORT=8080 SONGS_DIR=/songs APP_DIR=/app/browser
COPY package.json ./
COPY server/src ./server/src
COPY --from=libraries /app/node_modules ./node_modules
COPY --from=build /app/web/dist/liederfunke/browser ./browser
COPY songs /songs
USER node
EXPOSE 8080
HEALTHCHECK CMD wget -q --spider http://127.0.0.1:8080/songs.json || exit 1
CMD ["node", "server/src/server.mjs"]
