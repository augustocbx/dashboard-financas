FROM node:20-alpine AS base

# Install dependencies for better-sqlite3 and Claude Code
RUN apk add --no-cache python3 make g++ bash curl git

FROM base AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app

# Install runtime dependencies
RUN apk add --no-cache python3 make g++ bash curl git

# Install Claude Code globally
RUN npm install -g @anthropic-ai/claude-code

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Copy MCP config (writable for Claude Code)
COPY --chown=nextjs:nodejs .mcp.json ./.mcp.json

RUN mkdir -p /app/data && chown nextjs:nodejs /app/data

# npx needs a writable home for caching
RUN mkdir -p /home/nextjs && chown nextjs:nodejs /home/nextjs
ENV HOME=/home/nextjs

USER nextjs

EXPOSE 3000

ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

CMD ["node", "server.js"]
