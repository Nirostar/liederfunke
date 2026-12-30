# The app is the same on every platform, so it is built only once.
FROM --platform=$BUILDPLATFORM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY server/package.json ./server/
COPY web/package.json ./web/
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:26-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080 SONGS_DIR=/songs APP_DIR=/app/browser
COPY package.json ./
COPY server/src ./server/src
COPY --from=build /app/node_modules/ws ./node_modules/ws
COPY --from=build /app/web/dist/liederfunke/browser ./browser
COPY songs /songs
USER node
EXPOSE 8080
HEALTHCHECK CMD wget -q --spider http://127.0.0.1:8080/songs.json || exit 1
CMD ["node", "server/src/server.mjs"]
