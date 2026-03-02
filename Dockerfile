# Use Node.js 20 Slim image (stable, widely cached)
FROM node:20-slim AS base

# Install dependencies only when needed
FROM base AS deps
# Install necessary build tools and curl (for yarn fallback installation)
RUN apt-get update && apt-get install -y \
    python3 \
    make \
    g++ \
    curl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app

# Install dependencies based on the preferred package manager
COPY package.json yarn.lock* package-lock.json* pnpm-lock.yaml* ./

# Install Yarn classic directly (disables corepack to avoid network fetch issues)
# Disable corepack first, then install yarn classic
RUN corepack disable 2>/dev/null || true && \
    npm install -g yarn@1.22.22 --no-audit --no-fund || \
    (curl -o- -L https://yarnpkg.com/install.sh | bash)

# Install dependencies with yarn preference
RUN if [ -f yarn.lock ]; then \
      yarn install --immutable || \
      (echo "Yarn install failed, trying with network retry..." && \
       yarn install --immutable --network-timeout 60000); \
    elif [ -f pnpm-lock.yaml ]; then \
      npm install -g pnpm && pnpm install --frozen-lockfile; \
    elif [ -f package-lock.json ]; then \
      npm ci --no-audit --no-fund; \
    else \
      echo "Lockfile not found." && exit 1; \
    fi

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Next.js collects completely anonymous telemetry data about general usage.
# Learn more here: https://nextjs.org/telemetry
# Uncomment the following line in case you want to disable telemetry during the build.
ENV NEXT_TELEMETRY_DISABLED=1

# Ensure Yarn is available for build (should already be installed from deps stage)
# Disable corepack and verify yarn is available
RUN corepack disable 2>/dev/null || true && \
    command -v yarn >/dev/null 2>&1 || \
    npm install -g yarn@1.22.22 --no-audit --no-fund
# Build the application with yarn preference
RUN if [ -f yarn.lock ]; then \
      echo "Building with yarn..." && \
      yarn build; \
    elif [ -f pnpm-lock.yaml ]; then \
      echo "Building with pnpm..." && \
      npm install -g pnpm && pnpm build; \
    elif [ -f package-lock.json ]; then \
      echo "Building with npm..." && \
      npm run build; \
    else \
      echo "Error: No lockfile found (yarn.lock, pnpm-lock.yaml, or package-lock.json)" && \
      exit 1; \
    fi

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
# Uncomment the following line in case you want to disable telemetry during runtime.
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

# Copy public files including Firebase service workers and PWA assets
COPY --from=builder /app/public ./public

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Ensure Firebase service workers have correct permissions
RUN chown -R nextjs:nodejs ./public

# Create a non-root user for the application
USER nextjs

EXPOSE 3000

ENV PORT=3000
# set hostname to localhost
ENV HOSTNAME="0.0.0.0"

# Health check to ensure the application is running
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (res) => { process.exit(res.statusCode === 200 ? 0 : 1) })" || exit 1

# server.js is created by next build from the standalone output
# https://nextjs.org/docs/pages/api-reference/next-config-js/output
CMD ["node", "server.js"]
