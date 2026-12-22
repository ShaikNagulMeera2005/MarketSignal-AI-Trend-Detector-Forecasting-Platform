# Stage 1: Build React/Vite frontend bundle
FROM node:20-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: Install server dependencies and run unified app
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=5000

COPY server/package*.json ./server/
WORKDIR /app/server
RUN npm ci --omit=dev

COPY server/src ./src
COPY --from=client-builder /app/client/dist /app/client/dist

RUN mkdir -p /app/server/src/data

EXPOSE 5000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- http://127.0.0.1:5000/api/health || exit 1

CMD ["node", "src/index.js"]
